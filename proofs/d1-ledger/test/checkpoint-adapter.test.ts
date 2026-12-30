import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { recordAttemptCheckpoint } from "../src/record-attempt-checkpoint.mjs";

const NOW = 1_800_100_000;
const INPUT_DIGEST = "c".repeat(64);
const ARTIFACT_DIGEST = "d".repeat(64);

async function seedRunning(suffix, leaseExpiresAt = NOW + 300) {
  const taskKey = suffix.repeat(64);
  const attemptId = "checkpoint-attempt-" + suffix;
  await env.POOL_DB.prepare(`
    INSERT INTO pool_tasks (
      task_key, repository_id, issue_number, target_sha, profile, executor_id,
      state, created_at, updated_at
    ) VALUES (?, '20002', 62, ?, 'jarvis-code-sandbox-v1', 'executor-alpha',
      'pending', ?, ?)
  `).bind(taskKey, "b".repeat(40), NOW - 20, NOW - 20).run();
  await env.POOL_DB.prepare(`
    INSERT INTO pool_attempts (
      attempt_id, task_key, attempt_number, status, input_digest,
      execution_idempotency_key, created_at
    ) VALUES (?, ?, 1, 'prepared', ?, ?, ?)
  `).bind(attemptId, taskKey, INPUT_DIGEST, "checkpoint-idem-" + suffix, NOW - 10).run();
  await env.POOL_DB.prepare(`
    UPDATE pool_tasks
       SET state = 'leased', lease_owner = 'checkpoint-worker',
           lease_generation = 1, lease_expires_at = ?,
           lease_attempt_id = current_attempt_id, updated_at = ?
     WHERE task_key = ? AND state = 'pending'
  `).bind(leaseExpiresAt, NOW, taskKey).run();
  return { taskKey, attemptId, leaseGeneration: 1 };
}

function request(target, overrides = {}) {
  return {
    checkpointId: "checkpoint-" + target.attemptId,
    ...target,
    executorId: "executor-alpha",
    authContext: { syntheticCredential: "test-only" },
    sequence: 1,
    inputDigest: INPUT_DIGEST,
    artifactRef: "r2://pool-artifacts/" + target.attemptId + "/checkpoint-1",
    artifactDigest: ARTIFACT_DIGEST,
    ...overrides
  };
}

function authenticator(overrides = {}) {
  return async (_authContext, expected) => ({
    authenticated: true,
    executorId: expected.executorId,
    subject: "checkpoint-worker",
    capabilityProfile: expected.capabilityProfile,
    ...overrides
  });
}

function verifier(overrides = {}) {
  return async ({ artifactRef, artifactDigest }) => ({
    verified: true,
    artifactRef,
    sha256: artifactDigest,
    ...overrides
  });
}

const record = (input, clock = () => NOW, auth = authenticator(), artifact = verifier()) =>
  recordAttemptCheckpoint(env.POOL_DB, input, auth, artifact, clock);

