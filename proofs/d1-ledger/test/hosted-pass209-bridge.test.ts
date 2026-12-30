import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { beforeAll, describe, expect, it } from "vitest";
import observerWorker from "../../../cloudflare/pages/_worker.js";

const db = env.PASS209_BRIDGE_DB;
const migrations = env.TEST_MIGRATIONS;
const admissionMigrationTable = "pool_admission_schema_migrations";

const observerSchema = {
  migrations: `CREATE TABLE pool_schema_migrations (
    version INTEGER PRIMARY KEY NOT NULL CHECK (version > 0),
    name TEXT NOT NULL UNIQUE,
    applied_at INTEGER NOT NULL CHECK (applied_at > 0)
  )`,
  runtime: `CREATE TABLE pool_runtime_state (
    id TEXT PRIMARY KEY NOT NULL CHECK (id = 'primary'),
    stage TEXT NOT NULL CHECK (stage IN ('preview','staging','production')),
    pool_status TEXT NOT NULL CHECK (pool_status IN ('not_running','starting','running','degraded','stopped')),
    active_runners INTEGER NOT NULL DEFAULT 0 CHECK (active_runners >= 0),
    dispatch_enabled INTEGER NOT NULL DEFAULT 0 CHECK (dispatch_enabled = 0),
    updated_at INTEGER NOT NULL CHECK (updated_at > 0),
    source_sha TEXT CHECK (source_sha IS NULL OR (length(source_sha) = 40 AND source_sha NOT GLOB '*[^0-9a-f]*'))
  )`,
  audit: `CREATE TABLE pool_audit_events (
    event_id TEXT PRIMARY KEY NOT NULL CHECK (length(event_id) = 36),
    event_type TEXT NOT NULL CHECK (length(trim(event_type)) BETWEEN 1 AND 96),
    actor_subject TEXT CHECK (actor_subject IS NULL OR length(trim(actor_subject)) BETWEEN 1 AND 256),
    target_id TEXT CHECK (target_id IS NULL OR length(target_id) <= 128),
    outcome TEXT NOT NULL CHECK (outcome IN ('accepted','denied','observed','failed')),
    occurred_at INTEGER NOT NULL CHECK (occurred_at > 0),
    details_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(details_json) AND length(details_json) <= 4096)
  )`
};

beforeAll(async () => {
  // Exact PASS209 observer schema, copied from the read-only hosted sqlite_master snapshot.
  await db.prepare(observerSchema.migrations).run();
  await db.prepare(observerSchema.runtime).run();
  await db.prepare(observerSchema.audit).run();
  await db.prepare("CREATE INDEX pool_audit_events_recent ON pool_audit_events(occurred_at DESC)").run();
  await db.prepare("CREATE TRIGGER pool_audit_events_no_delete BEFORE DELETE ON pool_audit_events BEGIN SELECT RAISE(ABORT, 'AUDIT_LOG_APPEND_ONLY'); END").run();
  await db.prepare("CREATE TRIGGER pool_audit_events_no_update BEFORE UPDATE ON pool_audit_events BEGIN SELECT RAISE(ABORT, 'AUDIT_LOG_IMMUTABLE'); END").run();
  await db.prepare("CREATE TRIGGER pool_schema_migrations_no_delete BEFORE DELETE ON pool_schema_migrations BEGIN SELECT RAISE(ABORT, 'MIGRATION_HISTORY_APPEND_ONLY'); END").run();
  await db.prepare("CREATE TRIGGER pool_schema_migrations_no_update BEFORE UPDATE ON pool_schema_migrations BEGIN SELECT RAISE(ABORT, 'MIGRATION_HISTORY_IMMUTABLE'); END").run();
  await db.prepare("INSERT INTO pool_schema_migrations(version,name,applied_at) VALUES(1,'001_cloud_pool_preview_runtime_state',1796588119)").run();
  await db.prepare("INSERT INTO pool_runtime_state(id,stage,pool_status,active_runners,dispatch_enabled,updated_at,source_sha) VALUES('primary','preview','not_running',0,0,1796588325,'133a6f27714bbf2eb79fd285ef5b54da58ec6638')").run();
  await db.prepare("INSERT INTO pool_audit_events(event_id,event_type,actor_subject,target_id,outcome,occurred_at,details_json) VALUES('9dc7a6d7-8fd1-4f2c-8d12-8d4a9c2a0001','cloud_pool.preview.d1_connected',NULL,'primary','observed',1796588325,'{}')").run();
  await db.prepare("INSERT INTO pool_audit_events(event_id,event_type,actor_subject,target_id,outcome,occurred_at,details_json) VALUES(?, ?, NULL, 'primary', 'observed', ?, ?)").bind(
    "d8d929ca-4b8a-4fcb-96ce-2a6a73508025",
    "cloud_pool.preview.initialized",
    1796588119,
    JSON.stringify({ stage: "preview", dispatch_enabled: false })
  ).run();
});

