import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { beforeAll, describe, expect, it } from "vitest";
import { admitQualifiedTask } from "../src/admit-qualified-task.mjs";
import { canonicalTaskKey } from "../src/task-identity.mjs";

const db = env.HISTORICAL_DB;
const now = 1_800_000_000;
const trustedClock = () => now;
const targetSha = "9".repeat(40);
const executorId = "executor-historical-receipt";
const admissionId = "historical-receipt-admission-001";
const sourceCommentId = "765432109";
const eventDigest = "a".repeat(64);
const route = {
  schemaVersion: 1,
  qualificationId: "historical-receipt-route-001",
  routeId: "local-ollama",
  providerId: "ollama",
  modelId: "qwen-local",
  issuerId: "local-authority",
  accountRef: "historical-account-1",
  credentialHandleRef: "historical-handle-1",
  quotaDomainId: null,
  costClass: "local",
  capabilityId: "pool.execute.local",
  capabilityProfile: "jarvis-code-sandbox-v1",
  evidenceRef: "local-evidence:historical-receipt-001",
  evidenceDigest: "e".repeat(64),
  observedAt: now - 60,
  validUntil: now + 3600,
  revocationVersion: 0,
  registryVersion: "registry-v1"
};
const approval = {
  approvalId: "historical-receipt-approval-001",
  ownerNumericId: "157891068",
  repositoryId: "1445644538",
  issueNumber: 96,
  targetSha,
  profile: "jarvis-code-sandbox-v1",
  executorId,
  envelopeDigest: eventDigest
};
const attempt = {
  attemptId: "historical-receipt-attempt-001",
  inputDigest: "f".repeat(64),
  executionIdempotencyKey: "historical-receipt-idem-001"
};
const input = {
  admissionId,
  taskKey: await canonicalTaskKey({
    repositoryId: approval.repositoryId,
    issueNumber: approval.issueNumber,
    targetSha,
    profile: approval.profile,
    executorId
  }),
  now,
  executorId,
  approval,
  route,
  attempt
};
const workflowRef = "VlDMlNSh/developer-cloud-pool/.github/workflows/next-event-controller.yml@refs/heads/Основной";