describe("authenticated, fenced durable attempt checkpoint metadata adapter", () => {
  it("records metadata only for the authenticated lease owner and resolves exact replay", async () => {
    const target = await seedRunning("a");
    const input = request(target);
    const first = await record(input);
    const replay = await record(input);

    expect(first).toMatchObject({
      decision: "CHECKPOINT_RECORDED",
      checkpointId: input.checkpointId,
      sequence: 1,
      dispatch: false,
      executionAuthorized: false
    });
    expect(replay).toMatchObject({
      decision: "CHECKPOINT_ALREADY_RECORDED",
      checkpointId: input.checkpointId,
      sequence: 1,
      dispatch: false,
      executionAuthorized: false
    });
    const row = await env.POOL_DB.prepare(
      "SELECT task_key, attempt_id, lease_generation, sequence, input_digest, artifact_ref, artifact_digest FROM pool_attempt_checkpoints WHERE checkpoint_id = ?"
    ).bind(input.checkpointId).first();
    expect(row).toMatchObject({
      task_key: target.taskKey,
      attempt_id: target.attemptId,
      lease_generation: 1,
      sequence: 1,
      input_digest: INPUT_DIGEST,
      artifact_ref: input.artifactRef,
      artifact_digest: ARTIFACT_DIGEST
    });
  });

  it("rejects an executor principal that does not match the requested executor", async () => {
    const target = await seedRunning("b");
    const input = request(target);
    const result = await record(input, () => NOW, authenticator({ executorId: "executor-other" }));
    expect(result).toMatchObject({
      decision: "DENY",
      reason: "CHECKPOINT_EXECUTOR_PRINCIPAL_INVALID",
      dispatch: false,
      executionAuthorized: false
    });
    const row = await env.POOL_DB.prepare(
      "SELECT checkpoint_id FROM pool_attempt_checkpoints WHERE checkpoint_id = ?"
    ).bind(input.checkpointId).first();
    expect(row).toBeNull();
  });

  it("rejects a principal that is not the current lease owner", async () => {
    const target = await seedRunning("c");
    const input = request(target);
    const result = await record(input, () => NOW, authenticator({ subject: "different-worker" }));
    expect(result).toMatchObject({
      decision: "DENY",
      reason: "CHECKPOINT_LEASE_NOT_CURRENT",
      dispatch: false,
      executionAuthorized: false
    });
  });

  it("does not write when the artifact verifier returns a mismatched digest", async () => {
    const target = await seedRunning("d");
    const input = request(target);
    const result = await record(input, () => NOW, authenticator(), verifier({ sha256: "e".repeat(64) }));
    expect(result).toMatchObject({
      decision: "DENY",
      reason: "CHECKPOINT_ARTIFACT_VERIFICATION_FAILED",
      dispatch: false,
      executionAuthorized: false
    });
    const row = await env.POOL_DB.prepare(
      "SELECT checkpoint_id FROM pool_attempt_checkpoints WHERE checkpoint_id = ?"
    ).bind(input.checkpointId).first();
    expect(row).toBeNull();
  });

  it("rejects a checkpoint for an expired lease before attempting a write", async () => {
    const target = await seedRunning("e");
    const input = request(target);
    const result = await record(input, () => NOW + 301);
    expect(result).toMatchObject({
      decision: "DENY",
      reason: "CHECKPOINT_LEASE_NOT_CURRENT",
      dispatch: false,
      executionAuthorized: false
    });
  });

  it("rechecks the trusted clock after primary read and before the write", async () => {
    const target = await seedRunning("8");
    const input = request(target);
    let clockReads = 0;
    const result = await record(input, () => (++clockReads < 3 ? NOW : NOW + 301));
    expect(clockReads).toBe(3);
    expect(result).toMatchObject({
      decision: "DENY",
      reason: "CHECKPOINT_LEASE_NOT_CURRENT",
      dispatch: false,
      executionAuthorized: false
    });
    const row = await env.POOL_DB.prepare(
      "SELECT checkpoint_id FROM pool_attempt_checkpoints WHERE checkpoint_id = ?"
    ).bind(input.checkpointId).first();
    expect(row).toBeNull();
  });

  it("rejects a stale lease generation and an input digest mismatch", async () => {
    const target = await seedRunning("f");
    const staleGeneration = request(target, { leaseGeneration: 2 });
    const stale = await record(staleGeneration);
    expect(stale).toMatchObject({ decision: "DENY", reason: "CHECKPOINT_LEASE_NOT_CURRENT" });

    const wrongInput = request(target, { checkpointId: "checkpoint-wrong-input", inputDigest: "e".repeat(64) });
    const mismatch = await record(wrongInput);
    expect(mismatch).toMatchObject({ decision: "DENY", reason: "CHECKPOINT_LEASE_NOT_CURRENT" });
  });

  it("enforces contiguous sequence numbers and rejects a conflicting checkpoint at the same sequence", async () => {
    const target = await seedRunning("1");
    const first = request(target);
    expect(await record(first)).toMatchObject({ decision: "CHECKPOINT_RECORDED" });

    const gap = request(target, { checkpointId: "checkpoint-gap", sequence: 3 });
    expect(await record(gap)).toMatchObject({ decision: "DENY" });

    const conflict = request(target, {
      checkpointId: "checkpoint-conflict",
      artifactRef: "r2://pool-artifacts/other-object",
      sequence: 1
    });
    expect(await record(conflict)).toMatchObject({
      decision: "DENY",
      reason: "CHECKPOINT_SEQUENCE_CONFLICT",
      dispatch: false,
      executionAuthorized: false
    });

    const second = request(target, { checkpointId: "checkpoint-second", sequence: 2 });
    expect(await record(second)).toMatchObject({ decision: "CHECKPOINT_RECORDED", sequence: 2 });
  });

  it("rejects malformed artifact references and unavailable trusted authority", async () => {
    const target = await seedRunning("2");
    const malformed = request(target, { artifactRef: "r2://pool-artifacts/../escape" });
    expect(await record(malformed)).toMatchObject({
      decision: "DENY",
      reason: "INVALID_CHECKPOINT_REQUEST"
    });

    const noClock = await recordAttemptCheckpoint(env.POOL_DB, request(target), authenticator(), verifier());
    expect(noClock).toMatchObject({
      decision: "DENY",
      reason: "CHECKPOINT_AUTHORITY_UNAVAILABLE"
    });
  });

  it("keeps checkpoint rows append-only", async () => {
    const target = await seedRunning("3");
    const input = request(target);
    await record(input);
    await expect(env.POOL_DB.prepare(
      "UPDATE pool_attempt_checkpoints SET artifact_digest = ? WHERE checkpoint_id = ?"
    ).bind("e".repeat(64), input.checkpointId).run())
      .rejects.toThrow(/ATTEMPT_CHECKPOINTS_APPEND_ONLY/);
    await expect(env.POOL_DB.prepare(
      "DELETE FROM pool_attempt_checkpoints WHERE checkpoint_id = ?"
    ).bind(input.checkpointId).run())
      .rejects.toThrow(/ATTEMPT_CHECKPOINTS_APPEND_ONLY/);
  });
});
