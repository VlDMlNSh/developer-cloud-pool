import assert from "node:assert/strict";
import test from "node:test";
import { generateKeyPairSync, sign } from "node:crypto";
import {
  createExecutorBackendAttestationVerifier,
  computeExecutorBackendAttestationDigest,
  executorBackendAttestationSigningBytes,
  EXECUTOR_BACKEND_ATTESTATION_ISSUER
} from "./executor-backend-attestation.mjs";
import { evaluateExecutorBackendAdmission } from "./executor-backend-policy.mjs";
import { REQUIRED_CAPABILITIES, REQUIRED_EVIDENCE } from "./executor-backend-policy.mjs";

const NOW = 1_800_000_000_000;
const DIGEST = "a".repeat(64);
const request = {
  taskId: "task-001",
  profileId: "jarvis-code-sandbox-v1",
  targetSha: "b".repeat(40),
  backendId: "backend-microvm-01"
};

function signedFixture() {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const record = {
    schemaVersion: 1,
    issuer: EXECUTOR_BACKEND_ATTESTATION_ISSUER,
    keyId: "backend-attestor-key-01",
    signature: Buffer.alloc(64).toString("base64url"),
    backendId: request.backendId,
    hostId: "host-approved-01",
    profileId: request.profileId,
    qualificationStatus: "QUALIFIED",
    isolationClass: "microvm",
    runtimeDigest: DIGEST,
    observedAt: NOW - 60_000,
    validUntil: NOW + 60 * 60_000,
    capabilities: Object.fromEntries(REQUIRED_CAPABILITIES.map((key) => [key, true])),
    evidence: Object.fromEntries(REQUIRED_EVIDENCE.map((key) => [key, DIGEST])),
    attestationDigest: "0".repeat(64)
  };
  record.attestationDigest = computeExecutorBackendAttestationDigest(record);
  record.signature = sign(null, executorBackendAttestationSigningBytes(record), privateKey)
    .toString("base64url");
  return {
    record,
    trustedKey: {
      issuer: record.issuer,
      keyId: record.keyId,
      publicKeyPem: publicKey.export({ type: "spki", format: "pem" })
    }
  };
}

test("a real Ed25519 signature is required before the backend policy can admit", () => {
  const { record, trustedKey } = signedFixture();
  const verify = createExecutorBackendAttestationVerifier([trustedKey]);
  assert.equal(verify(record), true);
  const result = evaluateExecutorBackendAdmission(request, record, NOW, verify);
  assert.equal(result.decision, "ADMISSION_ELIGIBLE");
  assert.equal(result.dispatch, false);
  assert.equal(result.executionAuthorized, false);
  assert.equal(result.attestationDigest, record.attestationDigest);
});

test("payload tampering invalidates the digest and Ed25519 signature", () => {
  const { record, trustedKey } = signedFixture();
  const verify = createExecutorBackendAttestationVerifier([trustedKey]);
  const changedBackend = { ...record, backendId: "backend-other" };
  const changedEvidence = {
    ...record,
    evidence: { ...record.evidence, egressDeny: "c".repeat(64) }
  };
  assert.equal(verify(changedBackend), false);
  assert.equal(verify(changedEvidence), false);
});

test("signature and digest tampering fail closed", () => {
  const { record, trustedKey } = signedFixture();
  const verify = createExecutorBackendAttestationVerifier([trustedKey]);
  const changedSignature = { ...record, signature: "A".repeat(86) };
  const changedDigest = { ...record, attestationDigest: "f".repeat(64) };
  assert.equal(verify(changedSignature), false);
  assert.equal(verify(changedDigest), false);
});

test("issuer, key ID and trusted-key identity are bound to the signature", () => {
  const { record, trustedKey } = signedFixture();
  const verify = createExecutorBackendAttestationVerifier([trustedKey]);
  assert.equal(verify({ ...record, issuer: "other-issuer" }), false);
  assert.equal(verify({ ...record, keyId: "other-key" }), false);
  const other = signedFixture();
  assert.equal(createExecutorBackendAttestationVerifier([other.trustedKey])(record), false);
});

test("an empty trust registry admits nothing and does not invent a default key", () => {
  const { record } = signedFixture();
  assert.equal(createExecutorBackendAttestationVerifier([])(record), false);
});

test("canonicalization is independent of property insertion order", () => {
  const { record, trustedKey } = signedFixture();
  const reverseObject = (value) => Object.fromEntries(
    Object.keys(value).reverse().map((key) => [key, value[key]])
  );
  const reordered = reverseObject(record);
  reordered.capabilities = reverseObject(record.capabilities);
  reordered.evidence = reverseObject(record.evidence);
  assert.equal(
    computeExecutorBackendAttestationDigest(reordered),
    record.attestationDigest
  );
  assert.equal(createExecutorBackendAttestationVerifier([trustedKey])(reordered), true);
});

test("unknown, inherited, accessor and array fields are rejected", () => {
  const { record, trustedKey } = signedFixture();
  const verify = createExecutorBackendAttestationVerifier([trustedKey]);
  assert.equal(verify({ ...record, unexpected: true }), false);
  const inherited = Object.create(record);
  assert.equal(verify(inherited), false);
  const accessor = { ...record };
  Object.defineProperty(accessor, "backendId", {
    enumerable: true,
    get() { throw new Error("getter must not execute"); }
  });
  assert.equal(verify(accessor), false);
  assert.equal(verify([]), false);
  const arrayCapabilities = { ...record, capabilities: [] };
  assert.equal(verify(arrayCapabilities), false);
});

test("non-canonical base64url signatures and malformed public keys are rejected", () => {
  const { record, trustedKey } = signedFixture();
  const verify = createExecutorBackendAttestationVerifier([trustedKey]);
  assert.equal(verify({ ...record, signature: record.signature + "=" }), false);
  assert.throws(() => createExecutorBackendAttestationVerifier([{
    ...trustedKey,
    publicKeyPem: "not a PEM key"
  }]), /TRUSTED_KEY_ENTRY_INVALID/);
});

test("duplicate key identities and non-Ed25519 keys cannot enter the trust registry", () => {
  const { trustedKey } = signedFixture();
  assert.throws(() => createExecutorBackendAttestationVerifier([
    trustedKey, trustedKey
  ]), /TRUSTED_KEY_DUPLICATE/);
  const { publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  assert.throws(() => createExecutorBackendAttestationVerifier([{
    ...trustedKey,
    publicKeyPem: publicKey.export({ type: "spki", format: "pem" })
  }]), /TRUSTED_KEY_ALGORITHM_INVALID/);
});

test("invalid Unicode and nested values cannot be hashed as an attestation", () => {
  const { record } = signedFixture();
  assert.throws(() => computeExecutorBackendAttestationDigest({
    ...record,
    qualificationStatus: "\ud800"
  }), /ATTESTATION_UNICODE_INVALID/);
  assert.throws(() => computeExecutorBackendAttestationDigest({
    ...record,
    evidence: ["not", "an", "object"]
  }), /ATTESTATION_EVIDENCE_INVALID/);
});
