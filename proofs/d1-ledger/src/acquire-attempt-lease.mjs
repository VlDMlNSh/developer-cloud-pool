import { evaluateExecutorBackendAdmission } from "../../../scripts/executor-backend-policy.mjs";

const EXECUTOR_ID = /^[A-Za-z0-9._:-]{1,128}$/;
const SAFE_ID = /^[A-Za-z0-9._:-]{1,128}$/;
const deny = (reason) => ({
  decision: "DENY",
  dispatch: false,
  executionAuthorized: false,
  reason
});

function valid(input) {
  return Boolean(
    input &&
    SAFE_ID.test(input.taskKey || "") &&
    SAFE_ID.test(input.attemptId || "") &&
    EXECUTOR_ID.test(input.executorId || "") &&
    Number.isSafeInteger(input.ttlSeconds) &&
    input.ttlSeconds >= 1 && input.ttlSeconds <= 900
  );
}

function sameLease(row, input, principal, expectedGeneration, leaseNow) {
  return Boolean(
    row &&
    row.task_key === input.taskKey &&
    row.executor_id === input.executorId &&
    row.current_attempt_id === input.attemptId &&
    row.attempt_id === input.attemptId &&
    row.task_state === "leased" &&
    row.lease_owner === principal.subject &&
    row.lease_attempt_id === input.attemptId &&
    row.lease_generation === expectedGeneration &&
    row.lease_expires_at === leaseNow + input.ttlSeconds &&
    row.attempt_status === "running" &&
    row.attempt_lease_generation === expectedGeneration &&
    row.started_at === leaseNow &&
    row.event_id === `lease-acquired:${input.attemptId}:${expectedGeneration}` &&
    row.event_actor_id === principal.subject &&
    row.event_generation === expectedGeneration
  );
}

async function readLease(db, taskKey) {
  return db.prepare(`
    SELECT t.task_key, t.executor_id, t.current_attempt_id, t.state AS task_state,
           t.lease_owner, t.lease_attempt_id, t.lease_generation, t.lease_expires_at,
           a.attempt_id, a.status AS attempt_status,
           a.lease_generation AS attempt_lease_generation, a.started_at,
           e.event_id, e.actor_id AS event_actor_id,
           e.lease_generation AS event_generation
      FROM pool_tasks t
      JOIN pool_attempts a ON a.attempt_id = t.current_attempt_id AND a.task_key = t.task_key
      LEFT JOIN pool_attempt_events e ON e.attempt_id = a.attempt_id
        AND e.event_type = 'lease.acquired'
        AND e.lease_generation = t.lease_generation
     WHERE t.task_key = ?
  `).bind(taskKey).first();
}

/**
 * D1 lease adapter with a mandatory backend-attestation precondition.
 *
 * authenticateExecutor, fetchBackendAttestation and verifyBackendAttestation
 * are authority adapters: production callers MUST bind them in controller-
 * owned code. The authenticator must derive backendId/hostId from its trusted
 * principal mapping; the fetcher must read controller-approved attestation
 * state; the verifier must close over the controller-owned keyring. None may
 * accept trust material from input, task data or executor artifacts.
 *
 * The adapter samples its trusted clock once after fetching the record and
 * uses that instant for attestation policy (milliseconds) and lease time
 * (seconds). It never dispatches or authorizes execution.
 */
