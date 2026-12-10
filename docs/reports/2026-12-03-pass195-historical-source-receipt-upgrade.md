# Pass 195 — migration 0018 historical source-receipt upgrade regression

Date: 2026-12-03  
Status: VERIFIED (local synthetic D1 upgrade regression on exact PR head)

## Scope and frozen inputs

- Cloud Pool default branch: `Основной`
- Default/base SHA: `34e8c055d20874966382a9de1b0c4ed341a667d2`
- Code/test branch: `fix/pass194-require-api-attestation-inserts-2026-12-03`
- Tested code/test SHA: `fdf6a94e750834158fa0ddf1e4fe07c67fe9cbbc`
- Parent pass/PR: PR #230, stacked on #229 and #228
- Scope: add an isolated schema-0017 → schema-0018 historical receipt upgrade proof; no runtime dispatch or production changes.

## Finding

Migration 0018 adds API-attestation columns with empty sentinel defaults and a new INSERT guard. The existing staged upgrade fixture seeded legacy records at schema 0010, but it did not create a real source-comment receipt after migration 0017 and before migration 0018. Therefore it did not directly demonstrate preservation of historical source receipts across the migration boundary.

## Implementation

- Added a dedicated synthetic D1 binding, `HISTORICAL_DB`, separate from the existing schema-0010 upgrade database.
- Added `test/historical-source-receipt-upgrade.test.ts`.
- The fixture applies migrations 0001–0017, seeds a valid CODE admission through the canonical `admitQualifiedTask` adapter, then inserts a complete source-comment receipt using the schema-0017 shape (without API-attestation columns).
- It then applies migration 0018 and verifies:
  - the historical source receipt remains readable;
  - every pre-existing receipt field is preserved;
  - the original admission/task/attempt/qualification linkage remains intact;
  - the new attestation fields receive the expected empty/zero sentinels;
  - `dispatch_enabled` remains zero;
  - the historical receipt remains append-only after upgrade.

Reuse decision: REUSE existing Cloudflare Workers Vitest/Miniflare D1 runtime, migration runner, canonical admission adapter and task identity implementation. No new package dependencies.

## Exact-head CI evidence

PR workflow run: [47202422623](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47202422623)  
Job: [144597388553](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47202422623)

- Status: SUCCESS
- Tested SHA: `fdf6a94e750834158fa0ddf1e4fe07c67fe9cbbc`
- Lockfile install: SUCCESS (159 packages; scripts disabled)
- Inert Worker syntax check: SUCCESS
- zizmor 1.33.1: SUCCESS; no findings for the scoped D1 workflow
- Vitest: 10/10 files, 147/147 tests passed
- New historical upgrade suite: 2/2 tests passed

The first attempt at SHA `39361a6a09d79e61cd40aaefa8d439650e7dc162` failed one new assertion due to a test-only `target_sha` identifier typo (146/147 passed). The assertion was corrected in the next commit and the final exact-head PR run above passed.

## Security and limitations

- No secret values read or changed.
- No provider API calls, Gemini/Claude dispatch, hosted D1 writes, task execution, deployment, merge or production mutation.
- All test admission remains non-dispatching; `dispatch_enabled=0`, `dispatch=false`, `executionAuthorized=false`.
- This proves a local synthetic Miniflare/D1 schema upgrade only. It does not prove hosted D1 behavior, live GitHub event authenticity, controller activation, executor qualification, quota isolation, Web Console readiness or Contour A acceptance.
- Independent security review and formal PR review remain NOT RUN.
- Pool Contract Validation for the current PR head remains NOT VERIFIED.

## Metrics

- Files changed on code branch: 2 (`wrangler.jsonc`, new historical upgrade test)
- Added tests: 2
- Final test result: 147/147 passed
- CI failure corrected: 1 test-only fixture typo
- Agent runs: NOT RUN (controller gates not qualified)
- Production changes: 0

## Next

Continue the canonical D1/controller integration review: reconcile the current-base D1 proof with trusted GitHub event collection, durable lease/fencing and the single controller path. Keep PR #230 Draft until exact required CI, independent review and governance gates are complete. Dispatch remains disabled.
