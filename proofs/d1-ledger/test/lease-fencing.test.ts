import { beforeEach, describe, expect, it } from "vitest";
import { env } from "cloudflare:workers";
import { acquireAttemptLease } from "../src/acquire-attempt-lease.mjs";

const NOW = 1_800_000_000;
const TASK_KEY = "a".repeat(64);
const ATTEMPT_ID = "lease-attempt-001";

async function seedAttempt() {
  await env.POOL_DB.prepare(`
    INSERT INTO pool_tasks (
      task_key, repository_id, issue_number, target_sha, profile, executor_id,
      state, created_at, updated_at
    ) VALUES (?, '20002', 42, ?, 'jarvis-code-sandbox-v1', 'executor-alpha',
      'pending', ?, ?)
  `).bind(TASK_KEY, "b".repeat(40), NOW, NOW).run();

  await env.POOL_DB.prepare(`
    INSERT INTO pool_attempts (
      attempt_id, task_key, attempt_number, status, input_digest,
      execution_idempotency_key, created_at
    ) VALUES (?, ?, 1, 'prepared', ?, 'lease-idem-001', ?)
  `).bind(ATTEMPT_ID, TASK_KEY, "c".repeat(64), NOW).run();
}

async function acquireLease(expiresAt = NOW + 60) {
  return env.POOL_DB.prepare(`
    UPDATE pool_tasks
       SET state = 'leased', lease_owner = 'worker-alpha',
           lease_generation = lease_generation + 1,
           lease_expires_at = ?, lease_attempt_id = current_attempt_id,
           updated_at = ?
     WHERE task_key = ? AND state = 'pending'
  `).bind(expiresAt, NOW, TASK_KEY).run();
}

