import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { env } from "cloudflare:workers";
import { runInDurableObject } from "cloudflare:test";
import worker from "../src/worker-core.mjs";
import { OwnerAuthStore } from "../src/owner-auth-store.mjs";
import { OAUTH_STATE_COOKIE, SESSION_COOKIE, randomOpaqueToken, sha256Hex } from "../src/auth-policy.mjs";
import * as oauth from "../vendor/oauth4webapi-3.8.9.mjs";

const ORIGIN = "https://pool-console.test";
const OWNER_ID = "12345";
const runtimeEnv = env as unknown as Parameters<typeof worker.fetch>[1];
const namespace = runtimeEnv.OWNER_AUTH as DurableObjectNamespace<OwnerAuthStore>;
let sessionToken: string;
let sessionHash: string;
let storeStub: DurableObjectStub<OwnerAuthStore>;

afterEach(async () => {
  if (storeStub && sessionHash) {
    await runInDurableObject(storeStub, (store) => store.revokeSession(sessionHash, Date.now()));
  }
  vi.unstubAllGlobals();
});

async function seedSession() {
  sessionToken = randomOpaqueToken();
  sessionHash = await sha256Hex(sessionToken);
  storeStub = namespace.get(namespace.idFromName("pool-console-owner-auth-v1"));
  const now = Date.now();
  const created = await runInDurableObject(storeStub, (store) =>
    store.createSession(sessionHash, OWNER_ID, "pool-console-owner", now, now + 60 * 60 * 1000)
  );
  expect(created).toBe(true);
}

