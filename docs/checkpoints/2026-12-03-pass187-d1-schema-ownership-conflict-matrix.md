# Pass 187 checkpoint — D1 schema ownership and conflict matrix

Date: 2026-12-03  
Contour: A only  
Status: source/schema matrix VERIFIED; current-base integration NOT RUN; Contour A BLOCKED / NOT ACCEPTED.

## Frozen refs
- Cloud Pool default `Основной`: `34e8c055d20874966382a9de1b0c4ed341a667d2`
- Working documentation branch: `docs/next-agent-pool-operating-model-2026-12-01` (PR #219, open/draft/unmerged)
- MediaHub main: `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`

## Decision
- Preferred future proof lineage: PR #188 D1 ledger migration chain 0001–0018 with PR #218 as a dependent source/test overlay.
- Do not merge PR #111 independently; it overlaps #188 in 13 paths and differs at profile/package/worker.
- Do not port #114/#125 into the selected D1 schema: they define incompatible duplicate `pool_approval_ledger`, `pool_tasks`, receipt tables and `pool_task_outbox` semantics; #125's adapter queries a legacy table that #188 retires.
- #112 is a read-only event predicate only, not durable admission/controller.
- Do not merge #188/#218 as they stand: stale base, zero formal reviews, controller Zizmor HIGH remains a blocker.

## Key proof
- #114 `pool_task_outbox`: task-keyed, `pool.task.ready`.
- #188 `pool_task_outbox`: approval-keyed, `pool.task.claimed`; migration 0016 blocks writes.
- #188 canonical task-ready outbox: `pool_task_delivery_outbox`.
- #188 includes attempts, fencing, reconciliation, CODE executor identity and source-comment/API attestation receipts; #114 does not.
- #188 branch has migration 0018 but README/test naming still describes only up to 0015/0017; fix migration inventory labels and add exact manifest assertions in the clean-base port.
- Separate local synthetic D1 test configs are not evidence of a shared or hosted database.

## Evidence / validation
- Report: [Pass 187 D1 schema ownership and integration conflict matrix](../reports/2026-12-03-pass187-d1-schema-ownership-conflict-matrix.md)
- Exact-head candidate CI historical successes are enumerated in the report; none establish integrated current-base qualification.
- Six PRs #111/#112/#114/#125/#188/#218: 0 formal review submissions each.
- Tests this pass: NOT RUN; read-only GitHub source inspection.
- No migration, code, secrets, D1 writes, dispatch, provider call, deployment, merge or production mutation.
- New dependencies: 0.

## Next
Port only the selected D1 schema/source/test slice onto a clean branch from the current default SHA. Keep all authority flags false and no live dispatch. Zizmor HIGH/controller activation remains a separate gate.
