# PASS394 checkpoint — PASS209 D1 migration bridge

Date: 2026-12-28  
Phase: Cloud Development Pool / Contour A  
Status: VERIFIED — local bridge CI passed; hosted upgrade BLOCKED

## Frozen refs
- Canonical `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`
- PR #288 starting head: `37d6b6d3b37557265c54d83ce4caacf8d2c896f9`
- Implementation branch: `integration/pass386-d1-proof-rebase-canonical-2026-12-27` (PR #288 source branch)

## Verified hosted baseline (read-only)
- D1: `developer-cloud-pool-preview`, EU, `c8c0e4c4-5bb6-4b28-968e-510645747bdf`
- `pool_schema_migrations`: version 1 only (`001_cloud_pool_preview_runtime_state`)
- `pool_runtime_state`: one preview / not_running / dispatch disabled row
- `pool_audit_events`: two immutable records
- Original audit and migration-history append-only triggers present

## Architecture decision
Use Cloudflare D1's supported custom migration bookkeeping table `pool_admission_schema_migrations` for the independent 20-file admission proof. Do not reuse or alter `pool_schema_migrations`. Preserve the existing observer tables and records. No migration SQL changes in this pass.

## Changes
- Added exact PASS209 fixture test with a dedicated local D1 binding.
- Test applies all 20 migrations through the pinned Cloudflare Vitest helper with the custom table name.
- Test checks preservation of the old migration row, runtime row, audit records, original table DDL, append-only guards and migration reapplication; schema catalog and FK rejection checks passed.
- Added PASS394 report.
- Hosted D1 remains read-only.

## Verification state
- Exact hosted schema/rows: VERIFIED by read-only Cloudflare D1 query.
- 20 migration source files reviewed: VERIFIED; no references to PASS209 observer tables; no DROP TABLE/INDEX.
- New bridge tests: 2/2 PASS; full suite 166/166 across 12/12 files.
- D1 Proof [52372670519](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52372670519): SUCCESS on code SHA `f57cd7a79ca2db8db745e1eb5b01a7bf86c601f2`; Node 24.9.0; npm check passed; zizmor 1.33.1 no findings.
- Pool Contract [52372670536](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52372670536): SUCCESS; dispatch-disabled and security contract checks passed; optional SentinelX job skipped.
- Whole-database integrity PRAGMAs: NOT RUN (D1 authorizer SQLITE_AUTH).
- D1 metadata: storage version `production`, EU jurisdiction, Time Travel support and current bookmark read were verified read-only. Re-capture immediately before any future hosted migration.
- Recovery restore rehearsal: NOT RUN (restore overwrites database in place).
- Worker dual-version compatibility: NOT VERIFIED.
- Provider dispatch: NOT RUN / prohibited.

## Critical risks / gates
1. D1 Time Travel restore is destructive; Cloudflare Free retention is seven days. Confirm storage version and usable bookmark before any hosted apply.
2. No down migrations. Worker rollback alone cannot revert D1 schema.
3. Hosted Pages Worker has not been qualified against the new schema.
4. No hosted D1 writes in PASS394.
5. PR #288 remains Draft/unmerged and requires governance/review.

## Next action
Fast-forward the verified bridge branch onto PR #288's source branch using an expected-SHA lease, trigger exact-head D1 Proof and Pool Contract Validation, inspect every result, then update the Context Window and PR description. Do not apply migrations to hosted D1.


## PASS394 final verification — 2026-12-28

- Final source/test SHA: `f57cd7a79ca2db8db745e1eb5b01a7bf86c601f2`.
- D1 Proof run [52372670519](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52372670519): SUCCESS; 12/12 files; 166/166 tests; Node 24.9.0; npm check passed; zizmor 1.33.1 no findings.
- Pool Contract run [52372670536](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52372670536): SUCCESS; YAML/security contract and dispatch-disabled checks passed; optional SentinelX job skipped.
- New bridge tests: 2/2 passed. All 20 migrations applied and re-applied using a distinct `pool_admission_schema_migrations` table; hosted PASS209 observer DDL/data/history and immutable triggers preserved; schema catalog and FK rejection checks passed.
- Whole-database integrity PRAGMAs: NOT RUN (D1 authorizer rejects them with SQLITE_AUTH).
- Hosted D1 metadata: `version=production`, `jurisdiction=eu`; current Time Travel bookmark read-only: `0000002d-00000000-0000514f-b84d13d2fca1ac57676241843f4ba4f6`. Re-capture immediately before any future hosted apply.
- Restore rehearsal: NOT RUN (restore is destructive). Deployed Worker dual-version compatibility: NOT VERIFIED.
- Hosted D1 writes: 0. Deployment/provider calls/dispatch: 0.
- PR #288 OPEN / DRAFT / UNMERGED; formal reviews 0. No merge or hosted apply.
- Final status: local namespaced bridge VERIFIED; hosted migration readiness and deployed Worker compatibility NOT VERIFIED; Contour A NOT ACCEPTED; Contour B BLOCKED.
