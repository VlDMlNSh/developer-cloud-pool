const SAFE_ID = /^[A-Za-z0-9._:-]{1,160}$/;
const SHA256 = /^[a-f0-9]{64}$/;
const SAFE_ARTIFACT_REF = /^[A-Za-z0-9._:/-]{1,512}$/;
const CAPABILITY_PROFILE = "jarvis-code-sandbox-v1";

function deny(reason) {
  return { decision: "DENY", dispatch: false, executionAuthorized: false, reason };
}

function valid(input) {
  return Boolean(
    input &&
    SHA256.test(input.taskKey || "") &&
    SAFE_ID.test(input.attemptId || "") &&
    SAFE_ID.test(input.checkpointId || "") &&
    SAFE_ID.test(input.executorId || "") &&
    Number.isSafeInteger(input.leaseGeneration) && input.leaseGeneration > 0 &&
    Number.isSafeInteger(input.sequence) && input.sequence > 0 &&
    SHA256.test(input.inputDigest || "") &&
    SAFE_ARTIFACT_REF.test(input.artifactRef || "") &&
    !input.artifactRef.includes("..") &&
    SHA256.test(input.artifactDigest || "")
  );
}

function sameMetadata(row, input) {
  return Boolean(
    row &&
    row.checkpoint_id === input.checkpointId &&
    row.task_key === input.taskKey &&
    row.attempt_id === input.attemptId &&
    row.lease_generation === input.leaseGeneration &&
    row.sequence === input.sequence &&
    row.input_digest === input.inputDigest &&
    row.artifact_ref === input.artifactRef &&
    row.artifact_digest === input.artifactDigest &&
    Number.isSafeInteger(row.created_at) && row.created_at > 0
  );
}

function currentLeaseMatches(row, input, principal, now) {
  return Boolean(
    row &&
    row.task_key === input.taskKey &&
    row.executor_id === principal.executorId &&
    row.profile === principal.capabilityProfile &&
    row.current_attempt_id === input.attemptId &&
    row.lease_attempt_id === input.attemptId &&
    row.state === "leased" &&
    row.lease_owner === principal.subject &&
    row.lease_generation === input.leaseGeneration &&
    row.attempt_id === input.attemptId &&
    row.attempt_status === "running" &&
    row.attempt_generation === input.leaseGeneration &&
    row.input_digest === input.inputDigest &&
    Number.isSafeInteger(row.started_at) && row.started_at <= now &&
    Number.isSafeInteger(row.lease_expires_at) && row.lease_expires_at > now
  );
}

async function readCurrentLease(db, taskKey) {
  return db.prepare(`
    SELECT t.task_key, t.executor_id, t.profile, t.current_attempt_id,
           t.lease_attempt_id, t.state, t.lease_owner, t.lease_generation,
           t.lease_expires_at,
           a.attempt_id, a.status AS attempt_status,
           a.lease_generation AS attempt_generation, a.input_digest, a.started_at
      FROM pool_tasks t
      JOIN pool_attempts a ON a.attempt_id = t.current_attempt_id AND a.task_key = t.task_key
     WHERE t.task_key = ?
  `).bind(taskKey).first();
}

async function readById(db, checkpointId) {
  return db.prepare(`
    SELECT checkpoint_id, task_key, attempt_id, lease_generation, sequence,
           input_digest, artifact_ref, artifact_digest, created_at
      FROM pool_attempt_checkpoints
     WHERE checkpoint_id = ?
  `).bind(checkpointId).first();
}

async function readBySequence(db, attemptId, leaseGeneration, sequence) {
  return db.prepare(`
    SELECT checkpoint_id, task_key, attempt_id, lease_generation, sequence,
           input_digest, artifact_ref, artifact_digest, created_at
      FROM pool_attempt_checkpoints
     WHERE attempt_id = ? AND lease_generation = ? AND sequence = ?
  `).bind(attemptId, leaseGeneration, sequence).first();
}

function resolveExisting(byId, bySequence, input) {
  if (!byId && !bySequence) return null;
  if (sameMetadata(byId, input) && bySequence?.checkpoint_id === input.checkpointId) {
    return {
      decision: "CHECKPOINT_ALREADY_RECORDED",
      checkpointId: input.checkpointId,
      sequence: input.sequence,
      createdAt: byId.created_at,
      dispatch: false,
      executionAuthorized: false
    };
  }
  return deny(byId ? "CHECKPOINT_ID_CONFLICT" : "CHECKPOINT_SEQUENCE_CONFLICT");
}

/**
 * Records checkpoint metadata only for the authenticated executor that owns
 * the current lease, and only after an injected trusted artifact verifier
 * confirms the exact opaque reference and SHA-256 digest.
 *
 * authenticateExecutor must verify the runtime's executor credential and return
 * a principal bound to executorId + CAPABILITY_PROFILE. verifyArtifact must read
 * the object from the approved artifact store, verify its bytes against
 * artifactDigest, and be bound to the approved tenant/store. trustedClock is
 * an authority dependency, not caller input.
 *
 * This adapter does not upload, restore, execute, dispatch, renew a lease, or
 * authorize a replacement attempt.
 */
