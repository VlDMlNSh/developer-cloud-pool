# PASS391 — GitHub Actions workflow_run.path compatibility repair

Date: 2026-12-28
Status: VERIFIED (source contract fix and exact-head CI); NOT QUALIFIED (live owner controller / hosted D1 / dispatch).

## Scope and frozen target

- Cloud Pool canonical `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- D1 implementation PR #288: `integration/pass386-d1-proof-rebase-canonical-2026-12-27`, exact tested head `17fe443cd7e2e5c1473b00961e11bf2b329d04ed`; base `Основной` at canonical SHA above.
- Docs continuation branch: `docs/pass372-current-runtime-and-persistent-host-audit-2026-12-27`; PR #283 remains OPEN/DRAFT/UNMERGED.
- MediaHub canonical `main`: `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`; MediaHub PR #767 remains OPEN/DRAFT/UNMERGED.
- Controlling admission contract: Cloud Pool Issue #96, OPEN.

Target scope: repair one fail-closed false-negative in the GitHub REST workflow-run metadata check and add focused regression coverage. No controller, dispatch, hosted D1, provider, or deployment behavior was enabled.

## Finding

The API collector in `scripts/owner-next-api-envelope.mjs` expected `workflowRun.path` to equal `.github/workflows/next-event-controller.yml@Основной`.

Read-only GitHub REST observations from current repository runs returned the plain workflow path instead:
- Cloud Pool run [52160561755](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52160561755): `.github/workflows/pool-contract-validation.yml`.
- MediaHub run [52163744057](https://github.com/VlDMlNSh/mediahub-os/actions/runs/52163744057): `.github/workflows/gemini-batch-dispatch-controller.yml`.
- Cloud Pool canonical heartbeat run [52247233380](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52247233380): `.github/workflows/pool-supervisor.yml`.

This mismatch would reject a legitimate Issue #96 controller run before attestation could complete. It was a functional blocker, not a bypass: the condition failed closed.

## Implementation

- Updated `scripts/owner-next-api-envelope.mjs` to accept exactly two pinned forms for the one expected workflow: the observed plain path, or the documented default-branch-suffixed form `<path>@Основной`.
- Any other suffix/branch remains rejected. No caller-supplied workflow path, ref, workflow ID, or arbitrary branch was introduced.
- Added `proofs/d1-ledger/test/owner-next-api-envelope.test.ts` with three tests: current plain-path success through envelope verification, default-branch suffix compatibility, and untrusted-branch rejection.
- Reuse First: existing GitHub REST collector, Cloudflare Workers D1/Vitest harness, pinned `@cloudflare/vitest-plugin@1.4.7` and `vitest@4.1.12`; no new dependency.

## Exact-head CI

Both workflows ran on exact PR #288 head `17fe443cd7e2e5c1473b00961e11bf2b329d04ed`:

- [Isolated D1 Ledger Proof — run 52324333821](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52324333821): SUCCESS. Node 24.9.0; `npm ci`; `npm run check`; offline pinned zizmor 1.33.1 completed successfully with no findings; 11/11 test files and 162/162 tests passed. New path regression suite: 3/3.
- [Pool Contract Validation — run 52324333764](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52324333764): SUCCESS. Dispatch-disabled assertion, workflow YAML parsing and pool security contract validation completed successfully. Optional Chrome lifecycle job 161826799104 was SKIPPED and is not runtime/worker proof.

GitHub read-back confirms branch head `17fe443cd7e2e5c1473b00961e11bf2b329d04ed`, PR #288 OPEN/DRAFT/UNMERGED, mergeable=true, formal reviews 0.

## Governance and qualification boundary

- Active ruleset #26550182 targets exactly `refs/heads/Основной`; enforcement active; deletion and non-fast-forward restrictions, PR requirement, thread-resolution requirement, and no bypass actors were read back.
- Ruleset requires zero approving reviews. Formal PR reviews remain 0. Per owner Issue #96 comment #6974279341, independent/external review is deferred until Cloud Pool can run its own bounded review workflow. CI and source checks are not independent review.
- The canonical Cloud Pool tree does not yet contain `.github/workflows/next-event-controller.yml`. Issue #96 remains OPEN / PLANNED as the only intended owner-only /next control surface.
- D1 remains local synthetic proof only. No hosted D1 binding/database, live webhook event, GitHub App runtime identity, trusted runtime clock/authenticator, provider route, sender, result collector, or runner execution was qualified.
- Existing MediaHub receiver PR #767 is still unmerged and unconfigured; the cross-repository Cloud Pool sender is absent.
- All code paths remain non-dispatching: `dispatch=false`, `executionAuthorized=false`.

No secrets or credential values were read. No provider calls, live dispatch, hosted D1 writes/migrations, deployment, merge, or production mutation occurred. Gemini child assignments: NOT RUN because the approved Cloud Pool controller and all sender/admission gates are not qualified.

## Metrics

- Changed source files: 1.
- Added regression test files: 1.
- New regression tests: 3.
- Exact-head tests: 162 PASS / 0 FAIL across 11 files.
- Exact-head workflow runs: 2 SUCCESS.
- Third-party dependency changes: 0.
- Actual elapsed time: not instrumented.
- Contour A progress: this closes one API metadata compatibility blocker only; no acceptance credit for a running pool.
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.

## Next critical path

Implement the trusted default-branch Issue #96 controller wrapper using the verified API collector and local admission contract, but keep durable hosted writes and child dispatch disabled until hosted D1/free-tier entitlement, event provenance, runtime identity/clock, lease/fencing/recovery and review gates are qualified. Then connect the signed Gemini receiver and persist reconciled run/job/artifact digests. All executor work remains on GitHub-hosted ephemeral runners.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