beforeEach(async () => {
  // Temporarily remove only the append-only UPDATE/DELETE guards for fixture
  // teardown. Restore them before each test; INSERT provenance guard stays on.
  await env.POOL_DB.prepare("DROP TRIGGER IF EXISTS pool_task_claims_legacy_insert_block").run();
  await env.POOL_DB.prepare("DROP TRIGGER IF EXISTS pool_task_claims_legacy_update_block").run();
  await env.POOL_DB.prepare("DROP TRIGGER IF EXISTS pool_task_claims_legacy_delete_block").run();
  await env.POOL_DB.prepare("DROP TRIGGER IF EXISTS pool_task_outbox_legacy_insert_block").run();
  await env.POOL_DB.prepare("DROP TRIGGER IF EXISTS pool_task_outbox_legacy_update_block").run();
  await env.POOL_DB.prepare("DROP TRIGGER IF EXISTS pool_task_outbox_legacy_delete_block").run();
  await env.POOL_DB.prepare("DROP TRIGGER IF EXISTS pool_attempt_checkpoints_no_update").run();
  await env.POOL_DB.prepare("DROP TRIGGER IF EXISTS pool_attempt_checkpoints_no_delete").run();
  await env.POOL_DB.prepare("DELETE FROM pool_attempt_checkpoints").run();
  await env.POOL_DB.prepare("DROP TRIGGER IF EXISTS pool_attempt_events_no_update").run();
  await env.POOL_DB.prepare("DROP TRIGGER IF EXISTS pool_attempt_events_no_delete").run();
  await env.POOL_DB.prepare("DELETE FROM pool_attempt_projection_comment_events").run();
  await env.POOL_DB.prepare("DELETE FROM pool_attempt_projection_events").run();
  await env.POOL_DB.prepare("DELETE FROM pool_attempt_projection_outbox").run();
  await env.POOL_DB.prepare("DELETE FROM pool_admission_commit_receipts").run();
  await env.POOL_DB.prepare("DELETE FROM pool_admissions").run();
  await env.POOL_DB.prepare("DELETE FROM pool_attempt_reconciliations").run();
  await env.POOL_DB.prepare("DELETE FROM pool_attempt_events").run();
  await env.POOL_DB.prepare("DELETE FROM pool_attempts").run();
  await env.POOL_DB.prepare("DELETE FROM pool_task_delivery_outbox").run();
  await env.POOL_DB.prepare("DELETE FROM pool_task_approvals").run();
  await env.POOL_DB.prepare("DELETE FROM pool_tasks").run();
  await env.POOL_DB.prepare("DELETE FROM pool_task_outbox").run();
  await env.POOL_DB.prepare("DELETE FROM pool_task_claims").run();
  await env.POOL_DB.prepare("DELETE FROM pool_approval_ledger").run();
  await env.POOL_DB.prepare("DELETE FROM pool_route_qualifications").run();
  await env.POOL_DB.prepare("CREATE TRIGGER pool_task_claims_legacy_insert_block BEFORE INSERT ON pool_task_claims BEGIN SELECT RAISE(ABORT, 'LEGACY_CLAIM_PATH_DISABLED'); END").run();
  await env.POOL_DB.prepare("CREATE TRIGGER pool_task_claims_legacy_update_block BEFORE UPDATE ON pool_task_claims BEGIN SELECT RAISE(ABORT, 'LEGACY_CLAIM_PATH_DISABLED'); END").run();
  await env.POOL_DB.prepare("CREATE TRIGGER pool_task_claims_legacy_delete_block BEFORE DELETE ON pool_task_claims BEGIN SELECT RAISE(ABORT, 'LEGACY_CLAIM_PATH_DISABLED'); END").run();
  await env.POOL_DB.prepare("CREATE TRIGGER pool_task_outbox_legacy_insert_block BEFORE INSERT ON pool_task_outbox BEGIN SELECT RAISE(ABORT, 'LEGACY_CLAIM_PATH_DISABLED'); END").run();
  await env.POOL_DB.prepare("CREATE TRIGGER pool_task_outbox_legacy_update_block BEFORE UPDATE ON pool_task_outbox BEGIN SELECT RAISE(ABORT, 'LEGACY_CLAIM_PATH_DISABLED'); END").run();
  await env.POOL_DB.prepare("CREATE TRIGGER pool_task_outbox_legacy_delete_block BEFORE DELETE ON pool_task_outbox BEGIN SELECT RAISE(ABORT, 'LEGACY_CLAIM_PATH_DISABLED'); END").run();
  await env.POOL_DB.prepare(`
    CREATE TRIGGER pool_attempt_checkpoints_no_update
    BEFORE UPDATE ON pool_attempt_checkpoints
    BEGIN SELECT RAISE(ABORT, 'ATTEMPT_CHECKPOINTS_APPEND_ONLY'); END
  `).run();
  await env.POOL_DB.prepare(`
    CREATE TRIGGER pool_attempt_checkpoints_no_delete
    BEFORE DELETE ON pool_attempt_checkpoints
    BEGIN SELECT RAISE(ABORT, 'ATTEMPT_CHECKPOINTS_APPEND_ONLY'); END
  `).run();
  await env.POOL_DB.prepare(`
    CREATE TRIGGER pool_attempt_events_no_update
    BEFORE UPDATE ON pool_attempt_events
    BEGIN SELECT RAISE(ABORT, 'ATTEMPT_EVENTS_APPEND_ONLY'); END
  `).run();
  await env.POOL_DB.prepare(`
    CREATE TRIGGER pool_attempt_events_no_delete
    BEFORE DELETE ON pool_attempt_events
    BEGIN SELECT RAISE(ABORT, 'ATTEMPT_EVENTS_APPEND_ONLY'); END
  `).run();
});