export async function acquireAttemptLease(
  db, input, authenticateExecutor, trustedClock, authority
) {
  if (!valid(input)) return deny("INVALID_LEASE_REQUEST");
  if (!db || typeof db.prepare !== "function" || typeof db.withSession !== "function" ||
      typeof authenticateExecutor !== "function" || typeof trustedClock !== "function" ||
      !authority || typeof authority.fetchBackendAttestation !== "function" ||
      typeof authority.verifyBackendAttestation !== "function") {
    return deny("LEASE_AUTHORITY_UNAVAILABLE");
  }

  let principal;
  try {
    principal = await authenticateExecutor(input.authContext, {
      executorId: input.executorId,
      capabilityProfile: "jarvis-code-sandbox-v1",
      taskKey: input.taskKey,
      attemptId: input.attemptId
    });
  } catch {
    return deny("EXECUTOR_AUTHENTICATION_FAILED");
  }

  if (!principal || principal.authenticated !== true ||
      !EXECUTOR_ID.test(principal.executorId || "") ||
      !SAFE_ID.test(principal.subject || "") ||
      !SAFE_ID.test(principal.backendId || "") ||
      !SAFE_ID.test(principal.hostId || "") ||
      principal.executorId !== input.executorId ||
      principal.capabilityProfile !== "jarvis-code-sandbox-v1") {
    return deny("EXECUTOR_PRINCIPAL_BINDING_INVALID");
  }

  let updateAttempted = false;
  let backendAdmission;
  let leaseNow;
  let leaseExpiresAt;
  try {
    const primary = db.withSession("first-primary");
    const current = await primary.prepare(`
      SELECT t.task_key, t.executor_id, t.target_sha, t.profile, t.state, t.current_attempt_id,
             t.lease_generation, t.lease_owner, t.lease_expires_at, t.updated_at,
             a.created_at AS attempt_created_at, a.status AS attempt_status, a.lease_generation AS attempt_generation
        FROM pool_tasks t
        JOIN pool_attempts a ON a.attempt_id = t.current_attempt_id AND a.task_key = t.task_key
       WHERE t.task_key = ?
    `).bind(input.taskKey).first();

    if (!current || current.executor_id !== principal.executorId ||
        current.current_attempt_id !== input.attemptId) return deny("TASK_EXECUTOR_OR_ATTEMPT_MISMATCH");
    if (current.state !== "pending" || current.attempt_status !== "prepared" ||
        current.lease_owner !== null || current.lease_expires_at !== null) {
      return deny("TASK_NOT_LEASE_ACQUIRABLE");
    }
    if (current.profile !== principal.capabilityProfile ||
        !/^[a-f0-9]{40}$/.test(current.target_sha || "")) {
      return deny("TASK_PROFILE_OR_TARGET_BINDING_INVALID");
    }

    let backendAttestation;
    try {
      backendAttestation = await authority.fetchBackendAttestation({
        backendId: principal.backendId,
        hostId: principal.hostId,
        executorId: principal.executorId,
        subject: principal.subject,
        profileId: principal.capabilityProfile,
        taskKey: input.taskKey,
        attemptId: input.attemptId,
        targetSha: current.target_sha
      });
    } catch {
      return deny("BACKEND_ATTESTATION_SOURCE_UNAVAILABLE");
    }
    if (!backendAttestation) return deny("BACKEND_ATTESTATION_MISSING");

    try { leaseNow = trustedClock(); } catch { return deny("TRUSTED_CLOCK_UNAVAILABLE"); }
    if (!Number.isSafeInteger(leaseNow) || leaseNow <= 0) return deny("TRUSTED_CLOCK_INVALID");
    if (!Number.isSafeInteger(current.updated_at) || !Number.isSafeInteger(current.attempt_created_at) ||
        leaseNow < current.updated_at || leaseNow < current.attempt_created_at) return deny("TRUSTED_CLOCK_ROLLBACK");

    const trustedNowMs = leaseNow * 1000;
    if (!Number.isSafeInteger(trustedNowMs)) return deny("TRUSTED_CLOCK_INVALID");
    try {
      backendAdmission = evaluateExecutorBackendAdmission({
        taskId: input.taskKey,
        profileId: principal.capabilityProfile,
        targetSha: current.target_sha,
        backendId: principal.backendId
      }, backendAttestation, trustedNowMs,
      (record) => authority.verifyBackendAttestation(record, trustedNowMs));
    } catch {
      return deny("BACKEND_ADMISSION_EVALUATION_FAILED");
    }
    if (backendAdmission.decision !== "ADMISSION_ELIGIBLE" ||
        backendAttestation.hostId !== principal.hostId ||
        backendAttestation.backendId !== principal.backendId) {
      return deny(backendAdmission.reason || "BACKEND_IDENTITY_MISMATCH");
    }

    const expectedGeneration = current.lease_generation + 1;
    if (!Number.isSafeInteger(expectedGeneration) || expectedGeneration < 1 ||
        current.attempt_generation !== 0) return deny("LEASE_GENERATION_INVALID");
    leaseExpiresAt = leaseNow + input.ttlSeconds;
    if (!Number.isSafeInteger(leaseExpiresAt)) return deny("TRUSTED_CLOCK_INVALID");

    updateAttempted = true;
    await db.prepare(`
      UPDATE pool_tasks
         SET state = 'leased', lease_owner = ?, lease_generation = ?,
             lease_expires_at = ?, lease_attempt_id = current_attempt_id,
             updated_at = ?
       WHERE task_key = ? AND executor_id = ? AND state = 'pending'
         AND current_attempt_id = ? AND target_sha = ? AND profile = ?
         AND lease_generation = ?
         AND EXISTS (
           SELECT 1 FROM pool_attempts a
            WHERE a.attempt_id = pool_tasks.current_attempt_id
              AND a.task_key = pool_tasks.task_key
              AND a.status = 'prepared' AND a.lease_generation = 0
         )
    `).bind(
      principal.subject, expectedGeneration, leaseExpiresAt,
      leaseNow, input.taskKey, principal.executorId, input.attemptId,
      current.target_sha, current.profile, current.lease_generation
    ).run();

    const readDb = db.withSession("first-primary");
    const committed = await readLease(readDb, input.taskKey);
    if (!sameLease(committed, input, principal, expectedGeneration, leaseNow)) {
      return deny("LEASE_COMMIT_READBACK_MISMATCH");
    }
    return {
      decision: "LEASE_ACQUIRED",
      taskKey: input.taskKey,
      attemptId: input.attemptId,
      executorId: principal.executorId,
      leaseOwner: principal.subject,
      backendId: backendAdmission.backendId,
      hostId: backendAdmission.hostId,
      attestationDigest: backendAdmission.attestationDigest,
      leaseGeneration: expectedGeneration,
      leaseExpiresAt,
      dispatch: false,
      executionAuthorized: false
    };
  } catch {
    if (!updateAttempted) return deny("LEASE_PRECONDITION_READ_FAILED");
    try {
      const recovery = db.withSession("first-primary");
      const observed = await readLease(recovery, input.taskKey);
      if (!observed) return deny("LEASE_OUTCOME_UNCONFIRMED");
      const expectedGeneration = observed.lease_generation;
      if (!sameLease(observed, input, principal, expectedGeneration, leaseNow)) {
        return deny("LEASE_OUTCOME_UNCONFIRMED");
      }
      return {
        decision: "LEASE_ALREADY_COMMITTED",
        taskKey: input.taskKey,
        attemptId: input.attemptId,
        executorId: principal.executorId,
        leaseOwner: principal.subject,
        backendId: backendAdmission.backendId,
        hostId: backendAdmission.hostId,
        attestationDigest: backendAdmission.attestationDigest,
        leaseGeneration: expectedGeneration,
        leaseExpiresAt,
        dispatch: false,
        executionAuthorized: false,
        reason: "AMBIGUOUS_WRITE_RESOLVED_BY_PRIMARY_READBACK"
      };
    } catch {
      return deny("LEASE_OUTCOME_UNCONFIRMED");
    }
  }
}
