import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluateExecutorBackendAdmission as evaluateAdmission,
  REQUIRED_CAPABILITIES,
  REQUIRED_EVIDENCE
} from "./executor-backend-policy.mjs";

const NOW = 1_800_000_000_000;
const DIGEST = "a".repeat(64);
const SIGNATURE = "s".repeat(86);
const request = {
  taskId: "task-001",
  profileId: "jarvis-code-sandbox-v1",
  targetSha: "b".repeat(40),
  backendId: "backend-microvm-01"
};

function evaluate(requestValue, record, now = NOW, verifier = () => true) {
  return evaluateAdmission(requestValue, record, now, verifier);
}

function qualifiedRecord() {
  return {
    schemaVersion: 1,
    issuer: "pool-backend-attestor-v1",
    keyId: "backend-attestor-key-01",
    signature: SIGNATURE,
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
    attestationDigest: DIGEST
  };
}

test("only a fresh signed qualified microVM backend is admission-eligible", () => {
  const result = evaluate(request, qualifiedRecord(), NOW);
  assert.equal(result.decision, "ADMISSION_ELIGIBLE");
  assert.equal(result.dispatch, false);
  assert.equal(result.executionAuthorized, false);
  assert.equal(result.backendId, request.backendId);
  assert.equal(result.runtimeDigest, DIGEST);
});

test("missing, unsigned, mismatched or unqualified backend records fail closed", () => {
  assert.equal(evaluate(request, null, NOW).reason, "BACKEND_ATTESTATION_MISSING");
  const unsigned = qualifiedRecord(); unsigned.signature = "invalid";
  assert.equal(evaluate(request, unsigned, NOW).reason, "BACKEND_ATTESTATION_UNTRUSTED");
  assert.equal(evaluate(request, qualifiedRecord(), NOW, () => false).reason,
    "BACKEND_SIGNATURE_VERIFICATION_FAILED");
  assert.equal(evaluateAdmission(request, qualifiedRecord(), NOW).reason,
    "BACKEND_SIGNATURE_VERIFIER_UNAVAILABLE");
  assert.equal(evaluateAdmission(request, qualifiedRecord(), NOW, () => { throw new Error("verify failure"); }).reason,
    "BACKEND_SIGNATURE_VERIFICATION_FAILED");
  const wrongBackend = qualifiedRecord(); wrongBackend.backendId = "other-backend";
  assert.equal(evaluate(request, wrongBackend, NOW).reason, "BACKEND_IDENTITY_MISMATCH");
  const unqualified = qualifiedRecord(); unqualified.qualificationStatus = "PLANNED";
  assert.equal(evaluate(request, unqualified, NOW).reason, "BACKEND_NOT_QUALIFIED");
});

test("shared-kernel containers cannot qualify as the CODE execution boundary", () => {
  const record = qualifiedRecord();
  record.isolationClass = "container-shared-kernel";
  assert.equal(evaluate(request, record, NOW).reason, "KERNEL_ISOLATION_REQUIRED");
});

test("all kernel, network, process, filesystem, quota, secret and audit capabilities are mandatory", () => {
  for (const capability of REQUIRED_CAPABILITIES) {
    const record = qualifiedRecord();
    record.capabilities[capability] = false;
    assert.equal(evaluate(request, record, NOW).reason, "BACKEND_CAPABILITIES_INCOMPLETE", capability);
  }
});

test("stale, expired, future-skewed and overlong attestations fail closed", () => {
  const stale = qualifiedRecord(); stale.observedAt = NOW - 25 * 60 * 60_000;
  assert.equal(evaluate(request, stale, NOW).reason, "BACKEND_ATTESTATION_STALE_OR_EXPIRED");
  const expired = qualifiedRecord(); expired.validUntil = NOW;
  assert.equal(evaluate(request, expired, NOW).reason, "BACKEND_ATTESTATION_STALE_OR_EXPIRED");
  const future = qualifiedRecord(); future.observedAt = NOW + 61_000;
  assert.equal(evaluate(request, future, NOW).reason, "BACKEND_ATTESTATION_STALE_OR_EXPIRED");
  const tooLong = qualifiedRecord(); tooLong.validUntil = tooLong.observedAt + 25 * 60 * 60_000;
  assert.equal(evaluate(request, tooLong, NOW).reason, "BACKEND_ATTESTATION_STALE_OR_EXPIRED");
});

test("digest-bound evidence and immutable runtime digest are mandatory", () => {
  const runtime = qualifiedRecord(); runtime.runtimeDigest = "latest";
  assert.equal(evaluate(request, runtime, NOW).reason, "RUNTIME_DIGEST_INVALID");
  const missingEvidence = qualifiedRecord(); missingEvidence.evidence.egressDeny = "not-a-digest";
  assert.equal(evaluate(request, missingEvidence, NOW).reason, "BACKEND_EVIDENCE_INCOMPLETE");
  const attestation = qualifiedRecord(); attestation.attestationDigest = "";
  assert.equal(evaluate(request, attestation, NOW).reason, "BACKEND_ATTESTATION_DIGEST_INVALID");
});

test("malformed task requests and missing trusted time fail closed", () => {
  assert.equal(evaluate({ ...request, targetSha: "main" }, qualifiedRecord(), NOW).reason, "REQUEST_INVALID");
  assert.equal(evaluate({ ...request, profileId: "arbitrary" }, qualifiedRecord(), NOW).reason, "REQUEST_INVALID");
  assert.equal(evaluate(request, qualifiedRecord(), null).reason, "TRUSTED_TIME_UNAVAILABLE");
});


test("inherited request and attestation fields are not accepted as trusted own fields", () => {
  const inheritedRequest = Object.create(request);
  assert.equal(evaluate(inheritedRequest, qualifiedRecord(), NOW).reason,
    "REQUEST_INVALID");

  const inheritedRecord = Object.create(qualifiedRecord());
  assert.equal(evaluate(request, inheritedRecord, NOW).reason,
    "BACKEND_ATTESTATION_UNTRUSTED");
});

test("inherited capability and evidence fields cannot satisfy qualification", () => {
  const inheritedCapabilities = Object.create(
    Object.fromEntries(REQUIRED_CAPABILITIES.map((key) => [key, true]))
  );
  const capabilityRecord = qualifiedRecord();
  capabilityRecord.capabilities = inheritedCapabilities;
  assert.equal(evaluate(request, capabilityRecord, NOW).reason,
    "BACKEND_CAPABILITIES_INCOMPLETE");

  const inheritedEvidence = Object.create(
    Object.fromEntries(REQUIRED_EVIDENCE.map((key) => [key, DIGEST]))
  );
  const evidenceRecord = qualifiedRecord();
  evidenceRecord.evidence = inheritedEvidence;
  assert.equal(evaluate(request, evidenceRecord, NOW).reason,
    "BACKEND_EVIDENCE_INCOMPLETE");
});

test("arrays and non-plain request or attestation containers fail closed", () => {
  assert.equal(evaluate([], qualifiedRecord(), NOW).reason,
    "REQUEST_INVALID");
  assert.equal(evaluate(request, [], NOW).reason,
    "BACKEND_ATTESTATION_UNTRUSTED");
});
