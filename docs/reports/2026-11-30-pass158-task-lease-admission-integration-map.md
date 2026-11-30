# Pass 158 — trusted task / lease integration map

Date: 2026-11-30
Status: **VERIFIED (repository/API and source audit); implementation NOT RUN; Contour A BLOCKED / NOT ACCEPTED.**

## Scope and target
- Repository: https://github.com/VlDMlNSh/developer-cloud-pool
- Default branch: `Основной`
- Target/default HEAD: `34e8c055d20874966382a9de1b0c4ed341a667d2`
- Working branch: `docs/pass158-task-lease-admission-integration-map-2026-11-30`, created from the exact target above.
- One bounded pass: locate the existing task/admission/lease proof and determine the correct controller integration seam. No code/runtime mutation, D1 writes, workflow dispatch, secrets, provider calls, executor launch, merge or deployment.

## Current controller and PR chain
- PR #188 (`feat/pass124-readonly-owner-next-controller-2026-11-28`) remains OPEN / DRAFT / UNMERGED; head `9efd9f494becd4980e2a7906321b3d56a90b6903`, base `Основной` at `565404f84b6b86afb4dc2d8fa939341f42df6eca`. It is a read-only owner /next controller and collector bridge, not the default-branch controller.
- PR #208 remains OPEN / DRAFT / UNMERGED; head `edf2a0ebb1b571592981feb3e95d2d390c3c7b0f`, base PR #188's feature branch at `7be5d093521fe24105621fa696392b868e690af1`. Exact-head Pool Contract Validation run `46498085565` completed SUCCESS on that SHA. Formal reviews: 0.
- PR #210 is the Pass 157 audit documentation PR, OPEN / DRAFT / UNMERGED, head `38d2f3a2ab7da77c3356b651ec6fee00054bbb47`, base default at `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- The latest Context Window content itself still claims last refresh 2026-11-08 and contains historical HEADs; primary refs and live PR metadata take precedence.

## Trusted task / lease evidence found
- PR #152 / branch `feat/pass27-atomic-admission-executor-v2-2026-11-19` contains the D1 atomic admission proof. Its migration 0012 binds approval, immutable task identity, executor identity, admission, outbox and commit receipt. The proof explicitly keeps dispatch disabled.
- PR #163 / branch `feat/pass35-authenticated-d1-lease-adapter-2026-11-20` adds a local authenticated-principal lease adapter seam (`src/acquire-attempt-lease.mjs`) using injected `authenticateExecutor`, task/attempt/executor binding, conditional lease update and primary-first readback. Its own documentation says the authenticator is injected and synthetic; it is not a production identity provider or trusted GitHub Actions context.
- PR #165 / branch `feat/pass36-issuer-bound-attempt-reconciliation-2026-11-21` adds issuer-bound indeterminate reconciliation evidence. It does not release a lease, retry, dispatch or authorize execution.
- The PR #163 description records migration 0014 SQL lease acquisition/renewal/fencing/terminal release/indeterminate quarantine guards and synthetic local Workers/D1 tests. It explicitly states the lease API is not wired into the admission adapter or executor; no hosted D1 or worker launch occurred.
- PR #188's read-only owner event collector accepts the exact owner-originated /next event and produces evidence. At this point it has no trusted immutable task/attempt identity or qualified backend identity.
- PR #208's `evaluateControllerBackendAdmission` is a deny-only composition accepting trusted-time and attestation-source callbacks. The source is not called by the owner event collector, and no production controller-owned adapter/callsite is evidenced.

## Correct integration seam
The safe seam is **after** controller-owned immutable task/attempt construction and validation, **before** D1 admission/lease acquisition and before any executor/outbox delivery.

Required order:
1. Verify source /next provenance and pin target SHA.
2. Construct immutable task + attempt envelope with task key, attempt ID, executor ID, backend ID, capability profile and target SHA; derive fields only from trusted controller policy, not user-controlled payload.
3. Validate and freeze that request; bind its digest/idempotency identity.
4. Run backend admission using controller-owned trusted-time and attestation-source adapters and the intentionally empty trust keyring (therefore deny until separately approved trust material exists).
5. Only a qualified ALLOW may be presented to the durable admission/lease boundary; current Pass 155 always returns dispatch=false/executionAuthorized=false, so no real ALLOW-to-dispatch path is available.
6. D1 lease acquisition must independently authenticate the executor principal and bind task/attempt/executor/generation; verify primary readback.
7. Only after separate governance/security gates may a future executor boundary consume a durable, fenced lease. This pass does not authorize that transition.

## Reuse First
Reuse existing repository-native D1 task identity v2, atomic admission proof, authenticated lease adapter seam, SQL fencing migrations, issuer-bound reconciliation proof, and Pass 155 backend verifier/composition. No new queue, DB, signature library, scheduler or dependency is justified until the integration contract is explicit and tests establish correct order. No external OSS dependency added.

## Gap matrix
| Boundary | Evidence | Status |
|---|---|---|
| Owner /next provenance collector | PR #188 | OPEN / NOT MERGED |
| Immutable task/admission D1 proof | PR #152 | OPEN / NOT MERGED; synthetic proof |
| Executor-authenticated lease seam | PR #163 | OPEN / NOT MERGED; injected authenticator |
| Lease SQL fencing | migration 0014 in PR #163 | Synthetic local proof |
| Indeterminate reconciliation | PR #165 | OPEN / NOT MERGED; evidence-only |
| Backend attestation verifier/composition | PR #208 | OPEN / NOT MERGED; exact-head CI SUCCESS |
| Controller-owned task constructor joining all above | No verified callsite found | NOT VERIFIED |
| Backend admission before durable lease and executor launch | No verified integrated path | NOT VERIFIED |
| Hosted D1, production identity/keyring, executor runtime | No evidence | NOT RUN |

## Metrics and governance
- Target SHA: `34e8c055d20874966382a9de1b0c4ed341a667d2`
- Files changed on default branch: 0
- Files changed on working branch: report, checkpoint and Context Window only
- Tests executed in this pass: NOT RUN (source/API integration audit)
- CI for this documentation-only branch: NOT RUN at report creation
- Secret values read: 0
- D1 writes / provider calls / dispatches / executor launches: 0
- Merges / deployments: 0
- Actual elapsed engineering time: not instrumented; not claimed
- Remaining hours: not estimated; requires end-to-end implementation and qualification baseline
- Active ruleset previously read as ID 26550182; PR required, no bypass actors, zero required approving reviews. Re-read before promotion. PR #188 formal reviews: 0.

## Disposition
Pass 158 is VERIFIED as a bounded source/API integration map only. It does not implement or qualify the integrated path. The previous response's "Pass 158" label was not backed by a GitHub report/checkpoint; this document now establishes the canonical Pass 158 record. Do not jump to Pass 159 implementation until the precise constructor and D1 adapter source files are fetched on the intended stacked base and a focused contract test can be added without mixing source-event identity and executor/backend identity.

Contour A: **BLOCKED / NOT ACCEPTED**. Contour B: **DEFERRED**.

Canonical MediaHub map (separate project): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