describe("PASS209 observer -> admission ledger bridge", () => {
  it("serves the same read-only health contract before and after the namespaced admission upgrade", async () => {
    const healthRequest = () => new Request("https://pool.test/api/v1/health", { method: "GET" });
    const before = await observerWorker.fetch(healthRequest(), { POOL_DB: db });
    expect(before.status).toBe(200);
    expect(before.headers.get("cache-control")).toBe("no-store");
    expect(before.headers.get("x-frame-options")).toBe("DENY");
    const beforeBody = await before.json() as Record<string, any>;
    expect(beforeBody).toMatchObject({
      service: "developer-cloud-pool-observer",
      service_status: "ok",
      stage: "preview",
      pool_status: "not_running",
      active_runners: 0,
      database_status: "connected",
      owner_authentication: false,
      provider_execution: false,
      dispatch_enabled: false,
      capabilities: {
        read_only_observer: true,
        task_admission: false,
        executor_dispatch: false,
        credential_access: false,
        production_mutations: false
      }
    });

    const auditBefore = await db.prepare("SELECT COUNT(*) AS count FROM pool_audit_events").first<{ count: number }>();
    await applyD1Migrations(db, migrations, admissionMigrationTable);

    const after = await observerWorker.fetch(healthRequest(), { POOL_DB: db });
    expect(after.status).toBe(200);
    const afterBody = await after.json() as Record<string, any>;
    expect(afterBody).toMatchObject({
      service: "developer-cloud-pool-observer",
      service_status: "ok",
      stage: "preview",
      pool_status: "not_running",
      active_runners: 0,
      database_status: "connected",
      owner_authentication: false,
      provider_execution: false,
      dispatch_enabled: false
    });
    expect(afterBody.state_updated_at).toBe(beforeBody.state_updated_at);
    expect(afterBody.source_sha).toBe(beforeBody.source_sha);
    const auditAfter = await db.prepare("SELECT COUNT(*) AS count FROM pool_audit_events").first<{ count: number }>();
    expect(auditAfter?.count).toBe(auditBefore?.count);

    const head = await observerWorker.fetch(new Request("https://pool.test/api/v1/health", { method: "HEAD" }), { POOL_DB: db });
    expect(head.status).toBe(200);
    expect(await head.text()).toBe("");

    const post = await observerWorker.fetch(new Request("https://pool.test/api/v1/health", { method: "POST" }), { POOL_DB: db });
    expect(post.status).toBe(405);
    expect(post.headers.get("allow")).toBe("GET, HEAD");
    const unknownApi = await observerWorker.fetch(new Request("https://pool.test/api/v1/tasks"), { POOL_DB: db });
    expect(unknownApi.status).toBe(404);
    const page = await observerWorker.fetch(new Request("https://pool.test/"), { POOL_DB: db });
    expect(page.status).toBe(200);
    expect(page.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(await page.text()).toContain("READ-ONLY PREVIEW");
  });

  it("applies all 20 migrations in an isolated bookkeeping namespace and preserves observer data", async () => {
    expect(migrations).toHaveLength(20);

    await applyD1Migrations(db, migrations, admissionMigrationTable);

    const legacyMigration = await db.prepare("SELECT version,name,applied_at FROM pool_schema_migrations").first();
    expect(legacyMigration).toEqual({ version: 1, name: "001_cloud_pool_preview_runtime_state", applied_at: 1796588119 });

    const runtime = await db.prepare("SELECT * FROM pool_runtime_state WHERE id='primary'").first();
    expect(runtime).toEqual({
      id: "primary", stage: "preview", pool_status: "not_running", active_runners: 0,
      dispatch_enabled: 0, updated_at: 1796588325, source_sha: "133a6f27714bbf2eb79fd285ef5b54da58ec6638"
    });

    const audit = await db.prepare("SELECT event_id,event_type,target_id,outcome,occurred_at,details_json FROM pool_audit_events ORDER BY event_id").all();
    expect(audit.results).toHaveLength(2);
    expect(audit.results?.map((row: any) => row.event_id)).toEqual([
      "9dc7a6d7-8fd1-4f2c-8d12-8d4a9c2a0001",
      "d8d929ca-4b8a-4fcb-96ce-2a6a73508025"
    ]);

    const applied = await db.prepare(`SELECT name FROM ${admissionMigrationTable} ORDER BY name`).all();
    expect(applied.results).toHaveLength(20);
    expect(applied.results?.[0]).toEqual({ name: "0001_create_pool_approval_ledger.sql" });
    expect(applied.results?.[19]).toEqual({ name: "0020_durable_attempt_checkpoint_metadata.sql" });

    const newLedger = await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='pool_approval_ledger'").first();
    expect(newLedger).toEqual({ name: "pool_approval_ledger" });
  });

  it("is idempotent and keeps the original observer schema and append-only guards", async () => {
    await applyD1Migrations(db, migrations, admissionMigrationTable);

    for (const [table, expectedSql] of [
      ["pool_schema_migrations", observerSchema.migrations],
      ["pool_runtime_state", observerSchema.runtime],
      ["pool_audit_events", observerSchema.audit]
    ]) {
      const row = await db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name=?").bind(table).first();
      expect((row as any)?.sql?.replace(/\s+/g, " ").trim()).toBe(expectedSql.replace(/\s+/g, " ").trim());
    }

    await expect(db.prepare("UPDATE pool_schema_migrations SET name='rewritten' WHERE version=1").run())
      .rejects.toThrow("MIGRATION_HISTORY_IMMUTABLE");
    await expect(db.prepare("DELETE FROM pool_audit_events").run())
      .rejects.toThrow("AUDIT_LOG_APPEND_ONLY");

    const schemaObjects = await db.prepare(
      "SELECT type,name FROM sqlite_master WHERE type IN ('table','index','trigger')"
    ).all<{ type: string; name: string }>();
    const names = new Set((schemaObjects.results ?? []).map((row) => row.name));
    for (const name of [
      "pool_approval_ledger", "pool_tasks", "pool_attempts",
      "pool_route_qualifications", "pool_admissions",
      "pool_source_comment_receipts", "pool_attempt_checkpoints",
      admissionMigrationTable
    ]) expect(names.has(name), name).toBe(true);

    await expect(db.prepare(`
      INSERT INTO pool_task_approvals(task_key,approval_id,envelope_digest,attached_at)
      VALUES('missing-task','missing-approval',?,1)
    `).bind("a".repeat(64)).run()).rejects.toThrow();
  });
});
