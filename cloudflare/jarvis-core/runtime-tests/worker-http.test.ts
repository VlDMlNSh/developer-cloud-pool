import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { env } from "cloudflare:workers";
import { runInDurableObject } from "cloudflare:test";
import worker, { AuthStore } from "../src/server.ts";

const ORIGIN = "https://jarvis.example.test";
const OWNER_ID = "12345";
const SESSION_COOKIE_NAME = "__Host-jarvis_session";
const runtimeEnv = env as unknown as Parameters<typeof worker.fetch>[1];
const authStoreNamespace = runtimeEnv.AUTH_STORE as DurableObjectNamespace<AuthStore>;

let ownerSessionToken: string;

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubTurnstile(
  result: { success?: boolean; hostname?: string; action?: string } = {}
) {
  const validation = {
    success: true,
    hostname: "jarvis.example.test",
    action: "oauth_start",
    ...result
  };
  const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    expect(String(input)).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    expect(init?.method).toBe("POST");
    const body = init?.body instanceof URLSearchParams
      ? init.body
      : new URLSearchParams(String(init?.body ?? ""));
    expect(body.get("secret")).toBe("synthetic-turnstile-not-a-credential");
    expect(body.get("response")).toBeTruthy();
    return new Response(JSON.stringify(validation), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function oauthStartRequest(token: string, headers: Record<string, string> = {}): RequestInit {
  return {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      ...headers
    },
    body: new URLSearchParams({ "cf-turnstile-response": token }).toString()
  };
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function seedOwnerSession(): Promise<string> {
  // Synthetic opaque token: it is never accepted by a deployed environment.
  const token = "A".repeat(43);
  const tokenHash = await sha256Hex(token);
  const now = Date.now();
  const stub = authStoreNamespace.get(
    authStoreNamespace.idFromName("jarvis-owner-auth-v1")
  );
  const created = await runInDurableObject(stub, (instance) =>
    instance.createSession(
      tokenHash,
      OWNER_ID,
      "jarvis-owner-test",
      now,
      now + 60 * 60 * 1000
    )
  );
  if (!created) throw new Error("TEST_OWNER_SESSION_SEED_FAILED");
  return token;
}

async function dispatch(path: string, init: RequestInit = {}): Promise<Response> {
  return worker.fetch(new Request(new URL(path, ORIGIN), init), runtimeEnv);
}

function expectSecurityHeaders(response: Response): void {
  const policy = response.headers.get("Content-Security-Policy") ?? "";
  expect(policy).toContain("frame-ancestors 'none'");
  expect(policy).toContain("script-src 'self' https://challenges.cloudflare.com");
  expect(policy).toContain("frame-src https://challenges.cloudflare.com");
  expect(policy).toContain("connect-src 'self' https://challenges.cloudflare.com wss://jarvis.example.test");
  expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
  expect(response.headers.get("X-Frame-Options")).toBe("DENY");
  expect(response.headers.get("Referrer-Policy")).toBe("no-referrer");
  expect(response.headers.get("Permissions-Policy")).toContain("camera=()");
  expect(response.headers.get("Strict-Transport-Security")).toBe("max-age=31536000");
}

function ownerCookie(): string {
  return `${SESSION_COOKIE_NAME}=${ownerSessionToken}`;
}

describe("Jarvis Worker HTTP routes on the Workers runtime", () => {
  beforeAll(async () => {
    ownerSessionToken = await seedOwnerSession();
  });

  it("serves an owner login form with a configured Turnstile widget", async () => {
    const response = await dispatch("/");
    const html = await response.text();
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("text/html");
    expect(html).toContain('script src="https://challenges.cloudflare.com/turnstile/v0/api.js"');
    expect(html).toContain('data-sitekey="synthetic-turnstile-sitekey"');
    expect(html).toContain('data-action="oauth_start"');
    expect(html).toContain('action="/auth/github/start"');
    expectSecurityHeaders(response);
  });

  it("does not trust caller-controlled forwarding headers for OAuth initiation", async () => {
    const fetchMock = stubTurnstile();
    const response = await dispatch(
      "/auth/github/start",
      oauthStartRequest("synthetic-turnstile-token-xff", {
        "X-Forwarded-For": "198.51.100.9"
      })
    );

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "CLIENT_IDENTITY_UNAVAILABLE" });
    expect(fetchMock).not.toHaveBeenCalled();
    expectSecurityHeaders(response);
  });

  it("starts OAuth only after trusted edge identity and valid Siteverify result", async () => {
    stubTurnstile();
    const response = await dispatch(
      "/auth/github/start",
      oauthStartRequest("synthetic-turnstile-token-owner", {
        "CF-Connecting-IP": "198.51.100.21"
      })
    );

    expect(response.status).toBe(302);
    const destination = new URL(response.headers.get("Location") ?? "");
    expect(destination.origin).toBe("https://github.com");
    expect(destination.pathname).toBe("/login/oauth/authorize");
    expect(destination.searchParams.get("client_id")).toBe("synthetic-oauth-client");
    expect(destination.searchParams.get("redirect_uri")).toBe(
      `${ORIGIN}/auth/github/callback`
    );
    expect(destination.searchParams.get("scope")).toBe("read:user");
    expect(destination.searchParams.get("response_type")).toBe("code");
    expect(destination.searchParams.get("code_challenge_method")).toBe("S256");
    expect(destination.searchParams.get("code_challenge")).toMatch(/^[A-Za-z0-9_-]{43}$/);

    const cookie = response.headers.get("Set-Cookie") ?? "";
    expect(cookie).toMatch(/^__Host-jarvis_oauth_state=[A-Za-z0-9_-]{43};/);
    expect(cookie).toContain("Path=/");
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expectSecurityHeaders(response);
  });

  it("rejects a failed Siteverify result before consuming any OAuth admission state", async () => {
    const fetchMock = stubTurnstile({ success: false });
    const response = await dispatch(
      "/auth/github/start",
      oauthStartRequest("synthetic-invalid-turnstile-token", {
        "CF-Connecting-IP": "198.51.100.20"
      })
    );

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "TURNSTILE_REJECTED" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expectSecurityHeaders(response);
  });

  it("rejects a Turnstile token replay even when Siteverify races return success", async () => {
    stubTurnstile();
    const token = "synthetic-turnstile-replay-token";
    const first = await dispatch(
      "/auth/github/start",
      oauthStartRequest(token, { "CF-Connecting-IP": "198.51.100.31" })
    );
    const replay = await dispatch(
      "/auth/github/start",
      oauthStartRequest(token, { "CF-Connecting-IP": "198.51.100.32" })
    );

    expect(first.status).toBe(302);
    expect(replay.status).toBe(403);
    expect(await replay.json()).toEqual({ error: "TURNSTILE_TOKEN_REPLAYED" });
    expectSecurityHeaders(replay);
  });

  it("enforces the per-client OAuth start limit after valid Turnstile verification", async () => {
    stubTurnstile();
    const headers = { "CF-Connecting-IP": "198.51.100.22" };
    const responses: Response[] = [];

    for (let attempt = 0; attempt < 11; attempt += 1) {
      responses.push(await dispatch(
        "/auth/github/start",
        oauthStartRequest(`synthetic-turnstile-token-${attempt}`, headers)
      ));
    }

    expect(responses.slice(0, 10).every((response) => response.status === 302)).toBe(true);
    const limited = responses[10];
    expect(limited.status).toBe(429);
    expect(await limited.json()).toEqual({ error: "OAUTH_START_RATE_LIMITED" });
    expect(Number(limited.headers.get("Retry-After"))).toBeGreaterThan(0);
    expectSecurityHeaders(limited);
  });

  it("rejects GET and malformed OAuth-start requests without invoking Siteverify", async () => {
    const fetchMock = stubTurnstile();
    const getResponse = await dispatch("/auth/github/start");
    const malformedPost = await dispatch("/auth/github/start", {
      method: "POST",
      headers: { "CF-Connecting-IP": "198.51.100.40", "Content-Type": "application/json" },
      body: JSON.stringify({ "cf-turnstile-response": "token" })
    });

    expect(getResponse.status).toBe(405);
    expect(malformedPost.status).toBe(400);
    expect(await malformedPost.json()).toEqual({ error: "TURNSTILE_TOKEN_REQUIRED" });
    expect(fetchMock).not.toHaveBeenCalled();
    expectSecurityHeaders(getResponse);
    expectSecurityHeaders(malformedPost);
  });

  it("serves the local asset binding only after the persisted owner session is validated", async () => {
    const response = await dispatch("/", {
      headers: { Cookie: ownerCookie() }
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("text/html");
    expect(await response.text()).toContain("Jarvis Worker test asset");
    expectSecurityHeaders(response);
  });

  it("rejects unauthenticated API paths without consulting the asset binding", async () => {
    const response = await dispatch("/api/private-status");

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "AUTHENTICATION_REQUIRED" });
    expectSecurityHeaders(response);
  });

  it("allows the chat history bootstrap GET when Origin is omitted but Fetch Metadata is same-origin", async () => {
    const response = await dispatch("/agents/chat-agent/default/get-messages", {
      headers: {
        Cookie: ownerCookie(),
        "Sec-Fetch-Site": "same-origin"
      }
    });

    expect(response.status).not.toBe(403);
    expect(response.status).not.toBe(401);
    expectSecurityHeaders(response);
  });

  it("rejects the chat history bootstrap GET when Origin is omitted and Fetch Metadata is cross-site", async () => {
    const response = await dispatch("/agents/chat-agent/default/get-messages", {
      headers: {
        Cookie: ownerCookie(),
        "Sec-Fetch-Site": "cross-site"
      }
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "AGENT_ORIGIN_REJECTED" });
    expectSecurityHeaders(response);
  });

  it("rejects the chat history bootstrap GET when both Origin and Fetch Metadata are absent", async () => {
    const response = await dispatch("/agents/chat-agent/default/get-messages", {
      headers: { Cookie: ownerCookie() }
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "AGENT_ORIGIN_REJECTED" });
    expectSecurityHeaders(response);
  });

  it("routes an authenticated same-origin Agent WebSocket upgrade and preserves the upgrade response", async () => {
    const response = await dispatch("/agents/chat-agent/pass248-owner-session", {
      headers: {
        Cookie: ownerCookie(),
        Origin: ORIGIN,
        Upgrade: "websocket",
        "Sec-WebSocket-Version": "13",
        "Sec-WebSocket-Key": "dGhlIHNhbXBsZSBub25jZQ=="
      }
    });

    expect(response.status).toBe(101);
    expect(response.webSocket).toBeDefined();
    expect(response.headers.get("Content-Security-Policy")).toBeNull();
  });

  it("allows the browser's same-origin initial-message GET when Origin is omitted", async () => {
    const response = await dispatch(
      "/agents/chat-agent/pass253-owner-session/default/get-messages",
      {
        headers: {
          Cookie: ownerCookie(),
          "Sec-Fetch-Site": "same-origin"
        }
      }
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("application/json");
    expectSecurityHeaders(response);
  });

  it("rejects Agent GET requests without Origin or same-origin Fetch Metadata", async () => {
    const response = await dispatch(
      "/agents/chat-agent/pass253-owner-session/default/get-messages",
      { headers: { Cookie: ownerCookie() } }
    );

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "AGENT_ORIGIN_REJECTED" });
    expectSecurityHeaders(response);
  });

  it("rejects cross-origin Agent requests before entering the Agent router", async () => {
    const response = await dispatch("/agents/chat", {
      headers: {
        Cookie: ownerCookie(),
        Origin: "https://attacker.example"
      }
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "AGENT_ORIGIN_REJECTED" });
    expectSecurityHeaders(response);
  });

  it("rejects cross-origin logout and expires the host-only session cookie", async () => {
    const response = await dispatch("/auth/logout", {
      method: "POST",
      headers: {
        Cookie: ownerCookie(),
        Origin: "https://attacker.example"
      }
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "CSRF_ORIGIN_REJECTED" });
    const cookie = response.headers.get("Set-Cookie") ?? "";
    expect(cookie).toContain("__Host-jarvis_session=;");
    expect(cookie).toContain("Max-Age=0");
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("HttpOnly");
    expectSecurityHeaders(response);
  });

  it("rejects unsupported methods on authenticated assets and auth endpoints", async () => {
    const assetMutation = await dispatch("/dashboard", {
      method: "POST",
      headers: { Cookie: ownerCookie() }
    });
    expect(assetMutation.status).toBe(405);
    expect(await assetMutation.json()).toEqual({ error: "METHOD_NOT_ALLOWED" });
    expectSecurityHeaders(assetMutation);

    const logoutGet = await dispatch("/auth/logout");
    expect(logoutGet.status).toBe(405);
    expect(await logoutGet.json()).toEqual({ error: "METHOD_NOT_ALLOWED" });
    expectSecurityHeaders(logoutGet);
  });

  it("rejects OAuth callbacks without the matching state cookie before any token exchange", async () => {
    const response = await dispatch("/auth/github/callback?state=invalid");
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "OAUTH_CALLBACK_INVALID" });
    expectSecurityHeaders(response);
  });
});