describe("D1 lease and fencing SQL guards", () => {
  it("rejects a direct prepared -> running transition without a lease", async () => {
    await seedAttempt();
    await expect(env.POOL_DB.prepare(`
      UPDATE pool_attempts
         SET status = 'running', started_at = ?, lease_generation = 1
       WHERE attempt_id = ?
    `).bind(NOW, ATTEMPT_ID).run()).rejects.toThrow(/ATTEMPT_/);
    const row = await env.POOL_DB.prepare(
      "SELECT status, lease_generation, started_at FROM pool_attempts WHERE attempt_id = ?"
    ).bind(ATTEMPT_ID).first();
    expect(row).toMatchObject({ status: "prepared", lease_generation: 0, started_at: null });
  });

  it("allows one matching lease acquisition and records its fenced event", async () => {
    await seedAttempt();
    await acquireLease();
    const task = await env.POOL_DB.prepare(
      "SELECT state, lease_owner, lease_generation, lease_attempt_id FROM pool_tasks WHERE task_key = ?"
    ).bind(TASK_KEY).first();
    const attempt = await env.POOL_DB.prepare(
      "SELECT status, lease_generation, started_at FROM pool_attempts WHERE attempt_id = ?"
    ).bind(ATTEMPT_ID).first();
    const event = await env.POOL_DB.prepare(
      "SELECT event_id, actor_id, lease_generation FROM pool_attempt_events WHERE attempt_id = ? AND event_type = 'lease.acquired'"
    ).bind(ATTEMPT_ID).first();
    expect(task).toMatchObject({
      state: "leased", lease_owner: "worker-alpha", lease_generation: 1, lease_attempt_id: ATTEMPT_ID
    });
    expect(attempt).toMatchObject({ status: "running", lease_generation: 1, started_at: NOW });
    expect(event).toMatchObject({
      event_id: "lease-acquired:lease-attempt-001:1", actor_id: "worker-alpha", lease_generation: 1
    });
  });

  it("rejects owner substitution, generation jumps and takeover of a running attempt", async () => {
    await seedAttempt();
    await acquireLease();
    await expect(env.POOL_DB.prepare(`
      UPDATE pool_tasks SET lease_owner = 'worker-beta', lease_generation = 2,
        lease_expires_at = ?, updated_at = ? WHERE task_key = ?
    `).bind(NOW + 120, NOW + 1, TASK_KEY).run()).rejects.toThrow(/TASK_LEASE_FENCE_TRANSITION_INVALID/);
    await expect(env.POOL_DB.prepare(`
      UPDATE pool_tasks SET lease_generation = 3 WHERE task_key = ?
    `).bind(TASK_KEY).run()).rejects.toThrow();
    const row = await env.POOL_DB.prepare(
      "SELECT lease_owner, lease_generation FROM pool_tasks WHERE task_key = ?"
    ).bind(TASK_KEY).first();
    expect(row).toMatchObject({ lease_owner: "worker-alpha", lease_generation: 1 });
  });

  it("permits same-owner renewal only while the old lease is live and the generation is unchanged", async () => {
    await seedAttempt();
    await acquireLease(NOW + 60);
    await env.POOL_DB.prepare(`
      UPDATE pool_tasks SET lease_expires_at = ?, updated_at = ?
       WHERE task_key = ? AND state = 'leased'
    `).bind(NOW + 90, NOW + 10, TASK_KEY).run();
    const renewed = await env.POOL_DB.prepare(
      "SELECT lease_generation, lease_expires_at FROM pool_tasks WHERE task_key = ?"
    ).bind(TASK_KEY).first();
    expect(renewed).toMatchObject({ lease_generation: 1, lease_expires_at: NOW + 90 });
    await expect(env.POOL_DB.prepare(`
      UPDATE pool_tasks SET lease_expires_at = ?, updated_at = ?
       WHERE task_key = ?
    `).bind(NOW + 120, NOW + 91, TASK_KEY).run()).rejects.toThrow(/TASK_LEASE_FENCE_TRANSITION_INVALID/);
  });

  it("rejects direct lease release and stale finalization after expiry", async () => {
    await seedAttempt();
    await acquireLease(NOW + 10);
    await expect(env.POOL_DB.prepare(`
      UPDATE pool_tasks SET state = 'pending', lease_owner = NULL,
        lease_expires_at = NULL, lease_attempt_id = NULL, updated_at = ?
       WHERE task_key = ?
    `).bind(NOW + 1, TASK_KEY).run()).rejects.toThrow(/TASK_LEASE_FENCE_TRANSITION_INVALID/);
    await expect(env.POOL_DB.prepare(`
      UPDATE pool_attempts SET status = 'succeeded', completed_at = ?,
        result_digest = ?, provenance_digest = ?, terminal_reason = 'stale'
       WHERE attempt_id = ?
    `).bind(NOW + 11, "d".repeat(64), "e".repeat(64), ATTEMPT_ID).run()).rejects.toThrow(/ATTEMPT_FINALIZATION_NOT_FENCED/);
    const row = await env.POOL_DB.prepare(
      "SELECT state, lease_owner, lease_generation FROM pool_tasks WHERE task_key = ?"
    ).bind(TASK_KEY).first();
    expect(row).toMatchObject({ state: "leased", lease_owner: "worker-alpha", lease_generation: 1 });
  });

  it("releases the lease only through a current, unexpired terminal attempt transition", async () => {
    await seedAttempt();
    await acquireLease();
    await env.POOL_DB.prepare(`
      UPDATE pool_attempts SET status = 'succeeded', completed_at = ?,
        result_digest = ?, provenance_digest = ?, terminal_reason = 'verified'
       WHERE attempt_id = ?
    `).bind(NOW + 30, "d".repeat(64), "e".repeat(64), ATTEMPT_ID).run();
    const task = await env.POOL_DB.prepare(
      "SELECT state, lease_owner, lease_expires_at, lease_attempt_id, lease_generation FROM pool_tasks WHERE task_key = ?"
    ).bind(TASK_KEY).first();
    expect(task).toMatchObject({
      state: "completed", lease_owner: null, lease_expires_at: null,
      lease_attempt_id: null, lease_generation: 1
    });
    await expect(env.POOL_DB.prepare(
      "UPDATE pool_attempts SET result_digest = ? WHERE attempt_id = ?"
    ).bind("f".repeat(64), ATTEMPT_ID).run()).rejects.toThrow(/ATTEMPT_TERMINAL_METADATA_IMMUTABLE/);
    await expect(env.POOL_DB.prepare(
      "UPDATE pool_tasks SET state = 'pending' WHERE task_key = ?"
    ).bind(TASK_KEY).run()).rejects.toThrow(/TASK_LEASE_FENCE_TRANSITION_INVALID/);
  });

  it("quarantines an expired running attempt as indeterminate and forbids automatic takeover", async () => {
    await seedAttempt();
    await acquireLease(NOW + 10);
    await env.POOL_DB.prepare(`
      UPDATE pool_attempts SET status = 'indeterminate', indeterminate_at = ?
       WHERE attempt_id = ?
    `).bind(NOW + 11, ATTEMPT_ID).run();
    const event = await env.POOL_DB.prepare(
      "SELECT event_id, actor_id, lease_generation FROM pool_attempt_events WHERE attempt_id = ? AND event_type = 'attempt.indeterminate'"
    ).bind(ATTEMPT_ID).first();
    expect(event).toMatchObject({
      event_id: "attempt-indeterminate:lease-attempt-001", actor_id: "worker-alpha", lease_generation: 1
    });
    await expect(env.POOL_DB.prepare(`
      UPDATE pool_tasks SET lease_generation = lease_generation + 1,
        lease_expires_at = ?, updated_at = ? WHERE task_key = ?
    `).bind(NOW + 90, NOW + 12, TASK_KEY).run()).rejects.toThrow(/TASK_LEASE_FENCE_TRANSITION_INVALID/);
    const task = await env.POOL_DB.prepare(
      "SELECT state, lease_generation, lease_owner FROM pool_tasks WHERE task_key = ?"
    ).bind(TASK_KEY).first();
    expect(task).toMatchObject({ state: "leased", lease_generation: 1, lease_owner: "worker-alpha" });
  });

  it("rejects forged attempt audit events and non-monotonic attempt pointer changes", async () => {
    await seedAttempt();
    await expect(env.POOL_DB.prepare(`
      INSERT INTO pool_attempt_events (
        event_id, task_key, attempt_id, event_type, event_digest, actor_id, lease_generation, created_at
      ) VALUES ('forged-event', ?, ?, 'lease.acquired', ?, 'worker-beta', 9, ?)
    `).bind(TASK_KEY, ATTEMPT_ID, "c".repeat(64), NOW).run()).rejects.toThrow(/ATTEMPT_EVENT_INSERT_NOT_AUTHORIZED/);
    await expect(env.POOL_DB.prepare(
      "UPDATE pool_tasks SET attempt_number = 0 WHERE task_key = ?"
    ).bind(TASK_KEY).run()).rejects.toThrow(/TASK_ATTEMPT_POINTER_NOT_MONOTONIC/);
  });
  it("persists immutable sequential checkpoint metadata and resolves exact duplicate delivery", async () => {
    await seedAttempt();
    await acquireLease(NOW + 60);
    const insert = (checkpointId: string, sequence: number, ref = "r2://pool/task-1/checkpoint-1", createdAt = NOW + 1) =>
      env.POOL_DB.prepare(`
        INSERT OR IGNORE INTO pool_attempt_checkpoints (
          checkpoint_id, task_key, attempt_id, lease_generation, sequence,
          input_digest, artifact_ref, artifact_digest, created_at
        ) VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?)
      `).bind(checkpointId, TASK_KEY, ATTEMPT_ID, sequence, "c".repeat(64), ref, "d".repeat(64), createdAt).run();

    await insert("checkpoint-1", 1);
    await insert("checkpoint-1", 1); // exact duplicate delivery: no second row
    const first = await env.POOL_DB.prepare(
      "SELECT checkpoint_id, sequence, lease_generation, input_digest, artifact_ref, artifact_digest FROM pool_attempt_checkpoints WHERE attempt_id = ?"
    ).bind(ATTEMPT_ID).all();
    expect(first.results).toHaveLength(1);
    expect(first.results?.[0]).toMatchObject({
      checkpoint_id: "checkpoint-1", sequence: 1, lease_generation: 1,
      input_digest: "c".repeat(64), artifact_ref: "r2://pool/task-1/checkpoint-1",
      artifact_digest: "d".repeat(64)
    });

    await insert("checkpoint-2", 2, "r2://pool/task-1/checkpoint-2", NOW + 2);
    await expect(insert("checkpoint-4", 4, "r2://pool/task-1/checkpoint-4", NOW + 3))
      .rejects.toThrow(/CHECKPOINT_SEQUENCE_NOT_MONOTONIC/);
    await expect(insert("checkpoint-1", 1, "r2://pool/task-1/conflicting", NOW + 1))
      .rejects.toThrow(/CHECKPOINT_SEQUENCE_NOT_MONOTONIC/);

    const rows = await env.POOL_DB.prepare(
      "SELECT sequence FROM pool_attempt_checkpoints WHERE attempt_id = ? ORDER BY sequence"
    ).bind(ATTEMPT_ID).all<{ sequence: number }>();
    expect(rows.results?.map(row => row.sequence)).toEqual([1, 2]);
  });

  it("rejects stale generation, expired lease, wrong input lineage and missing artifact reference", async () => {
    await seedAttempt();
    await acquireLease(NOW + 10);
    const write = (generation: number, sequence: number, createdAt: number, inputDigest = "c".repeat(64), artifactRef = "r2://pool/task-1/object") =>
      env.POOL_DB.prepare(`
        INSERT INTO pool_attempt_checkpoints (
          checkpoint_id, task_key, attempt_id, lease_generation, sequence,
          input_digest, artifact_ref, artifact_digest, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind("checkpoint-fault-" + generation + "-" + sequence, TASK_KEY, ATTEMPT_ID,
        generation, sequence, inputDigest, artifactRef, "d".repeat(64), createdAt).run();

    await expect(write(2, 1, NOW + 1)).rejects.toThrow(/CHECKPOINT_NOT_BOUND_TO_CURRENT_RUNNING_LEASE/);
    await expect(write(1, 1, NOW + 11)).rejects.toThrow(/CHECKPOINT_NOT_BOUND_TO_CURRENT_RUNNING_LEASE/);
    await expect(write(1, 1, NOW + 1, "e".repeat(64))).rejects.toThrow(/CHECKPOINT_NOT_BOUND_TO_CURRENT_RUNNING_LEASE/);
    await expect(write(1, 1, NOW + 1, "c".repeat(64), "")).rejects.toThrow();

    await env.POOL_DB.prepare(`
      UPDATE pool_attempts SET status = 'indeterminate', indeterminate_at = ?
       WHERE attempt_id = ?
    `).bind(NOW + 11, ATTEMPT_ID).run();
    await expect(write(1, 1, NOW + 12))
      .rejects.toThrow(/CHECKPOINT_NOT_BOUND_TO_CURRENT_RUNNING_LEASE/);
    const count = await env.POOL_DB.prepare(
      "SELECT COUNT(*) AS count FROM pool_attempt_checkpoints WHERE attempt_id = ?"
    ).bind(ATTEMPT_ID).first<{ count: number }>();
    expect(count?.count).toBe(0);
  });

  it("rejects a backdated checkpoint after the database-observed lease expiry", async () => {
    const clock = await env.POOL_DB.prepare("SELECT unixepoch() AS now").first<{ now: number }>();
    const dbNow = clock?.now;
    if (!Number.isSafeInteger(dbNow)) throw new Error("D1_DATABASE_CLOCK_UNAVAILABLE");
    const taskKey = "f".repeat(64);
    const attemptId = "lease-expired-checkpoint-attempt";
    await env.POOL_DB.prepare(`
      INSERT INTO pool_tasks (
        task_key, repository_id, issue_number, target_sha, profile, executor_id,
        state, created_at, updated_at
      ) VALUES (?, '20002', 43, ?, 'jarvis-code-sandbox-v1', 'executor-alpha',
        'pending', ?, ?)
    `).bind(taskKey, "b".repeat(40), dbNow - 10, dbNow - 10).run();
    await env.POOL_DB.prepare(`
      INSERT INTO pool_attempts (
        attempt_id, task_key, attempt_number, status, input_digest,
        execution_idempotency_key, created_at
      ) VALUES (?, ?, 1, 'prepared', ?, 'lease-expired-checkpoint-idem', ?)
    `).bind(attemptId, taskKey, "c".repeat(64), dbNow - 9).run();
    await env.POOL_DB.prepare(`
      UPDATE pool_tasks
         SET state = 'leased', lease_owner = 'worker-alpha',
             lease_generation = 1, lease_expires_at = ?,
             lease_attempt_id = current_attempt_id, updated_at = ?
       WHERE task_key = ? AND state = 'pending'
    `).bind(dbNow - 1, dbNow - 2, taskKey).run();

    // The claimed checkpoint timestamp predates expiry, but the D1 wall clock
    // has already crossed it. Caller-supplied/backdated time cannot revive lease.
    await expect(env.POOL_DB.prepare(`
      INSERT INTO pool_attempt_checkpoints (
        checkpoint_id, task_key, attempt_id, lease_generation, sequence,
        input_digest, artifact_ref, artifact_digest, created_at
      ) VALUES ('backdated-after-expiry', ?, ?, 1, 1, ?, 'r2://pool/task-1/object', ?, ?)
    `).bind(taskKey, attemptId, "c".repeat(64), "d".repeat(64), dbNow - 2).run())
      .rejects.toThrow(/CHECKPOINT_NOT_BOUND_TO_CURRENT_RUNNING_LEASE/);
    const count = await env.POOL_DB.prepare(
      "SELECT COUNT(*) AS count FROM pool_attempt_checkpoints WHERE attempt_id = ?"
    ).bind(attemptId).first<{ count: number }>();
    expect(count?.count).toBe(0);
  });

  it("keeps checkpoint metadata append-only", async () => {
    await seedAttempt();
    await acquireLease();
    await env.POOL_DB.prepare(`
      INSERT INTO pool_attempt_checkpoints (
        checkpoint_id, task_key, attempt_id, lease_generation, sequence,
        input_digest, artifact_ref, artifact_digest, created_at
      ) VALUES ('checkpoint-immutable', ?, ?, 1, 1, ?, 'r2://pool/task-1/object', ?, ?)
    `).bind(TASK_KEY, ATTEMPT_ID, "c".repeat(64), "d".repeat(64), NOW + 1).run();
    await expect(env.POOL_DB.prepare(
      "UPDATE pool_attempt_checkpoints SET artifact_ref = 'r2://pool/other' WHERE checkpoint_id = 'checkpoint-immutable'"
    ).run()).rejects.toThrow(/ATTEMPT_CHECKPOINTS_APPEND_ONLY/);
    await expect(env.POOL_DB.prepare(
      "DELETE FROM pool_attempt_checkpoints WHERE checkpoint_id = 'checkpoint-immutable'"
    ).run()).rejects.toThrow(/ATTEMPT_CHECKPOINTS_APPEND_ONLY/);
  });

});


describe("authenticated D1 attempt lease adapter", () => {
  const request = {
    taskKey: TASK_KEY,
    attemptId: ATTEMPT_ID,
    executorId: "executor-alpha",
    authContext: { syntheticSubject: "worker-alpha" },
    now: NOW,
    ttlSeconds: 60
  };
  const trustedClock = () => NOW;
  const authenticate = async (context, expected) => ({
    authenticated: true,
    subject: context.syntheticSubject,
    executorId: expected.executorId,
    capabilityProfile: expected.capabilityProfile
  });

  it("ignores a caller-supplied future timestamp and uses the trusted clock", async () => {
    await seedAttempt();
    const result = await acquireAttemptLease(env.POOL_DB, { ...request, now: NOW + 1_000_000 }, authenticate, trustedClock);
    expect(result).toMatchObject({ decision: "LEASE_ACQUIRED", leaseExpiresAt: NOW + 60 });
    const row = await env.POOL_DB.prepare("SELECT updated_at, lease_expires_at FROM pool_tasks WHERE task_key = ?").bind(TASK_KEY).first();
    expect(row).toMatchObject({ updated_at: NOW, lease_expires_at: NOW + 60 });
  });

  it("ignores a caller-supplied past timestamp and uses the trusted clock", async () => {
    await seedAttempt();
    const result = await acquireAttemptLease(env.POOL_DB, { ...request, now: 1 }, authenticate, trustedClock);
    expect(result).toMatchObject({ decision: "LEASE_ACQUIRED", leaseExpiresAt: NOW + 60 });
  });

  it("fails closed when the trusted clock returns an invalid value", async () => {
    await seedAttempt();
    const result = await acquireAttemptLease(env.POOL_DB, request, authenticate, () => Number.NaN);
    expect(result).toMatchObject({ decision: "DENY", reason: "TRUSTED_CLOCK_INVALID", dispatch: false });
    const row = await env.POOL_DB.prepare("SELECT state, lease_generation FROM pool_tasks WHERE task_key = ?").bind(TASK_KEY).first();
    expect(row).toMatchObject({ state: "pending", lease_generation: 0 });
  });

  it("fails closed when the trusted clock moves behind persisted task time", async () => {
    await seedAttempt();
    const result = await acquireAttemptLease(env.POOL_DB, request, authenticate, () => NOW - 1);
    expect(result).toMatchObject({ decision: "DENY", reason: "TRUSTED_CLOCK_ROLLBACK", dispatch: false });
    const row = await env.POOL_DB.prepare("SELECT state, lease_generation FROM pool_tasks WHERE task_key = ?").bind(TASK_KEY).first();
    expect(row).toMatchObject({ state: "pending", lease_generation: 0 });
  });

  it("fails closed when the trusted clock throws", async () => {
    await seedAttempt();
    const result = await acquireAttemptLease(env.POOL_DB, request, authenticate, () => { throw new Error("clock unavailable"); });
    expect(result).toMatchObject({ decision: "DENY", reason: "TRUSTED_CLOCK_UNAVAILABLE", dispatch: false });
  });

  it("acquires the prepared attempt only after trusted principal binding and primary readback", async () => {
    await seedAttempt();
    const result = await acquireAttemptLease(env.POOL_DB, request, authenticate, trustedClock);
    expect(result).toMatchObject({
      decision: "LEASE_ACQUIRED",
      taskKey: TASK_KEY,
      attemptId: ATTEMPT_ID,
      executorId: "executor-alpha",
      leaseOwner: "worker-alpha",
      leaseGeneration: 1,
      leaseExpiresAt: NOW + 60,
      dispatch: false,
      executionAuthorized: false
    });
  });

  it("rejects an authenticated principal for a different executor before writing", async () => {
    await seedAttempt();
    const result = await acquireAttemptLease(env.POOL_DB, request, async () => ({
      authenticated: true,
      subject: "worker-alpha",
      executorId: "executor-other",
      capabilityProfile: "jarvis-code-sandbox-v1"
    }), trustedClock);
    expect(result).toMatchObject({ decision: "DENY", reason: "EXECUTOR_PRINCIPAL_BINDING_INVALID", dispatch: false });
    const task = await env.POOL_DB.prepare(
      "SELECT state, lease_generation FROM pool_tasks WHERE task_key = ?"
    ).bind(TASK_KEY).first();
    expect(task).toMatchObject({ state: "pending", lease_generation: 0 });
  });

  it("fails closed when no trusted authenticator is supplied", async () => {
    await seedAttempt();
    const result = await acquireAttemptLease(env.POOL_DB, request);
    expect(result).toMatchObject({ decision: "DENY", reason: "LEASE_AUTHORITY_UNAVAILABLE", dispatch: false });
  });

  it("does not acquire a lease for a mismatched task executor", async () => {
    await seedAttempt();
    const result = await acquireAttemptLease(env.POOL_DB, {
      ...request,
      executorId: "executor-other"
    }, authenticate, trustedClock);
    expect(result).toMatchObject({ decision: "DENY", reason: "TASK_EXECUTOR_OR_ATTEMPT_MISMATCH", dispatch: false });
    const task = await env.POOL_DB.prepare(
      "SELECT state, lease_generation FROM pool_tasks WHERE task_key = ?"
    ).bind(TASK_KEY).first();
    expect(task).toMatchObject({ state: "pending", lease_generation: 0 });
  });

  it("recovers a committed lease when the D1 write acknowledgement is lost", async () => {
    await seedAttempt();
    let lostAcknowledgement = false;
    const faultDb = {
      withSession: consistency => env.POOL_DB.withSession(consistency),
      prepare: sql => {
        const statement = env.POOL_DB.prepare(sql);
        return {
          bind: (...values) => {
            const bound = statement.bind(...values);
            return {
              first: (...args) => bound.first(...args),
              run: async () => {
                const result = await bound.run();
                if (sql.includes("UPDATE pool_tasks") && !lostAcknowledgement) {
                  lostAcknowledgement = true;
                  throw new Error("simulated lost D1 acknowledgement after commit");
                }
                return result;
              }
            };
          }
        };
      }
    };
    const result = await acquireAttemptLease(faultDb, request, authenticate, trustedClock);
    expect(lostAcknowledgement).toBe(true);
    expect(result).toMatchObject({
      decision: "LEASE_ALREADY_COMMITTED",
      leaseOwner: "worker-alpha",
      leaseGeneration: 1,
      leaseExpiresAt: NOW + 60,
      dispatch: false,
      executionAuthorized: false
    });
    const attempt = await env.POOL_DB.prepare(
      "SELECT status, lease_generation, started_at FROM pool_attempts WHERE attempt_id = ?"
    ).bind(ATTEMPT_ID).first();
    expect(attempt).toMatchObject({ status: "running", lease_generation: 1, started_at: NOW });
  });

  it("does not claim a lease when the write fails before commit", async () => {
    await seedAttempt();
    let rejectedWrite = false;
    const faultDb = {
      withSession: consistency => env.POOL_DB.withSession(consistency),
      prepare: sql => {
        const statement = env.POOL_DB.prepare(sql);
        return {
          bind: (...values) => {
            const bound = statement.bind(...values);
            return {
              first: (...args) => bound.first(...args),
              run: async () => {
                if (sql.includes("UPDATE pool_tasks") && !rejectedWrite) {
                  rejectedWrite = true;
                  throw new Error("simulated D1 failure before commit");
                }
                return bound.run();
              }
            };
          }
        };
      }
    };
    const result = await acquireAttemptLease(faultDb, request, authenticate, trustedClock);
    expect(rejectedWrite).toBe(true);
    expect(result).toMatchObject({
      decision: "DENY",
      reason: "LEASE_OUTCOME_UNCONFIRMED",
      dispatch: false,
      executionAuthorized: false
    });
    const task = await env.POOL_DB.prepare(
      "SELECT state, lease_generation FROM pool_tasks WHERE task_key = ?"
    ).bind(TASK_KEY).first();
    expect(task).toMatchObject({ state: "pending", lease_generation: 0 });
  });

  it("prevents two distinct authenticated principals from acquiring the same attempt", async () => {
    await seedAttempt();
    const authenticateBySubject = async (context, expected) => ({
      authenticated: true,
      subject: context.syntheticSubject,
      executorId: expected.executorId,
      capabilityProfile: expected.capabilityProfile
    });
    const [alpha, beta] = await Promise.all([
      acquireAttemptLease(env.POOL_DB, {
        ...request, authContext: { syntheticSubject: "worker-alpha" }
      }, authenticateBySubject, trustedClock),
      acquireAttemptLease(env.POOL_DB, {
        ...request, authContext: { syntheticSubject: "worker-beta" }
      }, authenticateBySubject, trustedClock)
    ]);
    const results = [alpha, beta];
    expect(results.filter(result => result.decision === "LEASE_ACQUIRED")).toHaveLength(1);
    expect(results.filter(result => result.decision === "DENY")).toHaveLength(1);
    const task = await env.POOL_DB.prepare(
      "SELECT state, lease_owner, lease_generation FROM pool_tasks WHERE task_key = ?"
    ).bind(TASK_KEY).first();
    expect(task).toMatchObject({ state: "leased", lease_generation: 1 });
    expect(["worker-alpha", "worker-beta"]).toContain(task.lease_owner);
    expect(results.some(result => result.dispatch !== false || result.executionAuthorized !== false)).toBe(false);
  });

});
