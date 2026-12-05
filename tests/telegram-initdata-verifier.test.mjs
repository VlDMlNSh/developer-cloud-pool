import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { verifyTelegramMiniAppInitData } from "../scripts/telegram-initdata-verifier.mjs";

const TEST_ONLY_BOT_TOKEN = "synthetic-test-token-not-a-real-telegram-credential";
const NOW = 1_800_000_000;

function makeInitData(fields, token = TEST_ONLY_BOT_TOKEN) {
  const entries = Object.entries(fields)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, value]) => `${key}=${value}`);
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  const hash = createHmac("sha256", secret).update(entries.join("\n")).digest("hex");
  return new URLSearchParams([...Object.entries(fields), ["hash", hash]]).toString();
}

function baseFields(overrides = {}) {
  return {
    auth_date: String(NOW - 60),
    user: JSON.stringify({ id: 123456789, first_name: "Synthetic" }),
    query_id: "synthetic-query",
    ...overrides,
  };
}

const options = { nowSeconds: NOW };

test("accepts a valid HMAC and returns only an identity pending owner link", async () => {
  const raw = makeInitData(baseFields());
  const result = await verifyTelegramMiniAppInitData(raw, TEST_ONLY_BOT_TOKEN, options);
  assert.equal(result.ok, true);
  assert.equal(result.decision, "IDENTITY_VERIFIED_PENDING_OWNER_LINK");
  assert.deepEqual(result.identity, {
    provider: "telegram",
    subject: "123456789",
    authDate: NOW - 60,
  });
  assert.equal(result.ownerAuthorized, false);
  assert.equal(result.dispatch, false);
  assert.equal(result.executionAuthorized, false);
  assert.equal(result.credentialsIssued, false);
});

test("rejects signatures created with another bot token and modified user data", async () => {
  const raw = makeInitData(baseFields());
  const wrongToken = await verifyTelegramMiniAppInitData(raw, "different-synthetic-token", options);
  assert.equal(wrongToken.reason, "INITDATA_SIGNATURE_INVALID");

  const tampered = raw.replace("123456789", "123456788");
  const changed = await verifyTelegramMiniAppInitData(tampered, TEST_ONLY_BOT_TOKEN, options);
  assert.equal(changed.reason, "INITDATA_SIGNATURE_INVALID");
});

test("rejects missing, malformed and stale auth dates", async () => {
  const missing = await verifyTelegramMiniAppInitData(
    makeInitData({ user: JSON.stringify({ id: 123456789 }) }), TEST_ONLY_BOT_TOKEN, options);
  assert.equal(missing.reason, "AUTH_DATE_INVALID");

  const malformed = await verifyTelegramMiniAppInitData(
    makeInitData(baseFields({ auth_date: "not-a-date" })), TEST_ONLY_BOT_TOKEN, options);
  assert.equal(malformed.reason, "AUTH_DATE_INVALID");

  const stale = await verifyTelegramMiniAppInitData(
    makeInitData(baseFields({ auth_date: String(NOW - 601) })), TEST_ONLY_BOT_TOKEN, options);
  assert.equal(stale.reason, "INITDATA_EXPIRED");
});

test("rejects future-dated initData and duplicate parameters", async () => {
  const future = await verifyTelegramMiniAppInitData(
    makeInitData(baseFields({ auth_date: String(NOW + 31) })), TEST_ONLY_BOT_TOKEN, options);
  assert.equal(future.reason, "AUTH_DATE_IN_FUTURE");

  const valid = makeInitData(baseFields());
  const duplicate = await verifyTelegramMiniAppInitData(
    valid + "&auth_date=" + encodeURIComponent(String(NOW - 60)),
    TEST_ONLY_BOT_TOKEN, options);
  assert.equal(duplicate.reason, "INITDATA_QUERY_INVALID");
});

test("rejects malformed encoding, bad hash and oversized input", async () => {
  assert.equal((await verifyTelegramMiniAppInitData("user=%ZZ", TEST_ONLY_BOT_TOKEN, options)).reason,
    "INITDATA_QUERY_INVALID");
  assert.equal((await verifyTelegramMiniAppInitData("auth_date=1&user=%7B%7D&hash=xyz",
    TEST_ONLY_BOT_TOKEN, options)).reason, "INITDATA_HASH_INVALID");
  assert.equal((await verifyTelegramMiniAppInitData("x".repeat(20000), TEST_ONLY_BOT_TOKEN, options)).reason,
    "INITDATA_TOO_LARGE");
});

test("rejects malformed user identity and invalid options", async () => {
  const badUser = await verifyTelegramMiniAppInitData(
    makeInitData(baseFields({ user: JSON.stringify({ id: "123456789" }) })),
    TEST_ONLY_BOT_TOKEN, options);
  assert.equal(badUser.reason, "INITDATA_USER_INVALID");

  const invalidOptions = await verifyTelegramMiniAppInitData(
    makeInitData(baseFields()), TEST_ONLY_BOT_TOKEN, { maxAgeSeconds: 0 });
  assert.equal(invalidOptions.reason, "VALIDATION_OPTIONS_INVALID");
});

test("includes all signed fields except hash in the check string", async () => {
  const raw = makeInitData(baseFields({ signature: "synthetic-third-party-signature" }));
  const result = await verifyTelegramMiniAppInitData(raw, TEST_ONLY_BOT_TOKEN, options);
  assert.equal(result.ok, true);
});

test("fails closed when the trusted bot credential is unavailable", async () => {
  const raw = makeInitData(baseFields());
  const result = await verifyTelegramMiniAppInitData(raw, "", options);
  assert.equal(result.reason, "BOT_CREDENTIAL_UNAVAILABLE");
  assert.equal(result.ownerAuthorized, false);
  assert.equal(result.dispatch, false);
  assert.equal(result.executionAuthorized, false);
  assert.equal(result.credentialsIssued, false);
});
