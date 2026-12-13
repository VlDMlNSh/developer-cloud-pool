import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker-core.mjs";
import { SESSION_COOKIE } from "../src/auth-policy.mjs";

const ORIGIN = "https://pool-console.test";
const TOKEN = "A".repeat(43);
const request = (path, method = "GET", headers = {}) => new Request(ORIGIN + path, { method, headers });
function ownerEnv(overrides = {}) {
  return {
    PUBLIC_ORIGIN: ORIGIN,
    GITHUB_ALLOWED_USER_ID: "12345",
    OWNER_AUTH: {
      idFromName: () => ({}),
      get: () => ({
        getSession: async () => ({ owner_id: "12345", owner_login: "pool-owner" }),
        revokeSession: async () => true
      })
    },
    ...overrides
  };
}
const ownerCookie = () => SESSION_COOKIE + "=" + TOKEN;
function assertSecurityHeaders(response) {
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.match(response.headers.get("content-security-policy") ?? "", /default-src 'none'/);
  assert.match(response.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
  assert.equal(response.headers.get("strict-transport-security"), "max-age=31536000");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "DENY");
}
test("serves the Turnstile login form with safe headers and public sitekey only", async () => {
  const response = await worker.fetch(request("/", "GET", { Cookie: SESSION_COOKIE + "=invalid" }), ownerEnv({
    GITHUB_OAUTH_CLIENT_ID: "synthetic-client",
    GITHUB_OAUTH_CLIENT_SECRET: "synthetic-not-a-credential",
    TURNSTILE_SITE_KEY: "synthetic-sitekey",
    TURNSTILE_SECRET_KEY: "synthetic-turnstile-not-a-credential"
  }));
  assert.equal(response.status, 200);
  assertSecurityHeaders(response);
  const html = await response.text();
  assert.match(html, /Cloud Development Pool/);
  assert.match(html, /data-sitekey=['\"]synthetic-sitekey['\"]/);
  assert.doesNotMatch(html, /synthetic-turnstile-not-a-credential/);
});
test("retains the approved responsive graphite console design for owner sessions", async () => {
  const response = await worker.fetch(request("/", "GET", { Cookie: ownerCookie() }), ownerEnv());
  assert.equal(response.status, 200);
  assertSecurityHeaders(response);
  const html = await response.text();
  assert.match(html, /name='viewport' content='width=device-width,initial-scale=1,viewport-fit=cover'/);
  for (const token of ["#111111", "#1B1B1B", "#292929", "#414141", "#777777", "#B0B0B0", "#D5D5D5", "#F2F2F2"]) {
    assert.ok(html.includes(token), `missing graphite token: ${token}`);
  }
  assert.match(html, /width:min\(48rem,calc\(100% - 2\.5rem\)\)/);
  assert.match(html, /button:focus-visible/);
  assert.match(html, /action='\/auth\/logout'/);
});

test("public health endpoint keeps dispatch disabled", async () => {
  const response = await worker.fetch(request("/health"), { PUBLIC_ORIGIN: ORIGIN });
  assert.equal(response.status, 200);
  assertSecurityHeaders(response);
  assert.deepEqual(await response.json(), {
    status: "ok", service: "cloud-pool-console", authentication: "owner-oauth",
    execution: { dispatchEnabled: false }
  });
});
test("requires an owner session for D1 status", async () => {
  const response = await worker.fetch(request("/api/status"), ownerEnv());
  assert.equal(response.status, 401);
  assertSecurityHeaders(response);
});
test("executes only the read-only D1 schema query for an owner session", async () => {
  let sql = "";
  const response = await worker.fetch(request("/api/status", "GET", { Cookie: ownerCookie() }), ownerEnv({
    POOL_DB: { prepare(statement) { sql = statement; return { first: async () => ({ table_count: 20 }) }; } }
  }));
  assert.equal(response.status, 200);
  assertSecurityHeaders(response);
  assert.equal(sql, "SELECT COUNT(*) AS table_count FROM sqlite_master WHERE type = 'table'");
  assert.match(sql, /^SELECT/);
  assert.doesNotMatch(sql, /INSERT|UPDATE|DELETE|DROP|ALTER/i);
  assert.deepEqual(await response.json(), {
    status: "ok", ledger: { connected: true, tableCount: 20, access: "read-only" },
    execution: { dispatchEnabled: false }
  });
});
test("fails closed when authenticated D1 reads fail", async () => {
  const response = await worker.fetch(request("/api/status", "GET", { Cookie: ownerCookie() }), ownerEnv({
    POOL_DB: { prepare: () => ({ first: async () => { throw new Error("offline"); } }) }
  }));
  assert.equal(response.status, 503);
  assertSecurityHeaders(response);
  assert.equal((await response.json()).error, "D1_READ_FAILED");
});
test("cross-origin logout is side-effect free", async () => {
  let revocations = 0;
  const response = await worker.fetch(request("/auth/logout", "POST", {
    Origin: "https://attacker.example", Cookie: ownerCookie()
  }), ownerEnv({
    OWNER_AUTH: { idFromName: () => ({}), get: () => ({
      getSession: async () => ({ owner_id: "12345", owner_login: "pool-owner" }),
      revokeSession: async () => { revocations++; }
    }) }
  }));
  assert.equal(response.status, 403);
  assert.equal(response.headers.has("Set-Cookie"), false);
  assert.equal(revocations, 0);
});
test("same-origin logout revokes session and clears cookie", async () => {
  let revocations = 0;
  const response = await worker.fetch(request("/auth/logout", "POST", {
    Origin: ORIGIN, Cookie: ownerCookie()
  }), ownerEnv({
    OWNER_AUTH: { idFromName: () => ({}), get: () => ({
      getSession: async () => ({ owner_id: "12345", owner_login: "pool-owner" }),
      revokeSession: async () => { revocations++; }
    }) }
  }));
  assert.equal(response.status, 204);
  assert.equal(revocations, 1);
  assert.match(response.headers.get("Set-Cookie") ?? "", /__Host-pool_console_session=;.*Max-Age=0/);
});
test("rejects mutation methods on authenticated routes", async () => {
  const response = await worker.fetch(request("/api/status", "POST", { Cookie: ownerCookie() }), ownerEnv());
  assert.equal(response.status, 405);
  assertSecurityHeaders(response);
});
test("returns a protected 404 for unknown paths", async () => {
  const response = await worker.fetch(request("/missing", "GET", { Cookie: ownerCookie() }), ownerEnv());
  assert.equal(response.status, 404);
  assertSecurityHeaders(response);
});
