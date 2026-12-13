import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.mjs";

const request = (path, method = "GET") => new Request(`https://pool-console.test${path}`, { method });

function assertSecurityHeaders(response) {
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("content-security-policy"), "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'");
  assert.equal(response.headers.get("strict-transport-security"), "max-age=31536000");
  assert.equal(response.headers.get("permissions-policy"), "accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "DENY");
}

test("serves a responsive console shell with restrictive security headers", async () => {
  const response = await worker.fetch(request("/"), {});
  assert.equal(response.status, 200);
  assert.ok(response.headers.get("content-type").includes("text/html"));
  assertSecurityHeaders(response);
  const html = await response.text();
  assert.match(html, /Cloud Development Pool/);
  assert.match(html, /execution disabled/);
});

test("uses the approved graphite design tokens and mobile-responsive layout", async () => {
  const response = await worker.fetch(request("/"), {});
  const html = await response.text();
  assert.match(html, /name="viewport" content="width=device-width,initial-scale=1"/);
  for (const token of [
    "--pool-bg: #111111",
    "--pool-surface: #1B1B1B",
    "--pool-panel: #292929",
    "--pool-border: #414141",
    "--pool-secondary: #777777",
    "--pool-muted: #B0B0B0",
    "--pool-text: #D5D5D5",
    "--pool-highlight: #F2F2F2"
  ]) {
    assert.ok(html.includes(token), `missing design token: ${token}`);
  }
  assert.match(html, /width: min\(48rem, calc\(100% - 2\.5rem\)\)/);
  assert.match(html, /a:focus-visible/);
  assert.doesNotMatch(html, /#(?:10151d|182231|344154|edf2f7|8bc5ff|b7e4c7)\b/i);
});

test("health endpoint is available and explicitly keeps dispatch disabled", async () => {
  const response = await worker.fetch(request("/health"), {});
  assert.equal(response.status, 200);
  assertSecurityHeaders(response);
  assert.deepEqual(await response.json(), {
    status: "ok",
    service: "cloud-pool-console",
    execution: { dispatchEnabled: false }
  });
});

test("reports missing D1 binding as degraded without enabling execution", async () => {
  const response = await worker.fetch(request("/api/status"), {});
  assert.equal(response.status, 503);
  assertSecurityHeaders(response);
  const body = await response.json();
  assert.equal(body.reason, "D1_BINDING_UNAVAILABLE");
  assert.equal(body.execution.dispatchEnabled, false);
});

test("performs only a read-only D1 schema probe", async () => {
  let sql = "";
  const env = {
    POOL_DB: {
      prepare(statement) {
        sql = statement;
        return { first: async () => ({ table_count: 20 }) };
      }
    }
  };
  const response = await worker.fetch(request("/api/status"), env);
  assert.equal(response.status, 200);
  assertSecurityHeaders(response);
  assert.equal(sql, "SELECT COUNT(*) AS table_count FROM sqlite_master WHERE type = 'table'");
  assert.match(sql, /^SELECT/);
  assert.doesNotMatch(sql, /INSERT|UPDATE|DELETE|DROP|ALTER/i);
  assert.deepEqual(await response.json(), {
    status: "ok",
    ledger: { connected: true, tableCount: 20, access: "read-only" },
    execution: { dispatchEnabled: false }
  });
});

test("fails closed when D1 read fails", async () => {
  const env = { POOL_DB: { prepare: () => ({ first: async () => { throw new Error("offline"); } }) } };
  const response = await worker.fetch(request("/api/status"), env);
  assert.equal(response.status, 503);
  assertSecurityHeaders(response);
  assert.equal((await response.json()).reason, "D1_READ_FAILED");
});

test("rejects mutation methods and unknown paths with security headers", async () => {
  const methodDenied = await worker.fetch(request("/api/status", "POST"), {});
  assert.equal(methodDenied.status, 405);
  assertSecurityHeaders(methodDenied);
  const missing = await worker.fetch(request("/unknown"), {});
  assert.equal(missing.status, 404);
  assertSecurityHeaders(missing);
});

test("fails closed when D1 returns an invalid schema count", async () => {
  for (const table_count of [null, "20", -1, 1.5, Number.NaN]) {
    const env = {
      POOL_DB: {
        prepare: () => ({ first: async () => ({ table_count }) })
      }
    };
    const response = await worker.fetch(request("/api/status"), env);
    assert.equal(response.status, 503, `table_count=${String(table_count)}`);
    assertSecurityHeaders(response);
    assert.deepEqual(await response.json(), {
      status: "degraded",
      reason: "D1_READ_FAILED",
      execution: { dispatchEnabled: false }
    });
  }
});
