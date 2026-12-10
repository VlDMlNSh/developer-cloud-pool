import test from "node:test";
import assert from "node:assert/strict";
import * as policy from "../src/auth-policy.mjs";

function getTrustedIp(headers) {
  assert.equal(typeof policy.getTrustedCloudflareClientIp, "function");
  return policy.getTrustedCloudflareClientIp(headers);
}

function rateLimit(events, clientHash, now) {
  assert.equal(typeof policy.evaluateOAuthStartRateLimit, "function");
  return policy.evaluateOAuthStartRateLimit(events, clientHash, now);
}

test("trusted client identity comes only from Cloudflare's edge header", () => {
  const headers = new Headers({
    "CF-Connecting-IP": "198.51.100.20",
    "X-Forwarded-For": "203.0.113.99",
    "X-Real-IP": "203.0.113.98"
  });
  assert.equal(getTrustedIp(headers), "198.51.100.20");
});

test("trusted client identity accepts valid IPv6 and canonicalizes its casing", () => {
  assert.equal(
    getTrustedIp(new Headers({ "CF-Connecting-IP": "2001:DB8::A" })),
    "2001:db8::a"
  );
});

test("equivalent IPv6 spellings map to one canonical client identity", () => {
  const full = getTrustedIp({ get: () => "2001:0DB8:0:0:0:0:0:1" });
  const compressed = getTrustedIp({ get: () => "2001:db8::1" });
  assert.equal(full, "2001:db8::1");
  assert.equal(compressed, "2001:db8::1");
});

test("control bytes in the edge identity are rejected", () => {
  const invalidControlValues = [
    "198.51.100.20\t",
    "198.51.100.20\u0000",
    "198.51.100.20\u001f"
  ];
  assert.deepEqual(
    invalidControlValues.map((value) => value.charCodeAt(value.length - 1)),
    [9, 0, 31]
  );
  for (const value of invalidControlValues) {
    assert.equal(getTrustedIp({ get: () => value }), null);
  }
});

test("missing edge identity never falls back to spoofable proxy headers", () => {
  for (const headers of [
    new Headers(),
    new Headers({ "X-Forwarded-For": "198.51.100.20" }),
    new Headers({ "X-Real-IP": "198.51.100.20" }),
    new Headers({ "True-Client-IP": "198.51.100.20" })
  ]) {
    assert.equal(getTrustedIp(headers), null);
  }
});

test("malformed or multi-valued Cloudflare identity is rejected", () => {
  for (const value of [
    "not-an-ip",
    "198.51.100.20, 203.0.113.10",
    "198.51.100.20:443",
    "unknown"
  ]) {
    assert.equal(getTrustedIp(new Headers({ "CF-Connecting-IP": value })), null);
  }
});

test("client rate limit denies the eleventh start within the rolling window", () => {
  const now = 1_000_000;
  const events = Array.from({ length: 10 }, (_, index) => ({
    client_hash: "client-a",
    created_at: now - index * 1_000
  }));
  const result = rateLimit(events, "client-a", now);
  assert.equal(result.allowed, false);
  assert.equal(result.scope, "client");
  assert.equal(result.retryAfterSeconds, 591);
});

test("global rate limit applies across different clients", () => {
  const now = 1_000_000;
  const events = Array.from({ length: 50 }, (_, index) => ({
    client_hash: `client-${index}`,
    created_at: now - 10_000
  }));
  const result = rateLimit(events, "a-new-client", now);
  assert.equal(result.allowed, false);
  assert.equal(result.scope, "global");
  assert.equal(result.retryAfterSeconds, 590);
});

test("events expire exactly at the rolling-window boundary", () => {
  const now = 1_000_000;
  const result = rateLimit(
    [{ client_hash: "client-a", created_at: now - policy.OAUTH_START_WINDOW_MS }],
    "client-a",
    now
  );
  assert.equal(result.allowed, true);
  assert.equal(result.retryAfterSeconds, 0);
});

test("future-dated rate-limit state fails closed instead of resetting the limit", () => {
  const now = 1_000_000;
  const result = rateLimit(
    [{ client_hash: "client-a", created_at: now + 1 }],
    "client-a",
    now
  );
  assert.equal(result.allowed, false);
  assert.equal(result.scope, "clock-skew");
  assert.equal(result.retryAfterSeconds, 600);
});
