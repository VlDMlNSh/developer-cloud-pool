# Pass 157 — controller admission wiring and exact-head evidence audit

Date: 2026-11-30
Status: **VERIFIED (read-only audit); implementation wiring NOT VERIFIED; Contour A BLOCKED / NOT ACCEPTED.**

## Objective and scope

Perform one bounded, read-only integration audit after Pass 155/156. Reconcile default HEAD, the controller/admission PR chain, exact-head CI, repository ruleset, and the executor lifecycle issue. No code/runtime mutation, workflow dispatch, secret access, provider call, executor launch, merge, or deployment.

## Target and repository evidence

- Repository: https://github.com/VlDMlNSh/developer-cloud-pool
- Default branch: `Основной`
- Target/default HEAD at audit: `34e8c055d20874966382a9de1b0c4ed341a667d2` (GitHub branch API, commit dated 2026-11-30T18:07:13Z).
- Default branch latest commit is a signed revert removing an unintended direct-to-default test commit. No new changes were made to the default branch.
- Working documentation branch: `docs/pass157-controller-admission-wiring-audit-2026-11-30`, created from the exact default HEAD above.
- Repository metadata: public; connected GitHub principal reports admin/maintain/push/pull/triage true. This does not bypass repository rules.

## Pass 155 implementation and CI reconciliation

PR #208, `feat(controller): add read-only backend admission composition`:
- Current PR API head: `edf2a0ebb1b571592981feb3e95d2d390c3c7b0f`.
- Base: `feat/pass124-readonly-owner-next-controller-2026-11-28` at `7be5d093521fe24105621fa696392b868e690af1`; this is a stacked feature PR, not a direct default-branch PR.
- PR remains OPEN / DRAFT / UNMERGED; no formal reviews and no inline review threads.
- PR body records code/test/workflow head `14c966eba315b05ec3603d7006b3bc2782cdf2cd`, Pool Contract Validation run `46497708182`, job `142126969194`, SUCCESS. Job steps report workflow YAML parse, pool security contracts, advisory zizmor scan, read-only sandbox capability probe and Docker boundary smoke all successful.
- **Exact-head caveat:** current PR API head `edf2a0e...` differs from the code/test/workflow SHA `14c966e...` cited by the PR body. The available workflow-run query was performed for `14c966e...`, not current PR head `edf2a0e...`. Therefore CI for the current PR head is **NOT VERIFIED**. Combined commit status for `14c966e...` is empty; that does not negate the named successful Actions run, but does not supply an exact-head status context.
- Pass 155 source was read back: `scripts/controller-backend-admission.mjs` composes request validation, injected trusted-time and backend-attestation adapters, Ed25519 verifier and executor admission policy. It returns a frozen read-only deny-only result with `dispatch=false` and `executionAuthorized=false`.
- The production attestor keyring is intentionally empty. This correctly denies all real attestations until an out-of-band owner-approved public key is installed through reviewed controller-owned configuration.
- Six tests exist and were reported successful in the named run. No local test run was performed in this audit.

## Critical integration finding

The Pass 155 module is **not wired into the existing owner /next controller**:
- `scripts/owner-next-controller.mjs` on the Pass 124 controller branch was read back. It collects an owner-originated GitHub issue-comment envelope and emits read-only outputs. It does not import or call `evaluateControllerBackendAdmission`.
- The issue-comment envelope has no qualified executor `backendId` / task admission context at this stage. Adding the backend gate directly to this event collector would conflate source-event authentication with executor backend admission and would be an incorrect trust-boundary composition.
- The Pass 155 function accepts adapter callbacks as parameters; its documentation says they must be controller-owned, but no production callsite currently proves that ownership. Do not mistake injected test callbacks for a trusted production adapter.
- The appropriate next integration point is after the controller has constructed an immutable, validated task/attempt request containing the approved backend identity, and before durable lease admission or executor launch. At that point the controller must supply only its own trusted-time and attestation-source adapters. The empty keyring must continue to deny until approved trust material exists.
- Issue #172 explicitly requires a no-secret/no-provider-call sandbox smoke, task-scoped isolation, lease/fencing/recovery and fault injection. It remains PLANNED / NOT IMPLEMENTED / NOT QUALIFIED.

## Governance and related work

- Active repository ruleset: ID `26550182`, name `Основной — verified`, enforcement active, target `refs/heads/Основной`.
- Rules: deletion and non-fast-forward prohibited; PR required; zero required approving reviews; stale reviews dismissed; review-thread resolution required; no bypass actors; current principal cannot bypass. Zero required approvals is not independent review evidence.
- PR #188 remains OPEN / DRAFT / UNMERGED and is a large stacked controller/D1 integration (167 files; 417 commits per latest context record). It has no formal reviews recorded in the previous read-back; revalidation is required before any promotion.
- PR #209 records Pass 156 delegation/readiness documentation, OPEN / DRAFT / UNMERGED, no formal reviews. Owner delegation supports bounded non-production engineering and draft PR/CI iteration; it does not override governance, secrets boundaries, production authorization or platform permissions.
- MediaHub Issue #301 remains open and states that its documentary schemas/queue do not constitute a live scheduler or dispatch system. MediaHub PR #437 is closed; PR #441 remains open but stale. These are not Cloud Pool Contour A acceptance evidence.

## Reuse First

No new runtime component was selected in this pass. The existing repository-native pure admission policy, Ed25519 verifier, controller composition and D1 lease proof are reused as the current implementation lineage. Introducing another gateway, queue, signature library or sandbox runtime before the existing integration gap is resolved would add surface area without closing the trust boundary. No external dependency was added.

## Metrics and execution ledger

| Item | Result |
|---|---|
| Scope | Read-only integration/governance audit |
| Target SHA | `34e8c055d20874966382a9de1b0c4ed341a667d2` |
| Files changed on default branch | 0 |
| Secret values read | 0 |
| Provider calls / dispatches | 0 |
| Executor launches | 0 |
| D1 writes | 0 |
| Deployments / merges | 0 |
| Tests executed in this pass | NOT RUN (audit only) |
| Historical named CI | SUCCESS on `14c966e...`, not current PR head |
| Actual elapsed engineering time | Not instrumented; not claimed |
| Estimated remaining time | Not estimated; integration gates are unresolved |

## Disposition and next bounded step

**Pass 157: VERIFIED as a read-only audit.** No code implementation was made because the current owner-event controller does not yet possess a validated task/backend identity; wiring backend admission there would violate trust-boundary separation.

Next: reconcile the actual current head of PR #208 and its branch ancestry; then identify the first trusted controller-owned task/attempt constructor and durable D1 lease admission callsite. Implement a narrow composition there, with no production key provisioning, no dispatch and no executor launch. Add tests proving adapter ownership, immutable backend identity binding, fail-closed behavior for unavailable time/source/keyring, and ordering before lease/launch. Re-run exact-head CI and independent review before promotion.

Contour A: **BLOCKED / NOT ACCEPTED**. Contour B: **DEFERRED**.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
