import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { env } from "cloudflare:workers";
import { runInDurableObject } from "cloudflare:test";
import worker from "../src/worker-core.mjs";
import { OwnerAuthStore } from "../src/owner-auth-store.mjs";
import { OAUTH_STATE_COOKIE, SESSION_COOKIE, randomOpaqueToken, sha256Hex } from "../src/auth-policy.mjs";

const ORIGIN = "https://pool-console.test";
const OWNER_ID = "12345";
const runtimeEnv = env as unknown as Parameters<typeof worker.fetch>[1];
const namespace = runtimeEnv.OWNER_AUTH as DurableObjectNamespace<OwnerAuthStore>;
let sessionToken: string;
let sessionHash: string;
let storeStub: DurableObjectStub<OwnerAuthStore>;

afterEach(() => vi.unstubAllGlobals());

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

  it("requires an owner session before returning D1 status", async () => {
    const response = await worker.fetch(new Request(ORIGIN + "/api/status"), runtimeEnv);
    expect(response.status).toBe(401);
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
