const SAFE_ID = /^[A-Za-z0-9._:-]{1,160}$/;
const SHA256 = /^[a-f0-9]{64}$/;
const SAFE_ARTIFACT_REF = /^[A-Za-z0-9._:/-]{1,512}$/;

function deny(reason) {
  return { decision: "DENY", dispatch: false, executionAuthorized: false, reason };
}

function valid(input) {
  return Boolean(
    input &&
    SHA256.test(input.taskKey || "") &&
    SAFE_ID.test(input.attemptId || "") &&
    SAFE_ID.test(input.checkpointId || "") &&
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

/**
 * Records checkpoint metadata only after an injected trusted artifact verifier
 * confirms the opaque object reference and SHA-256 digest.
 *
 * The verifier must read the object from the approved artifact store, verify
 * its bytes against artifactDigest, and be bound to the approved tenant/store.
 * The trusted clock and verifier are authority dependencies; caller data alone
 * is never treated as proof. This adapter does not upload, restore, execute,
 * dispatch, renew a lease, or authorize a replacement attempt.
 */
export async function recordAttemptCheckpoint(db, input, verifyArtifact, trustedClock) {
  if (!valid(input)) return deny("INVALID_CHECKPOINT_REQUEST");
  if (!db || typeof db.prepare !== "function" || typeof db.withSession !== "function" ||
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

  let artifact;
  try {
    artifact = await verifyArtifact({
      artifactRef: input.artifactRef,
      artifactDigest: input.artifactDigest,
      taskKey: input.taskKey,
      attemptId: input.attemptId,
      leaseGeneration: input.leaseGeneration,
      inputDigest: input.inputDigest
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

  try {
    const primary = db.withSession("first-primary");
    const byId = await readById(primary, input.checkpointId);
    if (byId) {
      return sameMetadata(byId, input)
        ? {
            decision: "CHECKPOINT_ALREADY_RECORDED",
            checkpointId: input.checkpointId,
            sequence: input.sequence,
            createdAt: byId.created_at,
            dispatch: false,
            executionAuthorized: false
          }
        : deny("CHECKPOINT_ID_CONFLICT");
    }

    const bySequence = await readBySequence(
      primary, input.attemptId, input.leaseGeneration, input.sequence
    );
    if (bySequence) {
      return sameMetadata(bySequence, input)
        ? {
            decision: "CHECKPOINT_ALREADY_RECORDED",
            checkpointId: input.checkpointId,
            sequence: input.sequence,
            createdAt: bySequence.created_at,
            dispatch: false,
            executionAuthorized: false
          }
        : deny("CHECKPOINT_SEQUENCE_CONFLICT");
    }

    const current = await primary.prepare(`
      SELECT t.task_key, t.current_attempt_id, t.lease_attempt_id, t.state,
             t.lease_owner, t.lease_generation, t.lease_expires_at,
             a.attempt_id, a.status AS attempt_status, a.lease_generation AS attempt_generation,
             a.input_digest, a.started_at
        FROM pool_tasks t
        JOIN pool_attempts a ON a.attempt_id = t.current_attempt_id AND a.task_key = t.task_key
       WHERE t.task_key = ?
    `).bind(input.taskKey).first();

    if (!current || current.current_attempt_id !== input.attemptId ||
        current.lease_attempt_id !== input.attemptId ||
        current.state !== "leased" || !current.lease_owner ||
        current.lease_generation !== input.leaseGeneration ||
        current.attempt_id !== input.attemptId ||
        current.attempt_status !== "running" ||
        current.attempt_generation !== input.leaseGeneration ||
        current.input_digest !== input.inputDigest ||
        !Number.isSafeInteger(current.started_at) || current.started_at > createdAt ||
        !Number.isSafeInteger(current.lease_expires_at) ||
        current.lease_expires_at <= createdAt) {
      return deny("CHECKPOINT_LEASE_NOT_CURRENT");
    }

    // Re-check the trusted clock immediately before the first durable write.
    // The SQL trigger independently checks D1 wall-clock lease expiry as well.
    let writeNow;
    try {
      writeNow = trustedClock();
    } catch {
      return deny("TRUSTED_CLOCK_UNAVAILABLE");
    }
    if (!Number.isSafeInteger(writeNow) || writeNow <= 0 || writeNow < createdAt ||
        writeNow < current.started_at || writeNow >= current.lease_expires_at) {
      return deny("CHECKPOINT_LEASE_NOT_CURRENT");
    }
    createdAt = writeNow;

    // The SQL trigger independently rechecks the live lease using D1's clock,
    // task/attempt identity, generation, input digest, and next sequence.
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
    // Resolve ambiguous D1 outcomes only from primary readback. Never infer
    // success from the write promise or from a replica/previous observation.
    try {
      const primary = db.withSession("first-primary");
      const committed = await readById(primary, input.checkpointId);
      const sequenceRow = await readBySequence(
        primary, input.attemptId, input.leaseGeneration, input.sequence
      );
      if (sameMetadata(committed, input) && sequenceRow?.checkpoint_id === input.checkpointId) {
        return {
          decision: "CHECKPOINT_ALREADY_RECORDED",
          checkpointId: input.checkpointId,
          sequence: input.sequence,
          createdAt: committed.created_at,
          dispatch: false,
          executionAuthorized: false,
          reason: "AMBIGUOUS_WRITE_RESOLVED_BY_PRIMARY_READBACK"
        };
      }
      if (sequenceRow) return deny("CHECKPOINT_SEQUENCE_CONFLICT");
      if (committed) return deny("CHECKPOINT_ID_CONFLICT");
    } catch {
      return deny("CHECKPOINT_OUTCOME_UNCONFIRMED");
    }
    return deny("CHECKPOINT_WRITE_REJECTED");
  }
}
