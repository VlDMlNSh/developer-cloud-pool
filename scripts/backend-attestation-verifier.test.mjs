import assert from "node:assert/strict";
import test from "node:test";
import { createPublicKey, generateKeyPairSync, sign } from "node:crypto";
import {
  buildBackendAttestationSigningBytes,
  computeBackendAttestationDigest,
  createBackendAttestationVerifier,
  createTrustedBackendAttestationVerifier,
  verifyBackendAttestationSignature,
  verifyEd25519SignatureBytes,
  ATTESTATION_ISSUER,
  TRUSTED_BACKEND_ATTESTOR_KEYS
} from "./backend-attestation-verifier.mjs";
import {
  evaluateExecutorBackendAdmission,
  REQUIRED_CAPABILITIES,
  REQUIRED_EVIDENCE
} from "./executor-backend-policy.mjs";

const NOW = 1_800_000_000_000;
const DIGEST = "a".repeat(64);
const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const publicKeyPem = publicKey.export({ type: "spki", format: "pem" });

function keyRegistry(overrides = {}) {
  return {
    "test-attestor-key": {
      issuer: ATTESTATION_ISSUER,
      algorithm: "Ed25519",
      publicKeyPem,
      notBefore: NOW - 60_000,
      notAfter: NOW + 24 * 60 * 60_000,
      revokedAt: null,
      ...overrides
    }
  };
}

function unsignedRecord() {
  return {
    schemaVersion: 1,
    issuer: ATTESTATION_ISSUER,
    keyId: "test-attestor-key",
    backendId: "backend-microvm-01",
    hostId: "host-approved-01",
    profileId: "jarvis-code-sandbox-v1",
    qualificationStatus: "QUALIFIED",
    isolationClass: "microvm",
    runtimeDigest: DIGEST,
    observedAt: NOW - 60_000,
    validUntil: NOW + 60 * 60_000,
    capabilities: Object.fromEntries(REQUIRED_CAPABILITIES.map((key) => [key, true])),
    evidence: Object.fromEntries(REQUIRED_EVIDENCE.map((key) => [key, DIGEST]))
  };
}

function signedRecord() {
  const record = unsignedRecord();
  record.attestationDigest = computeBackendAttestationDigest(record);
  const bytes = buildBackendAttestationSigningBytes(record);
  record.signature = sign(null, bytes, privateKey).toString("base64url");
  return record;
}

const request = {
  taskId: "task-001",
  profileId: "jarvis-code-sandbox-v1",
  targetSha: "b".repeat(40),
  backendId: "backend-microvm-01"
};

test("matches RFC 8032 section 7.1 Ed25519 TEST 1", () => {
  // Published RFC test vector; no private key or signing operation is needed.
  const publicKeyRaw = Buffer.from(
    "d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a",
    "hex"
  );
  const publicKeyDer = Buffer.concat([
    Buffer.from("302a300506032b6570032100", "hex"),
    publicKeyRaw
  ]);
  const publicKeyPem = createPublicKey({ key: publicKeyDer, format: "der", type: "spki" })
    .export({ type: "spki", format: "pem" });
  const signature = Buffer.from(
    "e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e06522490155" +
    "5fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b",
    "hex"
  ).toString("base64url");

  assert.equal(verifyEd25519SignatureBytes(Buffer.alloc(0), signature, publicKeyPem), true);
  assert.equal(verifyEd25519SignatureBytes(Buffer.from("x"), signature, publicKeyPem), false);
});

test("accepts a correctly signed Ed25519 backend attestation from the trusted key registry", () => {
  const record = signedRecord();
  assert.equal(verifyBackendAttestationSignature(record, keyRegistry(), NOW), true);
  const verifier = (value) => verifyBackendAttestationSignature(value, keyRegistry(), NOW);
  const admitted = evaluateExecutorBackendAdmission(request, record, NOW, verifier);
  assert.equal(admitted.decision, "ADMISSION_ELIGIBLE");
  assert.equal(admitted.dispatch, false);
  assert.equal(admitted.executionAuthorized, false);
});

