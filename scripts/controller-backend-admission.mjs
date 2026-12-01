import { createTrustedBackendAttestationVerifier } from "./backend-attestation-verifier.mjs";
import { evaluateExecutorBackendAdmission } from "./executor-backend-policy.mjs";

const deny = (reason, taskId = null) => Object.freeze({
  decision: "DENY",
  dispatch: false,
  executionAuthorized: false,
  taskId,
  reason
});

/**
 * Read-only composition boundary for the trusted controller.
 *
 * Adapters must be constructed by controller-owned code. Do not pass task,
 * agent, runner, artifact, or user-controlled callbacks. This function never
 * dispatches, persists, or authorizes execution.
 */
export async function evaluateControllerBackendAdmission({
  request,
  fetchBackendAttestation,
  readTrustedTime
} = {}) {
  const taskId = request && typeof request.taskId === "string" ? request.taskId : null;

  const requestCheck = evaluateExecutorBackendAdmission(request, null, 1, () => false);
  if (requestCheck.reason === "REQUEST_INVALID") return deny("REQUEST_INVALID", taskId);

  if (typeof fetchBackendAttestation !== "function" ||
      typeof readTrustedTime !== "function") {
    return deny("CONTROLLER_TRUSTED_SOURCE_UNAVAILABLE", taskId);
  }

  let record;
  try {
    // Lookup key is derived from the controller request; no record is accepted
    // from task payload fields or caller-supplied attestation objects.
    record = await fetchBackendAttestation(request?.backendId);
  } catch {
    return deny("CONTROLLER_ATTESTATION_SOURCE_UNAVAILABLE", taskId);
  }
  if (record === null || record === undefined) {
    return deny("BACKEND_ATTESTATION_MISSING", taskId);
  }

  // Sample trusted time only after the external read completes. Otherwise a
  // slow attestation source can make key lifecycle and freshness checks use a
  // timestamp from before the record was actually evaluated.
  let trustedNow;
  try {
    trustedNow = await readTrustedTime();
  } catch {
    return deny("CONTROLLER_TRUSTED_TIME_UNAVAILABLE", taskId);
  }
  if (!Number.isSafeInteger(trustedNow) || trustedNow <= 0) {
    return deny("CONTROLLER_TRUSTED_TIME_UNAVAILABLE", taskId);
  }

  const verifyAttestation = createTrustedBackendAttestationVerifier();
  const admission = evaluateExecutorBackendAdmission(
    request,
    record,
    trustedNow,
    verifyAttestation
  );

  return Object.freeze({
    decision: admission.decision,
    dispatch: false,
    executionAuthorized: false,
    taskId: admission.taskId ?? taskId,
    reason: admission.reason ?? null,
    backendId: admission.backendId ?? null,
    hostId: admission.hostId ?? null,
    profileId: admission.profileId ?? null,
    runtimeDigest: admission.runtimeDigest ?? null,
    isolationClass: admission.isolationClass ?? null,
    attestationDigest: admission.attestationDigest ?? null,
    validUntil: admission.validUntil ?? null,
    evaluatedAt: trustedNow,
    auditType: "BACKEND_ADMISSION_EVALUATION",
    auditMode: "READ_ONLY_DENY_ONLY"
  });
}
