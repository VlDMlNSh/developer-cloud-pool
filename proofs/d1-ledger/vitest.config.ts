import path from "node:path";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

const root = path.dirname(fileURLToPath(import.meta.url));
const migrationDirectory = path.join(root, "migrations");
const migrationFiles = readdirSync(migrationDirectory).filter((name) => name.endsWith(".sql")).sort();
const expectedMigrationFiles = Array.from({ length: 20 }, (_, index) => `${String(index + 1).padStart(4, "0")}_${[
  "create_pool_approval_ledger", "create_task_claim_outbox", "create_logical_task_identity",
  "create_immutable_task_attempts", "create_attempt_reconciliation_queue", "create_attempt_projection_outbox",
  "bound_projection_delivery_retries", "enforce_projection_attempt_monotonicity",
  "projection_outbox_identity_immutable", "projection_comment_at_most_once", "bind_executor_identity",
  "atomic_qualified_admission", "harden_admission_sql_bindings", "d1_lease_fencing_guards",
  "issuer_bound_reconciliation_decisions", "disable_legacy_claim_write_path",
  "github_next_source_comment_receipts", "api_attested_source_comment_receipts",
  "require_api_attestation_for_new_source_receipts", "durable_attempt_checkpoint_metadata"
][index]}.sql`);
if (JSON.stringify(migrationFiles) !== JSON.stringify(expectedMigrationFiles)) {
  throw new Error(`D1 migration manifest mismatch: expected 0020 ordered files, received ${migrationFiles.join(", ")}`);
}
const migrations = await readD1Migrations(migrationDirectory);

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "./wrangler.jsonc" },
      miniflare: { bindings: { TEST_MIGRATIONS: migrations } }
    })
  ],
  test: {
    include: ["test/**/*.test.ts"],
    setupFiles: ["./test/apply-migrations.ts"],
    testTimeout: 15000,
    hookTimeout: 15000
  }
});