test("rejects altered payload, digest and signature", () => {
  const payloadChanged = signedRecord();
  payloadChanged.hostId = "host-substituted";
  assert.equal(verifyBackendAttestationSignature(payloadChanged, keyRegistry(), NOW), false);

  const digestChanged = signedRecord();
  digestChanged.attestationDigest = "f".repeat(64);
  assert.equal(verifyBackendAttestationSignature(digestChanged, keyRegistry(), NOW), false);

  const signatureChanged = signedRecord();
  signatureChanged.signature = "A".repeat(86);
  assert.equal(verifyBackendAttestationSignature(signatureChanged, keyRegistry(), NOW), false);
});

test("rejects unknown key IDs, issuer substitution and wrong key material", () => {
  const unknownKey = signedRecord();
  unknownKey.keyId = "not-in-registry";
  assert.equal(verifyBackendAttestationSignature(unknownKey, keyRegistry(), NOW), false);

  const wrongIssuer = signedRecord();
  wrongIssuer.issuer = "untrusted-issuer";
  assert.equal(verifyBackendAttestationSignature(wrongIssuer, keyRegistry(), NOW), false);

  const { publicKey: otherPublicKey } = generateKeyPairSync("ed25519");
  const wrongRegistry = keyRegistry({ publicKeyPem: otherPublicKey.export({ type: "spki", format: "pem" }) });
  assert.equal(verifyBackendAttestationSignature(signedRecord(), wrongRegistry, NOW), false);
});

test("rejects expired, not-yet-valid and revoked public keys", () => {
  const record = signedRecord();
  assert.equal(verifyBackendAttestationSignature(record, keyRegistry({ notAfter: NOW }), NOW), false);
  assert.equal(verifyBackendAttestationSignature(record, keyRegistry({ notBefore: NOW + 1 }), NOW), false);
  assert.equal(verifyBackendAttestationSignature(record, keyRegistry({ revokedAt: NOW }), NOW), false);
});

test("rejects malformed key registry, unsupported algorithms and non-Ed25519 keys", () => {
  const record = signedRecord();
  assert.equal(verifyBackendAttestationSignature(record, {}, NOW), false);
  assert.equal(verifyBackendAttestationSignature(record, keyRegistry({ algorithm: "RSA" }), NOW), false);
  assert.equal(verifyBackendAttestationSignature(record, keyRegistry({ publicKeyPem: "not-a-key" }), NOW), false);
  assert.equal(verifyBackendAttestationSignature(record, keyRegistry(), null), false);
});

test("attestation verifier callback uses its invocation-time trusted sample for key lifecycle", () => {
  const record = signedRecord();
  const verifier = createBackendAttestationVerifier(keyRegistry({
    notBefore: NOW,
    notAfter: NOW + 30_000
  }));

  assert.equal(verifier(record, NOW), true);
  assert.equal(verifier(record, NOW - 1), false);
  assert.equal(verifier(record, NOW + 30_000), false);

  const admittedAtStart = evaluateExecutorBackendAdmission(request, record, NOW, verifier);
  assert.equal(admittedAtStart.decision, "ADMISSION_ELIGIBLE");
  assert.equal(admittedAtStart.dispatch, false);
  assert.equal(admittedAtStart.executionAuthorized, false);

  const rejectedBeforeStart = evaluateExecutorBackendAdmission(request, record, NOW - 1, verifier);
  assert.equal(rejectedBeforeStart.decision, "DENY");
  assert.equal(rejectedBeforeStart.reason, "BACKEND_SIGNATURE_VERIFICATION_FAILED");

  const rejectedAfterExpiry = evaluateExecutorBackendAdmission(request, record, NOW + 30_000, verifier);
  assert.equal(rejectedAfterExpiry.decision, "DENY");
  assert.equal(rejectedAfterExpiry.reason, "BACKEND_SIGNATURE_VERIFICATION_FAILED");
});

test("requires exact own-field payloads and denies empty production trust roots", () => {
  const inherited = Object.create(signedRecord());
  assert.equal(verifyBackendAttestationSignature(inherited, keyRegistry(), NOW), false);
  const extraField = signedRecord(); extraField.untrustedExtra = true;
  assert.equal(verifyBackendAttestationSignature(extraField, keyRegistry(), NOW), false);
  assert.deepEqual(TRUSTED_BACKEND_ATTESTOR_KEYS, {});
  const productionVerifier = createTrustedBackendAttestationVerifier();
  assert.equal(productionVerifier.length, 2);
  assert.equal(productionVerifier(signedRecord(), NOW), false);
  assert.equal(productionVerifier(signedRecord()), false);
});
