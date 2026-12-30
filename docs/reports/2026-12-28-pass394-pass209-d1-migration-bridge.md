# PASS394 — PASS209 D1 admission-ledger bridge

Date: 2026-12-28  
Status: VERIFIED — local migration bridge and exact code-SHA CI; hosted upgrade BLOCKED  
Target code base: `37d6b6d3b37557265c54d83ce4caacf8d2c896f9` (PR #288 head at pass start)  
Canonical base: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`

## Scope and safety boundary

Prepare a local-only, forward-only upgrade fixture that starts from the exact hosted PASS209 observer schema and preserves its migration history, runtime state and audit records. No hosted D1 writes, deployment, production mutation, secret reads, provider calls or executor dispatch are part of this pass.

## Read-only hosted baseline

Database: `developer-cloud-pool-preview`, EU jurisdiction, ID `c8c0e4c4-5bb6-4b28-968e-510645747bdf`.

Read-only sqlite_master and row inspection confirmed:

- Existing observer migration table: `pool_schema_migrations(version, name, applied_at)`; exactly version 1, name `001_cloud_pool_preview_runtime_state`.
- Existing observer tables: `pool_runtime_state` and `pool_audit_events`.
- One runtime row: `primary / preview / not_running / active_runners=0 / dispatch_enabled=0`, source SHA `133a6f27714bbf2eb79fd285ef5b54da58ec6638`.
- Two audit rows, both retained as immutable historical evidence.
- Existing append-only / immutable triggers protect audit events and migration history.

The existing `pool_schema_migrations` schema is not Cloudflare's D1 migration bookkeeping schema and already contains version 1. Reusing it for the independent 0001–0020 admission proof is unsafe.

## Reuse First and findings

1. Reuse Cloudflare D1's supported migration runner and its custom bookkeeping-table option. Cloudflare documents `migrations_table` for Wrangler D1 bindings and `--table` for the CLI. This is the intended isolation boundary; no custom migration runner is needed.
2. Reuse `applyD1Migrations(db, migrations, migrationTableName)` from the already-pinned `@cloudflare/vitest-plugin@1.4.7` in the existing local Workers test harness.
3. Reuse the current 20 SQL migrations unchanged for this first bridge proof. No new dependency or application framework.
4. Reviewed all 20 migration files at the frozen PR #288 head. None references `pool_schema_migrations`, `pool_runtime_state` or `pool_audit_events`; none contains `DROP TABLE` or `DROP INDEX`. They add the admission-ledger schema and supporting guards.
5. Cloudflare documents that D1 Time Travel restore overwrites the database in place; Free retention is seven days. It is not a SQL rollback and must not be invoked casually. The database storage version, a usable pre-migration bookmark, and a tested recovery procedure must be confirmed before any hosted write.

References:
- https://developers.cloudflare.com/d1/reference/migrations/
- https://developers.cloudflare.com/workers/testing/vitest-integration/test-apis/
- https://developers.cloudflare.com/d1/reference/time-travel/
- https://developers.cloudflare.com/workers/versions-and-deployments/deployment-management/

## Migration architecture

- Keep the PASS209 observer namespace `pool_schema_migrations` unchanged.
- Apply the admission ledger through a separate Cloudflare-compatible migration bookkeeping table named `pool_admission_schema_migrations`.
- Keep the existing 20 migration filenames and order inside the isolated proof's migration directory. The migration table name, not a renumbering of the observer's version history, separates the two histories.
- Use an exact PASS209 fixture with the three hosted table definitions, the audit index, immutable triggers, the recorded version-1 migration row, the runtime-state row and both audit records.
- Run all 20 migrations against a separate local D1 binding. Reapply the same migration set to prove idempotency. Check schema integrity, foreign keys, original DDL, original row values, and original migration history.
- The upgrade is additive at the SQL level. Existing observer Worker compatibility is not yet qualified end-to-end: the deployed Pages Worker has not been changed or tested against a dual-schema runtime in this pass.
- Dispatch remains disabled. This bridge does not authorize or start a provider or runner.

## Recovery model and remaining gate

There are no down migrations. A Worker rollback does not roll back D1 schema. Before a future hosted apply, the operator must capture and validate a pre-change recovery point, confirm the D1 storage subsystem supports Time Travel and that the bookmark is inside the Free retention window, rehearse the restore path on a disposable/local copy, and record a bounded maintenance window. A Time Travel restore is destructive and would revert all D1 writes after the bookmark; it requires explicit approval and a verified recovery target. No such hosted recovery qualification was performed in PASS394.

## Changes staged

- `proofs/d1-ledger/test/hosted-pass209-bridge.test.ts`: exact hosted observer fixture; isolated custom migration namespace; preservation, idempotency, append-only, integrity and FK assertions.
- `proofs/d1-ledger/wrangler.jsonc`: dedicated local-only `PASS209_BRIDGE_DB` fixture binding.
- No migration SQL was changed.

## Verification

- Hosted D1: read-only inspection only; zero writes.
- Migration source audit: 20/20 files inspected; no observer-table references; no DROP TABLE/INDEX.
- D1 Proof run 52372670519: SUCCESS; 12/12 files, 166/166 tests; Node 24.9.0; npm check passed; zizmor 1.33.1 no findings. Pool Contract run 52372670536: SUCCESS.
- Whole-database integrity PRAGMAs: NOT RUN (D1 authorizer SQLITE_AUTH); schema catalog and FK rejection checks passed.
- Restore/recovery rehearsal: NOT RUN; restore is destructive.
- Worker dual-version runtime compatibility: NOT VERIFIED.
- Independent security review: NOT RUN.

## Metrics

- Test count for new bridge: 2 test cases (assertion count determined by CI).
- New dependencies: 0.
- Hosted writes: 0.
- Provider calls / dispatches: 0.
- Actual engineering time: not instrumented; NOT REPORTED.
- Estimate: one focused implementation/CI cycle; estimate only, not elapsed time.

## Exit criteria and next step

The local namespaced bridge is VERIFIED by exact-code-SHA CI. Hosted migration remains BLOCKED until a fresh pre-migration bookmark, restore rehearsal, deployed Pages Worker compatibility, governance and explicit authorization are verified.

Next: qualify the deployed Pages Worker against both schema generations and complete a non-destructive recovery rehearsal plan; do not write to hosted D1 in this pass.


## PASS394 final verification addendum — 2026-12-28

Final code/test SHA: `f57cd7a79ca2db8db745e1eb5b01a7bf86c601f2` (PR #288 source branch; canonical base unchanged).

- D1 Proof [52372670519](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52372670519): SUCCESS. Node 24.9.0; `npm ci --ignore-scripts --no-audit --no-fund`; `npm run check`; 12/12 test files, 166/166 tests. The new `hosted-pass209-bridge.test.ts` passed both tests: all 20 migrations applied using `pool_admission_schema_migrations`, and repeat application preserved the observer tables, DDL, data and append-only guards.
- Pool Contract Validation [52372670536](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52372670536): SUCCESS. Workflow YAML/security contracts and dispatch-disabled assertion passed. Optional SentinelX-only browser job skipped.
- Pinned zizmor 1.33.1: no findings in the D1 proof workflow.
- Two earlier failed D1 runs were test-fixture defects, not hosted migration attempts: initial JSON literal parsing; then use of D1-blocked PRAGMA integrity checks. Both were corrected. The final fixture uses prepared statements, schema-catalog checks and a foreign-key rejection assertion.
- Whole-database `PRAGMA integrity_check` and `PRAGMA foreign_key_check`: NOT RUN; the D1 runtime authorizer rejects these PRAGMAs with SQLITE_AUTH. Structural schema/catalog checks and FK enforcement behavior passed.
- Hosted D1 read-only metadata: `version=production`, jurisdiction `eu`, created 2026-12-06; current Time Travel bookmark was readable: `0000002d-00000000-0000514f-b84d13d2fca1ac57676241843f4ba4f6`. Time Travel is supported by this database version. Re-capture the bookmark immediately before any future hosted migration; the bookmark recorded here is not a substitute for that preflight.
- Restore/recovery rehearsal: NOT RUN because restore overwrites the database in place. No restore was attempted. Free Time Travel retention is seven days; a pre-migration bookmark and restore procedure must be validated immediately before any hosted write.
- No hosted D1 writes, deployment, provider calls, dispatch, secret reads or production mutation.
- PR #288 remains OPEN / DRAFT / UNMERGED; formal reviews 0. Contour A NOT ACCEPTED; Contour B BLOCKED.

### Final status

The namespaced migration architecture and local PASS209 fixture are VERIFIED by exact-head CI. Hosted migration readiness, full DB integrity PRAGMAs, restore rehearsal and deployed Worker dual-version compatibility remain NOT VERIFIED. No hosted apply is authorized.
