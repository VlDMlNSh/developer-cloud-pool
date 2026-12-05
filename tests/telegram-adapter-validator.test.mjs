import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { validateTelegramIngress } from "../scripts/telegram-adapter-validator.mjs";

const fixture = JSON.parse(fs.readFileSync(new URL("./fixtures/telegram-updates.v1.json", import.meta.url), "utf8"));

test("all Pass 203 synthetic vectors preserve the expected fail-closed decision", () => {
  assert.equal(fixture.cases.length, 16);
  for (const vector of fixture.cases) {
    const result = validateTelegramIngress({ kind: vector.kind, input: vector.input });
    assert.equal(result.decision, vector.expected.decision, vector.id);
    if (vector.expected.reason) assert.equal(result.reason, vector.expected.reason, vector.id);
    assert.equal(result.dispatch, false, vector.id);
    assert.equal(result.executionAuthorized, false, vector.id);
    assert.equal(result.credentialsIssued, false, vector.id);
  }
});

test("valid owner ingress creates only a typed pending request with stable idempotency", () => {
  const input = { update_id: 77, chat_type: "private", sender_id: "10001", chat_id: "10001",
    paired_owner: true, bot_identity_valid: true, payload_type: "text", payload_bytes: 3 };
  const a = validateTelegramIngress({ kind: "bot_update", input });
  const b = validateTelegramIngress({ kind: "bot_update", input });
  assert.equal(a.type, "pending_request");
  assert.equal(a.request.idempotencyKey, b.request.idempotencyKey);
  assert.equal(a.dispatch, false);
  assert.equal(a.executionAuthorized, false);
  assert.equal(a.credentialsIssued, false);
});

test("rejects out-of-order updates and forged privileged flags", () => {
  const input = { update_id: 10, chat_type: "private", sender_id: "10001", chat_id: "10001",
    paired_owner: true, bot_identity_valid: true, payload_type: "text" };
  assert.equal(validateTelegramIngress({ kind: "bot_update", input }, { lastUpdateId: 10 }).reason, "OUT_OF_ORDER_UPDATE");
  assert.equal(validateTelegramIngress({ kind: "bot_update", input, dispatch: true }).reason, "PRIVILEGED_OR_UNKNOWN_ENVELOPE_FIELD");
  assert.equal(validateTelegramIngress({ kind: "bot_update", input, executionAuthorized: true }).reason, "PRIVILEGED_OR_UNKNOWN_ENVELOPE_FIELD");
});

test("rejects unknown fields and malformed rate-limit counters", () => {
  const base = { update_id: 11, chat_type: "private", sender_id: "10001", chat_id: "10001",
    paired_owner: true, bot_identity_valid: true, payload_type: "text" };
  assert.equal(validateTelegramIngress({ kind: "bot_update", input: { ...base, executionAuthorized: true } }).reason, "UNKNOWN_INPUT_FIELD");
  assert.equal(validateTelegramIngress({ kind: "bot_update", input: base, dispatch: false }).reason, "PRIVILEGED_OR_UNKNOWN_ENVELOPE_FIELD");
  assert.equal(validateTelegramIngress({ kind: "bot_update", input: { ...base, requests_in_window: -1, limit: 60 } }).reason, "RATE_LIMITED");
});

test("fails closed for malformed envelopes and unsupported OIDC claims", () => {
  assert.equal(validateTelegramIngress(null).decision, "REJECT");
  assert.equal(validateTelegramIngress({ kind: "telegram_login_oidc", input: {} }).decision, "REJECT");
});

test("rejects OIDC nonce mismatch and preserves reconciliation when Cloud Pool API is unavailable", () => {
  const oidc = { signature_valid: true, issuer_valid: true, audience_valid: true,
    state_valid: true, nonce_valid: false, pkce_valid: true };
  assert.equal(validateTelegramIngress({ kind: "telegram_login_oidc", input: oidc }).reason, "OIDC_NONCE_MISMATCH");
  const unavailable = validateTelegramIngress({ kind: "cloud_pool_api", input: { api_available: false } });
  assert.equal(unavailable.decision, "PENDING_RECONCILIATION");
  assert.equal(unavailable.reason, "CLOUD_POOL_API_UNAVAILABLE");
  assert.equal(unavailable.retryMustBeIdempotent, true);
  assert.equal(unavailable.dispatch, false);
  assert.equal(unavailable.executionAuthorized, false);
  assert.equal(unavailable.credentialsIssued, false);
});
