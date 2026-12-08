import test from "node:test";
import assert from "node:assert/strict";
import { verifyTurnstileToken } from "../src/auth-policy.mjs";

const validResponse = {
  success: true,
  hostname: "jarvis.example.test",
  action: "oauth_start"
};

test("Siteverify is POSTed to the fixed endpoint and verifies exact action and hostname", async () => {
  let request;
  const result = await verifyTurnstileToken({
    secret: "synthetic-secret",
    token: "synthetic-token",
    expectedHostname: "jarvis.example.test",
    fetcher: async (url, init) => {
      request = { url: String(url), init };
      return new Response(JSON.stringify(validResponse), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }
  });

  assert.deepEqual(result, { valid: true, reason: null });
  assert.equal(request.url, "https://challenges.cloudflare.com/turnstile/v0/siteverify");
  assert.equal(new URL(request.url).search, "");
  assert.equal(request.init.method, "POST");
  assert.equal(request.init.headers["Content-Type"], "application/x-www-form-urlencoded");
  const body = new URLSearchParams(request.init.body);
  assert.equal(body.get("secret"), "synthetic-secret");
  assert.equal(body.get("response"), "synthetic-token");
});

test("Siteverify rejects a hostname mismatch", async () => {
  const result = await verifyTurnstileToken({
    secret: "synthetic-secret",
    token: "synthetic-token",
    expectedHostname: "other.example.test",
    fetcher: async () => new Response(JSON.stringify(validResponse), { status: 200 })
  });
  assert.deepEqual(result, { valid: false, reason: "rejected" });
});

test("Siteverify rejects an action mismatch", async () => {
  const result = await verifyTurnstileToken({
    secret: "synthetic-secret",
    token: "synthetic-token",
    expectedHostname: "jarvis.example.test",
    expectedAction: "different_action",
    fetcher: async () => new Response(JSON.stringify(validResponse), { status: 200 })
  });
  assert.deepEqual(result, { valid: false, reason: "rejected" });
});

test("Siteverify rejects a negative validation result", async () => {
  const result = await verifyTurnstileToken({
    secret: "synthetic-secret",
    token: "synthetic-token",
    expectedHostname: "jarvis.example.test",
    fetcher: async () => new Response(JSON.stringify({ success: false }), { status: 200 })
  });
  assert.deepEqual(result, { valid: false, reason: "rejected" });
});

test("missing, oversized, or non-ASCII tokens are rejected without a provider request", async () => {
  let calls = 0;
  const fetcher = async () => {
    calls += 1;
    return new Response(JSON.stringify(validResponse), { status: 200 });
  };
  for (const token of ["", "x".repeat(2049), "bad\ntoken", "токен"]) {
    const result = await verifyTurnstileToken({
      secret: "synthetic-secret",
      token,
      expectedHostname: "jarvis.example.test",
      fetcher
    });
    assert.deepEqual(result, { valid: false, reason: "rejected" });
  }
  assert.equal(calls, 0);
});

test("network, non-success HTTP, and malformed JSON fail closed as unavailable", async () => {
  const base = {
    secret: "synthetic-secret",
    token: "synthetic-token",
    expectedHostname: "jarvis.example.test"
  };
  assert.deepEqual(
    await verifyTurnstileToken({ ...base, fetcher: async () => { throw new Error("offline"); } }),
    { valid: false, reason: "unavailable" }
  );
  assert.deepEqual(
    await verifyTurnstileToken({ ...base, fetcher: async () => new Response("busy", { status: 503 }) }),
    { valid: false, reason: "unavailable" }
  );
  assert.deepEqual(
    await verifyTurnstileToken({ ...base, fetcher: async () => new Response("not-json", { status: 200 }) }),
    { valid: false, reason: "unavailable" }
  );
});

test("missing secret, hostname, or fetcher fails closed", async () => {
  const fetcher = async () => new Response(JSON.stringify(validResponse), { status: 200 });
  for (const parameters of [
    { secret: "", token: "synthetic-token", expectedHostname: "jarvis.example.test", fetcher },
    { secret: "synthetic-secret", token: "synthetic-token", expectedHostname: "", fetcher },
    { secret: "synthetic-secret", token: "synthetic-token", expectedHostname: "jarvis.example.test", fetcher: null }
  ]) {
    const result = await verifyTurnstileToken(parameters);
    assert.deepEqual(result, { valid: false, reason: "rejected" });
  }
});
