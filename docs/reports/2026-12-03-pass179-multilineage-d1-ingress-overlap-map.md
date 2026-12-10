# PASS179 — multi-lineage D1 and owner /next ingress overlap map

Date: 2026-12-03
Status: source inventory and overlap map VERIFIED; integration NOT RUN; independent review NOT RUN.
Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.

## Frozen inputs and target

- Cloud Pool canonical default branch: Основной.
- Canonical HEAD read from GitHub: 34e8c055d20874966382a9de1b0c4ed341a667d2.
- Governing work item: Issue #140 — one current-base D1 admission / receipt / lease proof chain.
- Owner ingress contract: Issue #96 — exact owner-authored top-level /next on Issue #96; first executor is the CODE profile after free-route qualification. Gemini is optional supplementary capacity, not a launch dependency.
- Working documentation branch: docs/next-agent-pool-operating-model-2026-12-01; PR #219 was OPEN / DRAFT / UNMERGED at pre-pass HEAD fd77d10a67e704223fe58d2ec75214e275077582.
- This pass changes documentation only. No code, migration, workflow, branch protection, secrets, provider, hosted D1, dispatch, deployment or production state was changed.

## Executive finding

There are three incompatible / overlapping historical implementation lines, not one integrated controller:

1. PR #111 / PR #188 both introduce proofs/d1-ledger, but their migration 0001 fixes different executor profiles: legacy dsh-headless-probe versus CODE jarvis-code-sandbox-v1. Their same-path migration files and package ownership conflict. PR #188 additionally carries the longer CODE-oriented ledger lineage through migration 0018.
2. PR #114 / PR #125 implement a second local D1 admission package at proofs/d1-admission, with its own migration 0001, approval receipt, task table and legacy pool_task_outbox. PR #125 is stacked on #114 and binds the older DSH profile to GitHub Actions context. Importing it beside #188 would create competing admission/receipt/outbox authority.
3. PR #112 and PR #188 each define a separate issue_comment ingress workflow. PR #218 extends #188's lease/backend-attestation path. PR #221 contributes a clean-base, read-only paginated timeline client, but not yet a webhook-to-timeline correlation/admission implementation.

The only defensible integration direction is one clean branch from current canonical HEAD, with one CODE-profile proofs/d1-ledger schema lineage, one owner ingress contract, one durable receipt/idempotency authority, one task delivery outbox, and one lease/fencing authority. Do not merge the old PR stacks independently.

## PR lineage and disposition

| PR | Head / base | Scope observed | CI / reviews | Disposition |
|---|---|---|---|---|
| #111 | 687196738782432797bf394f1342cb9df19f478f; 4 ahead / 16 behind canonical | 20 files; D1 ledger schema 0001–0006; legacy DSH profile | Exact-head workflow + D1 checks SUCCESS; 0 reviews | Do not merge as a second ledger baseline. Its migration 0001 is incompatible with CODE profile in #188. Review unique lease-guard behavior only; #188 migration 0014 already adds broader D1 lease/fencing guards. |
| #112 | c9a4c0ab2001f01a09632795283071c521e1c99d; 3 ahead / 16 behind | 3 files; separate read-only issue_comment controller workflow/script/tests | Contract/syntax SUCCESS; event-admission job SKIPPED on PR runs; 0 reviews | Historical ingress prototype only. Do not activate beside #188. |
| #114 | ab9461eb84b14fe230918391d5212f19ca25592c; 36 ahead / 16 behind | 17 files; separate proofs/d1-admission local package and migration 0001 | Exact-head checks SUCCESS; 0 reviews; PR API reports mergeable=false | Do not merge as a second admission store. Salvage only explicitly reviewed invariants/tests into the canonical ledger. |
| #125 | 69398d497c8e9be3e9fe7241e4dc6d3bc2e4c973; stacked on #114; 57 ahead / 16 behind canonical | 9 files; modifies #114 package and adds GitHub Actions context adapter/workflows; fixed profile remains DSH | Exact-head checks SUCCESS; 0 reviews | Stacked extension of #114, not an independent current-base candidate. Do not combine with #188's CODE event/receipt path. |
| #188 | 78d9c64ef515e5e36520578028014414daa54fb4; 437 ahead / 2 behind canonical; compare status DIVERGED | 175 files; CODE-oriented local D1 ledger migrations 0001–0018; owner collector and issue_comment workflow | Exact-head Pool Contract + D1 checks SUCCESS; 0 reviews | Candidate source lineage only. Not current-base integrated; local-only and not deployed. High Zizmor trigger finding remains open. |
| #218 | cebf5091e377fddf5243e300c892f4dcafe85810; stacked on #188; 457 ahead / 2 behind canonical | 32 files; modifies #188 lease adapter/tests and backend policy/verifier; adds controller backend-admission and wave planner | Exact-head Pool Contract + D1 checks SUCCESS (D1 145/145 per recorded run); 0 reviews | Keep logically attached to #188 during reconciliation. No new D1 migration lineage; lease boundary is extended with backend attestation. Runtime execution/cancellation remains NOT VERIFIED. |
| #219 | fd77d10a67e704223fe58d2ec75214e275077582; based on canonical | Documentation operating model and Context Window | No exact-head workflow runs observed; 0 reviews | Documentation-only continuation branch. Not canonical until reviewed/merged. |
| #221 | 2d85fc25bf4ea1e4dcaae6505dcb7e3addc904e3; 5 ahead / 0 behind canonical | 5 files; read-only paginated Issue #96 timeline reader + tests | Exact-head Pool Contract SUCCESS; 0 reviews | Reuse as a bounded timeline-reader component candidate. It is not yet a label-event correlator, admission authority or D1 writer. |

