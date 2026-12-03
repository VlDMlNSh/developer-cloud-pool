import assert from "node:assert/strict";
import test from "node:test";
import {
  GITHUB_WEBHOOK_INGRESS_LIMITS,
  verifyGitHubWebhookDelivery
} from "./github-webhook-signature.mjs";

const SECRET = "It's a Secret to Everybody";
const BODY = new TextEncoder().encode("Hello, World!");
const SIGNATURE =
  "sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17";
const DELIVERY_ID = "0b989ba4-242f-11e5-81e1-c7b6966d2516";

function request(overrides = {}) {
  return {
    rawBody: BODY,
    signatureHeader: SIGNATURE,
    deliveryId: DELIVERY_ID,
    eventName: "issue_comment",
    secret: SECRET,
    ...overrides
  };
}

test("verifies GitHub's published HMAC-SHA256 test vector", async () => {
  const result = await verifyGitHubWebhookDelivery(request());
  assert.equal(result.decision, "TRANSPORT_VERIFIED");
  assert.equal(result.deliveryId, DELIVERY_ID);
  assert.equal(result.eventName, "issue_comment");
  assert.equal(result.signatureScheme, "HMAC-SHA256");
  assert.match(result.payloadSha256, /^[0-9a-f]{64}$/);
  assert.equal(result.commandIdempotencyKey, null);
  assert.equal(result.commandAdmission, "NOT_EVALUATED");
  assert.equal(result.dispatch, false);
  assert.equal(result.executionAuthorized, false);
});

test("rejects a body altered by one byte", async () => {
  const altered = Uint8Array.from(BODY);
  altered[altered.length - 1] ^= 1;
  const result = await verifyGitHubWebhookDelivery(request({ rawBody: altered }));
  assert.equal(result.reason, "WEBHOOK_SIGNATURE_INVALID");
  assert.equal(result.dispatch, false);
});

test("rejects re-serialized body bytes, including an added newline", async () => {
  const altered = new TextEncoder().encode("Hello, World!\n");
  const result = await verifyGitHubWebhookDelivery(request({ rawBody: altered }));
  assert.equal(result.reason, "WEBHOOK_SIGNATURE_INVALID");
});

test("rejects missing, malformed, and wrong-prefix signatures", async (t) => {
  for (const [name, signatureHeader, expected] of [
    ["missing", undefined, "WEBHOOK_SIGNATURE_MISSING"],
    ["malformed hex", "sha256=xyz", "WEBHOOK_SIGNATURE_MALFORMED"],
    ["wrong algorithm", "sha1=" + "0".repeat(64), "WEBHOOK_SIGNATURE_MALFORMED"],
    ["wrong digest size", "sha256=" + "0".repeat(62), "WEBHOOK_SIGNATURE_MALFORMED"]
  ]) {
    await t.test(name, async () => {
      const result = await verifyGitHubWebhookDelivery(request({ signatureHeader }));
      assert.equal(result.reason, expected);
    });
  }
});

test("fails closed for missing secret and unsupported body representations", async (t) => {
  await t.test("missing secret", async () => {
    const result = await verifyGitHubWebhookDelivery(request({ secret: "" }));
    assert.equal(result.reason, "WEBHOOK_SECRET_UNAVAILABLE");
  });
  await t.test("string body is not accepted", async () => {
    const result = await verifyGitHubWebhookDelivery(request({ rawBody: "Hello, World!" }));
    assert.equal(result.reason, "WEBHOOK_RAW_BODY_INVALID");
  });
});

test("requires a GUID delivery header and the exact allowed event", async (t) => {
  await t.test("missing delivery id", async () => {
    const result = await verifyGitHubWebhookDelivery(request({ deliveryId: "" }));
    assert.equal(result.reason, "WEBHOOK_DELIVERY_ID_INVALID");
  });
  await t.test("malformed delivery id", async () => {
    const result = await verifyGitHubWebhookDelivery(request({ deliveryId: "not-a-guid" }));
    assert.equal(result.reason, "WEBHOOK_DELIVERY_ID_INVALID");
  });
  await t.test("unapproved event", async () => {
    const result = await verifyGitHubWebhookDelivery(request({ eventName: "issues" }));
    assert.equal(result.reason, "WEBHOOK_EVENT_NOT_ALLOWED");
  });
});

test("bounds the raw request body before cryptographic processing", async () => {
  const rawBody = new Uint8Array(GITHUB_WEBHOOK_INGRESS_LIMITS.maxBodyBytes + 1);
  const result = await verifyGitHubWebhookDelivery(request({ rawBody }));
  assert.equal(result.reason, "WEBHOOK_BODY_TOO_LARGE");
});

test("snapshots the caller's byte view and accepts ArrayBuffer input", async () => {
  const source = Uint8Array.from(BODY);
  const pending = verifyGitHubWebhookDelivery(request({
    rawBody: source.buffer
  }));
  source.fill(0);
  const result = await pending;
  assert.equal(result.decision, "TRANSPORT_VERIFIED");
});