export async function recordAttemptCheckpoint(
  db, input, authenticateExecutor, verifyArtifact, trustedClock
) {
  if (!valid(input)) return deny("INVALID_CHECKPOINT_REQUEST");
  if (!db || typeof db.prepare !== "function" || typeof db.withSession !== "function" ||
      typeof authenticateExecutor !== "function" ||
      typeof verifyArtifact !== "function" || typeof trustedClock !== "function") {
    return deny("CHECKPOINT_AUTHORITY_UNAVAILABLE");
  }

  let initialNow;
  try {
    initialNow = trustedClock();
  } catch {
    return deny("TRUSTED_CLOCK_UNAVAILABLE");
  }
  if (!Number.isSafeInteger(initialNow) || initialNow <= 0) {
    return deny("TRUSTED_CLOCK_INVALID");
  }

  let principal;
  try {
    principal = await authenticateExecutor(input.authContext, {
      executorId: input.executorId,
      capabilityProfile: CAPABILITY_PROFILE,
      taskKey: input.taskKey,
      attemptId: input.attemptId,
      leaseGeneration: input.leaseGeneration
    });
  } catch {
    return deny("CHECKPOINT_EXECUTOR_AUTHENTICATION_FAILED");
  }
  if (!principal || principal.authenticated !== true ||
      principal.executorId !== input.executorId ||
      principal.capabilityProfile !== CAPABILITY_PROFILE ||
      !SAFE_ID.test(principal.subject || "")) {
    return deny("CHECKPOINT_EXECUTOR_PRINCIPAL_INVALID");
  }

  try {
    const primary = db.withSession("first-primary");
    const current = await readCurrentLease(primary, input.taskKey);
    if (!currentLeaseMatches(current, input, principal, initialNow)) {
      return deny("CHECKPOINT_LEASE_NOT_CURRENT");
    }

    let artifact;
    try {
      artifact = await verifyArtifact({
        artifactRef: input.artifactRef,
        artifactDigest: input.artifactDigest,
        taskKey: input.taskKey,
        attemptId: input.attemptId,
        leaseGeneration: input.leaseGeneration,
        inputDigest: input.inputDigest,
        executorId: principal.executorId,
        executorSubject: principal.subject
      });
    } catch {
      return deny("CHECKPOINT_ARTIFACT_VERIFICATION_FAILED");
    }
    if (!artifact || artifact.verified !== true ||
        artifact.artifactRef !== input.artifactRef ||
        artifact.sha256 !== input.artifactDigest) {
      return deny("CHECKPOINT_ARTIFACT_VERIFICATION_FAILED");
    }

    let createdAt;
    try {
      createdAt = trustedClock();
    } catch {
      return deny("TRUSTED_CLOCK_UNAVAILABLE");
    }
    if (!Number.isSafeInteger(createdAt) || createdAt <= 0 || createdAt < initialNow) {
      return deny("TRUSTED_CLOCK_INVALID");
    }

    // Re-read the lease on primary after asynchronous verification. A lease
    // change/expiry during object verification must prevent a new checkpoint.
    const commitSession = db.withSession("first-primary");
    const beforeWrite = await readCurrentLease(commitSession, input.taskKey);
    if (!currentLeaseMatches(beforeWrite, input, principal, createdAt)) {
      return deny("CHECKPOINT_LEASE_NOT_CURRENT");
    }

    const byId = await readById(commitSession, input.checkpointId);
    const bySequence = await readBySequence(
      commitSession, input.attemptId, input.leaseGeneration, input.sequence
    );
    const existing = resolveExisting(byId, bySequence, input);
    if (existing) return existing;

    // Final trusted-time check immediately before the first durable write.
    let writeNow;
    try {
      writeNow = trustedClock();
    } catch {
      return deny("TRUSTED_CLOCK_UNAVAILABLE");
    }
    if (!Number.isSafeInteger(writeNow) || writeNow <= 0 || writeNow < createdAt ||
        !currentLeaseMatches(beforeWrite, input, principal, writeNow)) {
      return deny("CHECKPOINT_LEASE_NOT_CURRENT");
    }
    createdAt = writeNow;

    // Migration 0020 independently rechecks live D1 wall-clock lease,
    // task/attempt identity, generation, input digest and contiguous sequence.
    await db.prepare(`
      INSERT OR IGNORE INTO pool_attempt_checkpoints (
        checkpoint_id, task_key, attempt_id, lease_generation, sequence,
        input_digest, artifact_ref, artifact_digest, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      input.checkpointId, input.taskKey, input.attemptId, input.leaseGeneration,
      input.sequence, input.inputDigest, input.artifactRef, input.artifactDigest, createdAt
    ).run();

    const readbackSession = db.withSession("first-primary");
    const committed = await readById(readbackSession, input.checkpointId);
    const sequenceRow = await readBySequence(
      readbackSession, input.attemptId, input.leaseGeneration, input.sequence
    );
    if (sameMetadata(committed, input) && sequenceRow?.checkpoint_id === input.checkpointId) {
      return {
        decision: committed.created_at === createdAt ? "CHECKPOINT_RECORDED" : "CHECKPOINT_ALREADY_RECORDED",
        checkpointId: input.checkpointId,
        sequence: input.sequence,
        createdAt: committed.created_at,
        dispatch: false,
        executionAuthorized: false
      };
    }
    if (sequenceRow) return deny("CHECKPOINT_SEQUENCE_CONFLICT");
    if (committed) return deny("CHECKPOINT_ID_CONFLICT");
    return deny("CHECKPOINT_COMMIT_READBACK_MISMATCH");
  } catch {
    // Resolve ambiguous D1 outcomes only from primary readback.
    try {
      const primary = db.withSession("first-primary");
      const committed = await readById(primary, input.checkpointId);
      const sequenceRow = await readBySequence(
        primary, input.attemptId, input.leaseGeneration, input.sequence
      );
      const existing = resolveExisting(committed, sequenceRow, input);
      if (existing?.decision === "CHECKPOINT_ALREADY_RECORDED") {
        return { ...existing, reason: "AMBIGUOUS_WRITE_RESOLVED_BY_PRIMARY_READBACK" };
      }
      if (existing) return existing;
    } catch {
      return deny("CHECKPOINT_OUTCOME_UNCONFIRMED");
    }
    return deny("CHECKPOINT_WRITE_REJECTED");
  }
}
