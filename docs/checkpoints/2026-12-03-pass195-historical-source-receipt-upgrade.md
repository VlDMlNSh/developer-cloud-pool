# Pass 195 checkpoint — historical source-receipt upgrade

Date: 2026-12-03  
Status: VERIFIED — local synthetic D1 upgrade regression

- Base/default SHA: `34e8c055d20874966382a9de1b0c4ed341a667d2`
- Code/test SHA: `fdf6a94e750834158fa0ddf1e4fe07c67fe9cbbc`
- Code branch: `fix/pass194-require-api-attestation-inserts-2026-12-03`
- PR: [#230](https://github.com/VlDMlNSh/developer-cloud-pool/pull/230)
- Report: [Pass 195 report](../reports/2026-12-03-pass195-historical-source-receipt-upgrade.md)

## Completed

Added an isolated `HISTORICAL_DB` binding and a regression suite that creates a valid schema-0017 source-comment receipt before applying migration 0018. The test verifies full field/linkage preservation, empty/zero defaults for newly added attestation fields, and append-only behavior after upgrade.

## Evidence

- [Exact-head D1 workflow run #47202422623](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47202422623): SUCCESS
- Job #144597388553: SUCCESS
- zizmor 1.33.1: no findings on scoped workflow
- Worker syntax check: SUCCESS
- Vitest: 10/10 files, 147/147 tests passed; new suite 2/2.

## Boundaries

Local synthetic D1 only. No secrets, hosted D1, provider calls, agent dispatch, executor launch, deployment, merge or production writes. Independent review and Pool Contract Validation remain NOT VERIFIED. PR #230 remains Draft. Contour A is not accepted; Contour B remains blocked.

## Next

Verify current PR head and exact-head required checks; continue the canonical admission/controller/lease integration review without enabling dispatch.
