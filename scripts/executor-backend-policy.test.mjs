import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluateExecutorBackendAdmission,
  REQUIRED_CAPABILITIES,
  REQUIRED_EVIDENCE
} from "./executor-backend-policy.mjs";

const NOW = 1_800_000_000_000;
const DIGEST = "a".repeat(64);
const request = {
  taskId: "task-001",
  profileId: "jarvis-code-sandbox-v1",
  targetSha: "b".repeat(40),
  backendId: "backend-microvm-01"
};

function qualifiedRecord() {
  return {
    schemaVersion: 1,
    issuer: "pool-backend-attestor-v1",
    signatureVerified: true,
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
  const result = evaluateExecutorBackendAdmission(request, qualifiedRecord(), NOW);
  assert.equal(result.decision, "ADMISSION_ELIGIBLE");
  assert.equal(result.dispatch, false);
  assert.equal(result.executionAuthorized, false);
  assert.equal(result.backendId, request.backendId);
  assert.equal(result.runtimeDigest, DIGEST);
});

test("missing, unsigned, mismatched or unqualified backend records fail closed", () => {
  assert.equal(evaluateExecutorBackendAdmission(request, null, NOW).reason, "BACKEND_ATTESTATION_MISSING");
  const unsigned = qualifiedRecord(); unsigned.signatureVerified = false;
  assert.equal(evaluateExecutorBackendAdmission(request, unsigned, NOW).reason, "BACKEND_ATTESTATION_UNTRUSTED");
  const wrongBackend = qualifiedRecord(); wrongBackend.backendId = "other-backend";
  assert.equal(evaluateExecutorBackendAdmission(request, wrongBackend, NOW).reason, "BACKEND_IDENTITY_MISMATCH");
  const unqualified = qualifiedRecord(); unqualified.qualificationStatus = "PLANNED";
  assert.equal(evaluateExecutorBackendAdmission(request, unqualified, NOW).reason, "BACKEND_NOT_QUALIFIED");
});

test("shared-kernel containers cannot qualify as the CODE execution boundary", () => {
  const record = qualifiedRecord();
  record.isolationClass = "container-shared-kernel";
  assert.equal(evaluateExecutorBackendAdmission(request, record, NOW).reason, "KERNEL_ISOLATION_REQUIRED");
});

test("all kernel, network, process, filesystem, quota, secret and audit capabilities are mandatory", () => {
  for (const capability of REQUIRED_CAPABILITIES) {
    const record = qualifiedRecord();
    record.capabilities[capability] = false;
    assert.equal(evaluateExecutorBackendAdmission(request, record, NOW).reason, "BACKEND_CAPABILITIES_INCOMPLETE", capability);
  }
});

test("stale, expired, future-skewed and overlong attestations fail closed", () => {
  const stale = qualifiedRecord(); stale.observedAt = NOW - 25 * 60 * 60_000;
  assert.equal(evaluateExecutorBackendAdmission(request, stale, NOW).reason, "BACKEND_ATTESTATION_STALE_OR_EXPIRED");
  const expired = qualifiedRecord(); expired.validUntil = NOW;
  assert.equal(evaluateExecutorBackendAdmission(request, expired, NOW).reason, "BACKEND_ATTESTATION_STALE_OR_EXPIRED");
  const future = qualifiedRecord(); future.observedAt = NOW + 61_000;
  assert.equal(evaluateExecutorBackendAdmission(request, future, NOW).reason, "BACKEND_ATTESTATION_STALE_OR_EXPIRED");
  const tooLong = qualifiedRecord(); tooLong.validUntil = tooLong.observedAt + 25 * 60 * 60_000;
  assert.equal(evaluateExecutorBackendAdmission(request, tooLong, NOW).reason, "BACKEND_ATTESTATION_STALE_OR_EXPIRED");
});

test("digest-bound evidence and immutable runtime digest are mandatory", () => {
  const runtime = qualifiedRecord(); runtime.runtimeDigest = "latest";
  assert.equal(evaluateExecutorBackendAdmission(request, runtime, NOW).reason, "RUNTIME_DIGEST_INVALID");
  const missingEvidence = qualifiedRecord(); missingEvidence.evidence.egressDeny = "not-a-digest";
  assert.equal(evaluateExecutorBackendAdmission(request, missingEvidence, NOW).reason, "BACKEND_EVIDENCE_INCOMPLETE");
  const attestation = qualifiedRecord(); attestation.attestationDigest = "";
  assert.equal(evaluateExecutorBackendAdmission(request, attestation, NOW).reason, "BACKEND_ATTESTATION_DIGEST_INVALID");
});

test("malformed task requests and missing trusted time fail closed", () => {
  assert.equal(evaluateExecutorBackendAdmission({ ...request, targetSha: "main" }, qualifiedRecord(), NOW).reason, "REQUEST_INVALID");
  assert.equal(evaluateExecutorBackendAdmission({ ...request, profileId: "arbitrary" }, qualifiedRecord(), NOW).reason, "REQUEST_INVALID");
  assert.equal(evaluateExecutorBackendAdmission(request, qualifiedRecord(), null).reason, "TRUSTED_TIME_UNAVAILABLE");
});


test("inherited request and attestation fields are not accepted as trusted own fields", () => {
  const inheritedRequest = Object.create(request);
  assert.equal(evaluateExecutorBackendAdmission(inheritedRequest, qualifiedRecord(), NOW).reason,
    "REQUEST_INVALID");

  const inheritedRecord = Object.create(qualifiedRecord());
  assert.equal(evaluateExecutorBackendAdmission(request, inheritedRecord, NOW).reason,
    "BACKEND_ATTESTATION_UNTRUSTED");
});

test("inherited capability and evidence fields cannot satisfy qualification", () => {
  const inheritedCapabilities = Object.create(
    Object.fromEntries(REQUIRED_CAPABILITIES.map((key) => [key, true]))
  );
  const capabilityRecord = qualifiedRecord();
  capabilityRecord.capabilities = inheritedCapabilities;
  assert.equal(evaluateExecutorBackendAdmission(request, capabilityRecord, NOW).reason,
    "BACKEND_CAPABILITIES_INCOMPLETE");

  const inheritedEvidence = Object.create(
    Object.fromEntries(REQUIRED_EVIDENCE.map((key) => [key, DIGEST]))
  );
  const evidenceRecord = qualifiedRecord();
  evidenceRecord.evidence = inheritedEvidence;
  assert.equal(evaluateExecutorBackendAdmission(request, evidenceRecord, NOW).reason,
    "BACKEND_EVIDENCE_INCOMPLETE");
});

test("arrays and non-plain request or attestation containers fail closed", () => {
  assert.equal(evaluateExecutorBackendAdmission([], qualifiedRecord(), NOW).reason,
    "REQUEST_INVALID");
  assert.equal(evaluateExecutorBackendAdmission(request, [], NOW).reason,
    "BACKEND_ATTESTATION_UNTRUSTED");
});
