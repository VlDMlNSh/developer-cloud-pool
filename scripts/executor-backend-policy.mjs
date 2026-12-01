const ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const SHA256 = /^[a-f0-9]{64}$/;
const GIT_SHA = /^[a-f0-9]{40}$/;
const MAX_ATTESTATION_AGE_MS = 24 * 60 * 60 * 1000;
const CLOCK_SKEW_MS = 60 * 1000;

const REQUIRED_CAPABILITIES = Object.freeze([
  "kernelIsolation",
  "ephemeralWorkspace",
  "processTreeContainment",
  "networkEgressDeny",
  "filesystemIsolation",
  "nonRootExecution",
  "resourceLimits",
  "secretIsolation",
  "auditProvenance"
]);

const REQUIRED_EVIDENCE = Object.freeze([
  "runtimeProbe",
  "egressDeny",
  "processContainment",
  "independentReview",
  "auditTrail"
]);

const REQUIRED_REQUEST_FIELDS = Object.freeze([
  "taskId",
  "profileId",
  "targetSha",
  "backendId"
]);

const REQUIRED_RECORD_FIELDS = Object.freeze([
  "schemaVersion",
  "issuer",
  "keyId",
  "signature",
  "backendId",
  "hostId",
  "profileId",
  "qualificationStatus",
  "isolationClass",
  "runtimeDigest",
  "observedAt",
  "validUntil",
  "capabilities",
  "evidence",
  "attestationDigest"
]);

const deny = (reason) => ({
  decision: "DENY",
  dispatch: false,
  executionAuthorized: false,
  reason
});

function isPlainRecord(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

function hasOwn(value, key) {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function hasOwnFields(value, fields) {
  return fields.every((field) => hasOwn(value, field));
}

/**
 * Evaluate a controller-fetched, signature-verified backend qualification
 * record. This pure function is not an authenticator and MUST NOT be called
 * with agent-supplied records or task-provided capabilities. The caller must
 * establish signature/provenance before passing the record here.
 */
export function evaluateExecutorBackendAdmission(request, record, trustedNow, verifyAttestation) {
  if (!isPlainRecord(request) ||
      !hasOwnFields(request, REQUIRED_REQUEST_FIELDS) ||
      !ID.test(request.taskId || "") ||
      request.profileId !== "jarvis-code-sandbox-v1" ||
      !GIT_SHA.test(request.targetSha || "") ||
      !ID.test(request.backendId || "")) {
    return deny("REQUEST_INVALID");
  }

  if (!Number.isSafeInteger(trustedNow) || trustedNow <= 0) {
    return deny("TRUSTED_TIME_UNAVAILABLE");
  }

  if (record === null || record === undefined) {
    return deny("BACKEND_ATTESTATION_MISSING");
  }
  if (!isPlainRecord(record) ||
      !hasOwnFields(record, REQUIRED_RECORD_FIELDS)) {
    return deny("BACKEND_ATTESTATION_UNTRUSTED");
  }

  if (record.schemaVersion !== 1 ||
      record.issuer !== "pool-backend-attestor-v1" ||
      !ID.test(record.keyId || "") ||
      typeof record.signature !== "string" ||
      !/^[A-Za-z0-9_-]{80,128}$/.test(record.signature)) {
    return deny("BACKEND_ATTESTATION_UNTRUSTED");
  }

  if (typeof verifyAttestation !== "function") {
    return deny("BACKEND_SIGNATURE_VERIFIER_UNAVAILABLE");
  }
  let signatureValid = false;
  try {
    signatureValid = verifyAttestation(record, trustedNow) === true;
  } catch {
    return deny("BACKEND_SIGNATURE_VERIFICATION_FAILED");
  }
  if (!signatureValid) return deny("BACKEND_SIGNATURE_VERIFICATION_FAILED");

  if (record.backendId !== request.backendId ||
      record.profileId !== request.profileId ||
      !ID.test(record.backendId || "") ||
      !ID.test(record.hostId || "")) {
    return deny("BACKEND_IDENTITY_MISMATCH");
  }

  if (record.qualificationStatus !== "QUALIFIED") {
    return deny("BACKEND_NOT_QUALIFIED");
  }

  if (!["microvm", "dedicated-host"].includes(record.isolationClass)) {
    return deny("KERNEL_ISOLATION_REQUIRED");
  }

  if (!SHA256.test(record.runtimeDigest || "")) {
    return deny("RUNTIME_DIGEST_INVALID");
  }

  if (!Number.isSafeInteger(record.observedAt) ||
      !Number.isSafeInteger(record.validUntil) ||
      record.observedAt > trustedNow + CLOCK_SKEW_MS ||
      record.validUntil <= trustedNow ||
      record.validUntil <= record.observedAt ||
      record.validUntil - record.observedAt > MAX_ATTESTATION_AGE_MS ||
      trustedNow - record.observedAt > MAX_ATTESTATION_AGE_MS) {
    return deny("BACKEND_ATTESTATION_STALE_OR_EXPIRED");
  }

  if (!isPlainRecord(record.capabilities) ||
      REQUIRED_CAPABILITIES.some((key) =>
        !hasOwn(record.capabilities, key) || record.capabilities[key] !== true
      )) {
    return deny("BACKEND_CAPABILITIES_INCOMPLETE");
  }

  if (!isPlainRecord(record.evidence) ||
      REQUIRED_EVIDENCE.some((key) =>
        !hasOwn(record.evidence, key) || !SHA256.test(record.evidence[key] || "")
      )) {
    return deny("BACKEND_EVIDENCE_INCOMPLETE");
  }

  if (!SHA256.test(record.attestationDigest || "")) {
    return deny("BACKEND_ATTESTATION_DIGEST_INVALID");
  }

  return {
    decision: "ADMISSION_ELIGIBLE",
    dispatch: false,
    executionAuthorized: false,
    taskId: request.taskId,
    targetSha: request.targetSha,
    backendId: record.backendId,
    hostId: record.hostId,
    profileId: record.profileId,
    runtimeDigest: record.runtimeDigest,
    isolationClass: record.isolationClass,
    attestationDigest: record.attestationDigest,
    validUntil: record.validUntil,
    requiredCapabilities: REQUIRED_CAPABILITIES.slice()
  };
}

export { REQUIRED_CAPABILITIES, REQUIRED_EVIDENCE };