beforeAll(async () => {
  const migrations = env.TEST_MIGRATIONS;
  // Materialize the real pre-0018 boundary, then create a valid historical receipt.
  await applyD1Migrations(db, migrations.slice(0, 17));

  await db.prepare(`
    INSERT INTO pool_approval_ledger (
      approval_id, owner_numeric_id, repository_id, issue_number, target_sha,
      profile, envelope_digest, expires_at, state, executor_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ready', ?)
  `).bind(
    approval.approvalId, approval.ownerNumericId, approval.repositoryId,
    approval.issueNumber, approval.targetSha, approval.profile,
    approval.envelopeDigest, now + 3600, executorId
  ).run();

  await db.prepare(`
    INSERT INTO pool_route_qualifications (
      schema_version, qualification_id, route_id, provider_id, model_id, issuer_id,
      account_ref, credential_handle_ref, quota_domain_id, cost_class, capability_id,
      capability_profile, evidence_ref, evidence_digest, observed_at, valid_until,
      revocation_version, registry_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    route.schemaVersion, route.qualificationId, route.routeId, route.providerId,
    route.modelId, route.issuerId, route.accountRef, route.credentialHandleRef,
    route.quotaDomainId, route.costClass, route.capabilityId, route.capabilityProfile,
    route.evidenceRef, route.evidenceDigest, route.observedAt, route.validUntil,
    route.revocationVersion, route.registryVersion
  ).run();

  const admitted = await admitQualifiedTask(db, input, trustedClock);
  if (admitted.decision !== "ADMITTED_QUEUED" || admitted.dispatch !== false) {
    throw new Error("HISTORICAL_RECEIPT_ADMISSION_FIXTURE_FAILED");
  }

  // This row is created under migration 0017, before the attestation columns exist.
  await db.prepare(`
    INSERT INTO pool_source_comment_receipts (
      source_comment_id, repository_id, owner_numeric_id, issue_number,
      event_name, event_action, actor_numeric_id, actor_login, author_association,
      body_digest, ref, target_sha, workflow_ref, workflow_sha, run_id, run_attempt,
      profile, event_digest, admission_id, recorded_at, dispatch_enabled
    ) VALUES (?, ?, ?, ?, 'issue_comment', 'created', ?, 'VlDMlNSh', 'OWNER',
      '65e2c8aed83c729f4663f27dceb83ec1b5abe5c0717eb156934fcce9658df2e3',
      'refs/heads/Основной', ?, ?, ?, 87654321, 1, ?, ?, ?, ?, 0)
  `).bind(
    sourceCommentId, approval.repositoryId, approval.ownerNumericId,
    approval.issueNumber, approval.ownerNumericId, targetSha, workflowRef,
    "b".repeat(40), approval.profile, eventDigest, admissionId, now
  ).run();

  await applyD1Migrations(db, migrations.slice(17, 19));
});

describe("migrations 0018-0019 preserve historical receipts and add Telegram pairing independently", () => {
  it("retains the complete historical receipt and canonical admission linkage", async () => {
    const row = await db.prepare(`
      SELECT r.source_comment_id, r.repository_id, r.owner_numeric_id, r.issue_number,
             r.event_name, r.event_action, r.actor_numeric_id, r.actor_login,
             r.author_association, r.body_digest, r.ref, r.target_sha,
             r.workflow_ref, r.workflow_sha, r.run_id, r.run_attempt, r.profile,
             r.event_digest, r.admission_id, r.recorded_at, r.dispatch_enabled,
             r.attestation_schema, r.attestation_version, r.issue_node_id,
             r.comment_node_id, r.observed_default_head_sha, r.run_head_sha,
             r.workflow_id, r.workflow_state, r.workflow_commit_sha,
             r.workflow_file_blob_sha, r.workflow_file_ref_sha,
             a.task_key, a.attempt_id, a.qualification_id
        FROM pool_source_comment_receipts r
        JOIN pool_admissions a ON a.admission_id = r.admission_id
       WHERE r.source_comment_id = ?
  `).bind(sourceCommentId).first();

    expect(row).toMatchObject({
      source_comment_id: sourceCommentId,
      repository_id: approval.repositoryId,
      owner_numeric_id: approval.ownerNumericId,
      issue_number: 96,
      event_name: "issue_comment",
      event_action: "created",
      actor_numeric_id: approval.ownerNumericId,
      actor_login: "VlDMlNSh",
      author_association: "OWNER",
      body_digest: "65e2c8aed83c729f4663f27dceb83ec1b5abe5c0717eb156934fcce9658df2e3",
      ref: "refs/heads/Основной",
      target_sha: targetSha,
      workflow_ref: workflowRef,
      workflow_sha: "b".repeat(40),
      run_id: 87654321,
      run_attempt: 1,
      profile: approval.profile,
      event_digest: eventDigest,
      admission_id: admissionId,
      recorded_at: now,
      dispatch_enabled: 0,
      attestation_schema: "",
      attestation_version: 0,
      issue_node_id: "",
      comment_node_id: "",
      observed_default_head_sha: "",
      run_head_sha: "",
      workflow_id: "",
      workflow_state: "",
      workflow_commit_sha: "",
      workflow_file_blob_sha: "",
      workflow_file_ref_sha: "",
      task_key: input.taskKey,
      attempt_id: attempt.attemptId,
      qualification_id: route.qualificationId
    });
  });

  it("keeps the historical receipt append-only after upgrade", async () => {
    await expect(db.prepare(`
      UPDATE pool_source_comment_receipts
         SET recorded_at = recorded_at
       WHERE source_comment_id = ?
    `).bind(sourceCommentId).run()).rejects.toThrow("SOURCE_COMMENT_RECEIPTS_APPEND_ONLY");

    await expect(db.prepare(`
      DELETE FROM pool_source_comment_receipts WHERE source_comment_id = ?
    `).bind(sourceCommentId).run()).rejects.toThrow("SOURCE_COMMENT_RECEIPTS_APPEND_ONLY");

    const count = await db.prepare(
      "SELECT COUNT(*) AS count FROM pool_source_comment_receipts WHERE source_comment_id = ?"
    ).bind(sourceCommentId).first();
    expect(count).toMatchObject({ count: 1 });
  });
});


// Migration 0019 must not rewrite or weaken historical API-attested source receipts.
describe("migration 0019 is additive to the historical source-comment receipt ledger", () => {
  it("preserves the historical source receipt while creating the new pairing ledger", async () => {
    const receipt = await db.prepare(
      "SELECT source_comment_id, attestation_schema, admission_id, dispatch_enabled FROM pool_source_comment_receipts WHERE source_comment_id = ?"
    ).bind(sourceCommentId).first();
    expect(receipt).toMatchObject({
      source_comment_id: sourceCommentId,
      attestation_schema: "",
      admission_id: admissionId,
      dispatch_enabled: 0
    });
    const table = await db.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'pool_telegram_owner_pairings'"
    ).first();
    expect(table).toMatchObject({ name: "pool_telegram_owner_pairings" });
  });
});