## File and authority overlap

Exact changed-file intersections from GitHub's PR files API:

- PR #111 ↔ #188: 13 shared paths. These include the D1 proof README, package/lockfile, worker/test harness and migrations 0001–0005. Migration 0001 is demonstrably incompatible: #111 requires dsh-headless-probe; #188 requires jarvis-code-sandbox-v1. The two branches also use different migration-0006 filenames: #111 has a standalone running-requires-lease guard, while #188 uses 0006 for the attempt projection outbox. #188 migration 0014 contains database-enforced lease/fencing transitions. Treat #111 as a superseded incompatible baseline, not a source to merge wholesale.
- PR #114 ↔ #125: 5 shared paths inside proofs/d1-admission. #125 is explicitly stacked on #114 and modifies the same package/migration/test files; do not merge them as parallel independent PRs.
- PR #188 ↔ #218: 7 shared paths: .github/workflows/pool-contract-validation.yml, Context Window, proofs/d1-ledger/src/acquire-attempt-lease.mjs, lease-fencing tests, and backend verifier/policy source and tests. The #218 changes are layered modifications to #188, so the stacked chain must be reconciled as one unit.
- PR #188 ↔ #221 and PR #218 ↔ #221: the shared path is .github/workflows/pool-contract-validation.yml. CI workflow edits must be composed deliberately; taking either side wholesale can drop another candidate's validation steps/paths.
- PR #112 has a separate workflow path (.github/workflows/next-event-controller-readonly.yml) and script from #188's .github/workflows/next-event-controller.yml / scripts/owner-next-controller.mjs. They represent competing issue_comment ingress implementations even without identical filenames.
- PR #114 and #188 share only the Context Window path; their D1 package paths differ, but that does not make both schemas safe to deploy. They would create distinct admission stores and receipt/outbox models if both were integrated.

## Canonical D1 lineage candidate

The CODE-oriented candidate is PR #188's isolated proofs/d1-ledger lineage, extended by #218:

- Migrations 0001–0018 are located under a single proofs/d1-ledger/migrations directory in #188.
- The canonical task-level delivery path is pool_tasks + pool_task_delivery_outbox; migration 0016 blocks direct INSERT/UPDATE/DELETE on retired pool_task_claims and pool_task_outbox paths.
- Migration 0017 creates the append-only pool_source_comment_receipts table keyed by source comment ID and binds it to the existing consumed approval, task, prepared attempt, route qualification, task-ready outbox and admission commit receipt.
- Migration 0018 extends that same source-comment receipt with API-attestation fields; it does not create a second source receipt table.
- PR #218 changes the existing acquire-attempt-lease.mjs adapter to require backend attestation verification at the lease boundary. It adds no new D1 migration.
- PR #114/#125's pool_admission_receipts and pool_task_outbox are separate authority structures and must not be added beside this path. PR #111's DSH-profile schema is likewise incompatible.

Important verification caveat: PR #188's D1 README documents ordinary/staged migration coverage only through 0017, while migration 0018 exists. The Vitest config dynamically reads the full migrations directory, and the upgrade fixture applies TEST_MIGRATIONS.slice(10), which includes later files. However, the upgrade test's suite description still says “through migrations 0011–0015”; no explicit assertion for the 0018 API-attestation guard was identified in the inspected upgrade test. Thus execution of the migration file and its dedicated behavioral coverage must be distinguished. Add explicit 0018 success/negative tests and correct README/test descriptions in the clean integration branch before treating the full lineage as qualified.

Boundary: PR #188's README explicitly states this package is local-only, is not mounted in the product Worker/Hono console/production Supervisor/Worker workflows, uses synthetic rows, and its worker entrypoint is inert (404). It does not prove hosted D1 or a live executor.

## Owner ingress and Zizmor HIGH

