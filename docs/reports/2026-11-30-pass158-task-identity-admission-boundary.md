# Pass 158 — task identity and executor admission boundary (2026-11-30)

## Status
**VERIFIED (read-only source-boundary audit); trusted task/attempt integration NOT VERIFIED; Contour A BLOCKED / NOT ACCEPTED.**

## Target and scope
- Canonical default branch: `Основной`, HEAD `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Documentation branch: `docs/pass157-controller-admission-wiring-audit-2026-11-30`, based on that exact default HEAD.
- Pass 158 is limited to locating the first safe integration boundary between owner-originated /next evidence, task/attempt identity and executor backend admission.
- No code changes, dispatch, executor launch, hosted D1 writes, secrets, provider calls, deployment, merge or production mutation.

## Evidence read back

### Owner /next collector
- `scripts/owner-next-controller.mjs` blob `67586b5bbfe948e4cdb3a714529494c77dd57182`.
- `scripts/owner-next-api-envelope.mjs` blob `ffe88af1f6edfc08255c49a641b5811afc66d882`.
- `proofs/d1-ledger/src/owner-next-envelope.mjs` blob `594ef6611f1bc53d0deb4fa1ccd0c6ec077ff55a`.
- The collector validates repository/owner/comment/run/workflow provenance and produces a digest-bound owner event envelope. Its fixed policy explicitly retains `dispatch=false` and `executionAuthorized=false`.
- This envelope describes an authenticated owner-originated `/next` event. It does not construct a qualified executor task or prove a backend identity.

### Backend admission composition
- PR #208: https://github.com/VlDMlNSh/developer-cloud-pool/pull/208
- Current PR head observed: `edf2a0ebb1b571592981feb3e95d2d390c3c7b0f`; stacked base branch `feat/pass124-readonly-owner-next-controller-2026-11-28` at `7be5d093521fe24105621fa696392b868e690af1`.
- Exact-head Pool Contract Validation run `46498085565`, job `142128305793`: SUCCESS. Combined commit-status contexts were empty; the named Actions run is the positive CI evidence.
- Formal PR reviews: 0; inline review threads: 0.
- Pass 155 module `scripts/controller-backend-admission.mjs` (per Pass 155 report) validates a backend-admission request, obtains trusted time and attestation through injected adapters, verifies using the controller-owned Ed25519 verifier and returns frozen deny-only evidence.
- No production callsite instantiates those adapters or invokes this composition from the owner controller / D1 admission lifecycle. The production attestor keyring remains intentionally empty.

### D1 lifecycle / executor qualification
- Issue #172: https://github.com/VlDMlNSh/developer-cloud-pool/issues/172 — `PLANNED / NOT IMPLEMENTED / NOT QUALIFIED`.
- It requires task-scoped isolation, durable task/attempt state, expiring leases, fencing, checkpoint/recovery and fault injection. Those lifecycle requirements do not establish that the current owner-event collector already owns a validated task/backend identity.
- No approved executor host is established by this pass. Do not treat CI/Docker smoke as a qualified untrusted-code sandbox.

## Architectural disposition

The safe order is:

1. Authenticate and validate the owner-originated event (existing owner /next collector).
2. A separate trusted task-intake/controller layer constructs an immutable task and attempt identity, including an explicitly selected backend/profile and target SHA. Those values must be controller-owned and policy-validated, not copied from task or agent supplied claims.
3. Before durable lease admission or executor launch, the trusted controller samples an authenticated clock and retrieves the backend attestation from a controller-owned source.
4. Invoke the Pass 155 backend-admission composition with only those controller-owned adapters.
5. Persist the admission decision and its provenance alongside the lease/fencing generation. Missing, stale, revoked, mismatched or untrusted evidence denies admission.
6. Keep dispatch/execution disabled until approved trust material, host/runtime qualification, security review and governance are all satisfied.

The current repository evidence does not yet identify a live task-intake constructor that satisfies step 2 in the owner /next path. Therefore no adapter or callsite was added. Adding a fake backendId, trusting task-supplied identity, or placing backend admission inside the issue-comment collector would weaken the trust boundary.

## Reuse First
Reuse existing owner-event envelope, D1 ledger proof, backend policy and Ed25519 verifier. No new component or dependency is justified until the immutable task/attempt constructor and its lifecycle are identified. Node built-ins and the repository's current Workers/Vitest proof stack remain the preferred test surface.

## Metrics
| Metric | Result |
|---|---|
| Default target SHA | `34e8c055d20874966382a9de1b0c4ed341a667d2` |
| Source files changed | 0 |
| Documentation files added | 2 plus Context Window update |
| Exact-head CI observed | PR #208 Pool Contract run `46498085565` SUCCESS |
| Tests executed in Pass 158 | NOT RUN (read-only audit) |
| Secret/private key reads | 0 |
| Provider calls / dispatches / executor launches | 0 |
| Hosted D1 writes / deployments / merges | 0 |
| Paid resources / new dependencies | 0 |
| Actual engineering time | NOT MEASURED |

## Next bounded step
Inspect the D1 proof package and Issue #140/172 lifecycle contract to identify whether a controller-owned immutable task/attempt constructor already exists outside the owner-event collector. If one exists, add a deny-only integration at the pre-lease boundary with negative tests for identity substitution, unavailable trusted time/source, empty keyring and admission ordering. If it does not exist, implement the minimal task/attempt constructor as a separate pure controller boundary first. Do not dispatch or execute.

Contour A: **BLOCKED / NOT ACCEPTED**. Contour B: **DEFERRED**.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