function sessionCookie() {
  return SESSION_COOKIE + "=" + sessionToken;
}
function dispatch(path: string, init: RequestInit = {}) {
  return worker.fetch(new Request(new URL(path, ORIGIN), init), runtimeEnv);
}
function stubSiteverify(result: { success?: boolean; hostname?: string; action?: string } = {}) {
  const payload = { success: true, hostname: "pool-console.test", action: "oauth_start", ...result };
  const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    expect(String(input)).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    expect(init?.method).toBe("POST");
    const form = init?.body instanceof URLSearchParams ? init.body : new URLSearchParams(String(init?.body ?? ""));
    expect(form.get("secret")).toBe("synthetic-turnstile-not-a-credential");
    expect(form.get("response")).toBeTruthy();
    return new Response(JSON.stringify(payload), { status: 200, headers: { "Content-Type": "application/json" } });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
function startRequest(token: string, origin = ORIGIN): RequestInit {
  return {
    method: "POST",
    headers: {
      Origin: origin,
      "CF-Connecting-IP": "198.51.100.40",
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: new URLSearchParams({ "cf-turnstile-response": token }).toString()
  };
}

describe("Pool Console owner authentication on Workers runtime", () => {
  beforeEach(async () => seedSession());

  it("serves the Turnstile login form without exposing the secret binding", async () => {
    const response = await dispatch("/", { headers: { Cookie: SESSION_COOKIE + "=invalid" } });
    const html = await response.text();
    expect(response.status).toBe(200);
    expect(html).toMatch(/data-sitekey=['\"]synthetic-turnstile-sitekey['\"]/);
    expect(html).toMatch(/data-action=['\"]oauth_start['\"]/);
    expect(html).toMatch(/action=['\"]\/auth\/github\/start['\"]/);
    expect(html).not.toContain("synthetic-turnstile-not-a-credential");
    expect(response.headers.get("Content-Security-Policy")).toContain("https://challenges.cloudflare.com");
  });

  it("rejects cross-origin logout without Set-Cookie or session revocation", async () => {
    const response = await dispatch("/auth/logout", {
      method: "POST",
      headers: { Origin: "https://attacker.example", Cookie: sessionCookie() }
    });
    expect(response.status).toBe(403);
    expect(response.headers.has("Set-Cookie")).toBe(false);
    const row = await runInDurableObject(storeStub, (store) => store.getSession(sessionHash, Date.now()));
    expect(row?.owner_id).toBe(OWNER_ID);
  });

  it("rejects logout when Origin is missing without mutating the session cookie", async () => {
    const response = await dispatch("/auth/logout", { method: "POST", headers: { Cookie: sessionCookie() } });
    expect(response.status).toBe(403);
    expect(response.headers.has("Set-Cookie")).toBe(false);
    const row = await runInDurableObject(storeStub, (store) => store.getSession(sessionHash, Date.now()));
    expect(row?.owner_id).toBe(OWNER_ID);
  });

  it("revokes the server session and expires the cookie after same-origin logout", async () => {
    const response = await dispatch("/auth/logout", {
      method: "POST",
      headers: { Origin: ORIGIN, Cookie: sessionCookie() }
    });
    expect(response.status).toBe(204);
    expect(response.headers.get("Set-Cookie")).toContain(SESSION_COOKIE + "=;");
    const row = await runInDurableObject(storeStub, (store) => store.getSession(sessionHash, Date.now()));
    expect(row).toBeNull();
  });

  it("rejects invalid-Origin OAuth initiation before Siteverify", async () => {
    const fetchMock = stubSiteverify();
    const response = await dispatch("/auth/github/start", startRequest("synthetic-token", "https://attacker.example"));
    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("performs Siteverify, admits state atomically and rejects a replayed token", async () => {
    const fetchMock = stubSiteverify();
    const token = "synthetic-turnstile-single-use";
    const first = await dispatch("/auth/github/start", startRequest(token));
    const replay = await dispatch("/auth/github/start", startRequest(token));
    expect(first.status).toBe(302);
    const target = new URL(first.headers.get("Location") ?? "");
    expect(target.origin).toBe("https://github.com");
    expect(target.pathname).toBe("/login/oauth/authorize");
    expect(target.searchParams.get("scope")).toBe("read:user");
    expect(target.searchParams.get("code_challenge_method")).toBe("S256");
    expect(target.searchParams.get("code_challenge")).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(first.headers.get("Set-Cookie")).toContain(OAUTH_STATE_COOKIE + "=");
    expect(replay.status).toBe(403);
    expect(await replay.json()).toEqual({ error: "TURNSTILE_TOKEN_REPLAYED" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  async function seedOAuthState() {
    const state = oauth.generateRandomState();
    const verifier = oauth.generateRandomCodeVerifier();
    const now = Date.now();
    const tokenHash = await sha256Hex(randomOpaqueToken());
    const stateHash = await sha256Hex(state);
    const admitted = await runInDurableObject(storeStub, (store) =>
      store.admitOAuthStartAttempt(
        "198.51.100.55",
        tokenHash,
        stateHash,
        verifier,
        now + 60_000,
        now + 120_000,
        now
      )
    );
    expect(admitted.allowed).toBe(true);
    return { state, verifier };
  }

  function stubGitHub(profile: { id: number; login: string }, expectedVerifier: string) {
    const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const request = input instanceof Request ? input : new Request(input, init);
      const url = new URL(request.url);
      if (url.origin === "https://github.com" && url.pathname === "/login/oauth/access_token") {
        expect(request.method).toBe("POST");
        const form = new URLSearchParams(await request.clone().text());
        expect(form.get("client_id")).toBe("synthetic-oauth-client");
        expect(form.get("client_secret")).toBe("synthetic-not-a-credential");
        expect(form.get("code")).toBe("synthetic-github-code");
        expect(form.get("code_verifier")).toBe(expectedVerifier);
        return new Response(JSON.stringify({
          access_token: "synthetic-github-access-token",
          token_type: "bearer",
          scope: "read:user"
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (url.origin === "https://api.github.com" && url.pathname === "/user") {
        expect(request.method).toBe("GET");
        expect(request.headers.get("Authorization")).toBe("Bearer synthetic-github-access-token");
        return new Response(JSON.stringify(profile), {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            "X-OAuth-Scopes": "read:user"
          }
        });
      }
      throw new Error("unexpected external request: " + url.origin + url.pathname);
    });
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  it("completes a mocked GitHub OAuth callback and persists only a hashed owner session", async () => {
    const { state, verifier } = await seedOAuthState();
    const fetchMock = stubGitHub({ id: 12345, login: "pool-console-owner" }, verifier);
    const callback = await dispatch("/auth/github/callback?code=synthetic-github-code&state=" + encodeURIComponent(state), {
      headers: { Cookie: OAUTH_STATE_COOKIE + "=" + state }
    });

    expect(callback.status).toBe(303);
    expect(callback.headers.get("Location")).toBe(ORIGIN + "/");
    const setCookie = callback.headers.get("Set-Cookie") ?? "";
    expect(setCookie).toContain(OAUTH_STATE_COOKIE + "=;");
    const match = setCookie.match(/__Host-pool_console_session=([A-Za-z0-9_-]{43})/);
    expect(match?.[1]).toBeTruthy();
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("SameSite=Lax");
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const sessionTokenHash = await sha256Hex(match![1]);
    const row = await runInDurableObject(storeStub, (store) =>
      store.getSession(sessionTokenHash, Date.now())
    );
    expect(row).toMatchObject({ owner_id: OWNER_ID, owner_login: "pool-console-owner" });
    expect(row).not.toHaveProperty("access_token");
    expect(verifier).toBeTruthy();
  });

  it("rejects a GitHub identity that does not match the configured immutable owner ID", async () => {
    const { state, verifier } = await seedOAuthState();
    stubGitHub({ id: 54321, login: "different-user" }, verifier);
    const callback = await dispatch("/auth/github/callback?code=synthetic-github-code&state=" + encodeURIComponent(state), {
      headers: { Cookie: OAUTH_STATE_COOKIE + "=" + state }
    });
    expect(callback.status).toBe(403);
    expect(await callback.json()).toEqual({ error: "GITHUB_OWNER_NOT_ALLOWED" });
    expect(callback.headers.get("Set-Cookie")).toContain(OAUTH_STATE_COOKIE + "=;");
    expect(callback.headers.get("Set-Cookie") ?? "").not.toContain(SESSION_COOKIE + "=");
  });

  it("requires an owner session before returning D1 status", async () => {
    const response = await worker.fetch(new Request(ORIGIN + "/api/status"), runtimeEnv);
    expect(response.status).toBe(401);
  });

  it("fails closed when the Cloudflare client identity header is absent or untrusted", async () => {
    const fetchMock = stubSiteverify();
    const response = await dispatch("/auth/github/start", {
      method: "POST",
      headers: {
        Origin: ORIGIN,
        "X-Forwarded-For": "198.51.100.40",
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({ "cf-turnstile-response": "synthetic-token" }).toString()
    });
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "CLIENT_IDENTITY_UNAVAILABLE" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps browser security headers on success, redirects and error responses", async () => {
    const assertHeaders = (response: Response) => {
      expect(response.headers.get("Cache-Control")).toBe("no-store");
      expect(response.headers.get("Content-Security-Policy")).toContain("default-src 'none'");
      expect(response.headers.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
      expect(response.headers.get("Strict-Transport-Security")).toBe("max-age=31536000");
      expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
      expect(response.headers.get("Referrer-Policy")).toBe("no-referrer");
      expect(response.headers.get("Permissions-Policy")).toContain("camera=()");
    };
    const login = await dispatch("/", { headers: { Cookie: SESSION_COOKIE + "=invalid" } });
    const unauthenticated = await dispatch("/api/status");
    const wrongMethod = await dispatch("/auth/github/start");
    stubSiteverify();
    const redirect = await dispatch("/auth/github/start", startRequest("synthetic-header-test-token"));
    expect(login.status).toBe(200);
    expect(unauthenticated.status).toBe(401);
    expect(wrongMethod.status).toBe(405);
    expect(redirect.status).toBe(302);
    for (const response of [login, unauthenticated, wrongMethod, redirect]) assertHeaders(response);
  });

  it("bounds distributed OAuth-start saturation and recovers after the rolling window", async () => {
    const rateStoreStub = namespace.get(namespace.idFromName("pool-console-oauth-rate-limit-qualification"));
    const now = Date.now();
    for (let identity = 0; identity < 5; identity++) {
      for (let attempt = 0; attempt < 10; attempt++) {
        const suffix = identity * 10 + attempt + 1;
        const admitted = await runInDurableObject(rateStoreStub, async (store) =>
          store.admitOAuthStartAttempt(
            "198.51.100." + suffix,
            await sha256Hex("turnstile-" + suffix),
            await sha256Hex("oauth-state-" + suffix),
            randomOpaqueToken(),
            now + 120_000,
            now + 600_000,
            now
          )
        );
        expect(admitted.allowed).toBe(true);
      }
    }
    const ownerDenied = await runInDurableObject(rateStoreStub, async (store) =>
      store.admitOAuthStartAttempt(
        "203.0.113.200",
        await sha256Hex("owner-turnstile"),
        await sha256Hex("owner-oauth-state"),
        randomOpaqueToken(),
        now + 120_000,
        now + 600_000,
        now
      )
    );
    expect(ownerDenied.allowed).toBe(false);
    expect(["state-capacity", "capacity", "rate-limit"]).toContain(ownerDenied.reason);

    const recoveredAt = now + 600_001;
    const recovered = await runInDurableObject(rateStoreStub, async (store) =>
      store.admitOAuthStartAttempt(
        "203.0.113.200",
        await sha256Hex("recovered-turnstile"),
        await sha256Hex("recovered-oauth-state"),
        randomOpaqueToken(),
        recoveredAt + 120_000,
        recoveredAt + 600_000,
        recoveredAt
      )
    );
    expect(recovered.allowed).toBe(true);
  });

  it("consumes OAuth state exactly once in durable SQLite storage", async () => {
    const now = Date.now();
    const tokenHash = await sha256Hex("synthetic-turnstile-state-test");
    const stateHash = await sha256Hex("synthetic-oauth-state-test");
    const verifier = "V".repeat(43);
    const admitted = await runInDurableObject(storeStub, (store) =>
      store.admitOAuthStartAttempt(
        "198.51.100.41",
        tokenHash,
        stateHash,
        verifier,
        now + 60_000,
        now + 120_000,
        now
      )
    );
    expect(admitted.allowed).toBe(true);
    const consumed = await runInDurableObject(storeStub, (store) => store.consumeOAuthState(stateHash, now + 1));
    const replay = await runInDurableObject(storeStub, (store) => store.consumeOAuthState(stateHash, now + 2));
    expect(consumed).toBe(verifier);
    expect(replay).toBeNull();
  });
});