- PR #112 and #188 use issue_comment.created; #188's workflow includes exact repository/Issue #96/non-PR//next/numeric owner/OWNER checks and read-only GitHub permissions, but Zizmor v1.33.1 still flags the trigger class as HIGH dangerous-triggers.
- The audit is invoked with --no-exit-codes; green Pool Contract CI means the workflow audit completed, not that the finding is cleared.
- Pass 157's design analysis correctly rejects a blind YAML swap to issues.labeled: the existing Node envelope, Workers verifier, D1 receipt schema and tests are versioned for issue_comment.created; the label proposal lacked a proven unique replay identity and would require a versioned envelope/receipt migration.
- PR #221's timeline reader now fetches all pages of the fixed Issue #96 timeline, validates page URLs/order/event fields, rejects conflicting duplicate event IDs, and returns a complete read-only snapshot with dispatch/execution authorization false. This is useful reusable input, but no function currently correlates one incoming issues.labeled webhook to exactly one timeline labeled event (actor, label, event ID/node ID and timestamp) and returns a single replay-safe source identity. No D1 v2 receipt migration or cross-runtime digest parity is present in #221.
- Therefore the HIGH finding is unresolved and the label-trigger replacement is NOT VERIFIED. Keep all controller execution paths inactive. Next security pass should prove a unique webhook↔timeline event correlation with adversarial zero/multiple/replay/stale cases, then define a versioned v2 Node/Workers/D1 contract. Do not suppress the finding or silently change Issue #96 semantics.

## Governance, CI and executors

- Ruleset #26550182 (Основной — verified) is ACTIVE, with no bypass actors; it blocks deletion and non-fast-forward updates and requires PRs/review-thread resolution. Its configured required approval count is 0, code-owner review is not required, and no required status contexts are configured. This is insufficient for independent acceptance by itself.
- Formal review count for PRs #111, #112, #114, #125, #188, #218, #219 and #221: 0 each.
- Exact-head GitHub checks were re-read for all eight PR heads. #111/#112/#114/#125/#188/#218/#221 show successful validation checks (with #112's event-admission job skipped); #219 has no exact-head check runs. These are isolated head checks, not an integrated current-base merge-result qualification.
- Default branch remains at 34e8c055d20874966382a9de1b0c4ed341a667d2. Default-branch .github/workflows/next-event-controller.yml and the D1 proof package paths are absent; no active owner controller or hosted D1 proof is established by these PRs.
- Gemini Agents 1–4: NOT RUN. The Cloud Pool default branch still lacks the approved Gemini dispatch controller; do not substitute MediaHub's controller. Claude Code: NOT RUN; Server 3 identity/capability/allowlist and free route are not verified here. No provider identities, quotas or secrets were inspected.

## Reuse First

- REUSE the existing pinned Cloudflare Workers Vitest/Miniflare D1 harness, Node built-in test tooling, PR #188 CODE migration lineage as the single local candidate, PR #218 backend-attestation extension, and PR #221 bounded timeline reader after its correlation gap is closed.
- RETIRE from integration the duplicate DSH-profile migration baseline (#111), separate D1 admission package (#114/#125), and duplicate read-only issue-comment controller (#112). Preserve them as historical evidence; port only individually justified invariants/tests.
- BUILD only missing integration seams: current-default port, unique label-event correlation/versioned receipt contract, explicit 0018 tests, merged CI workflow, controller-to-D1 composition and executor lifecycle. No new runtime dependency was required or adopted in this pass.

## Acceptance and next mission

This pass's deliverable is the verified lineage/overlap map and explicit integration disposition. It does not satisfy Issue #140's current-base implementation/acceptance criteria.

Next bounded pass: implement or prove a pure, fail-closed resolver that binds an incoming owner-only label event to exactly one authoritative Issue #96 timeline labeled event using the fixed repository/issue identity, sender ID, label identity, event ID/node ID and timestamp window. Require zero/multiple candidates, duplicate webhook delivery, stale timeline, mismatched actor/label and page truncation to deny. Keep it test-only/read-only; do not switch workflows or write D1 until the replay identity is proven and independently reviewed.

## Evidence references

- Issue #96: https://github.com/VlDMlNSh/developer-cloud-pool/issues/96
- Issue #140: https://github.com/VlDMlNSh/developer-cloud-pool/issues/140
- PR #111: https://github.com/VlDMlNSh/developer-cloud-pool/pull/111 · PR #112: https://github.com/VlDMlNSh/developer-cloud-pool/pull/112 · PR #114: https://github.com/VlDMlNSh/developer-cloud-pool/pull/114 · PR #125: https://github.com/VlDMlNSh/developer-cloud-pool/pull/125
- PR #188: https://github.com/VlDMlNSh/developer-cloud-pool/pull/188 · PR #218: https://github.com/VlDMlNSh/developer-cloud-pool/pull/218 · PR #219: https://github.com/VlDMlNSh/developer-cloud-pool/pull/219 · PR #221: https://github.com/VlDMlNSh/developer-cloud-pool/pull/221
- PR #188 Pool Contract run 46502758854: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46502758854 · PR #188 D1 run 46502758901: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46502758901
- PR #218 Pool Contract run 46755599790: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46755599790 · PR #218 D1 run 46755599779: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46755599779
- PR #221 Pool Contract run 46705817589: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46705817589
- Canonical MediaHub OS map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
