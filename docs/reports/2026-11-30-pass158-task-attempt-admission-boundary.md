# Pass 158 — task/attempt admission boundary trace

Date: 2026-11-30
Status: VERIFIED (source-level trace); production composition NOT VERIFIED; Contour A BLOCKED / NOT ACCEPTED.

## Target and scope
- Default branch: Основной
- Frozen target SHA: 34e8c055d20874966382a9de1b0c4ed341a667d2
- Documentation branch: docs/pass158-task-attempt-admission-boundary-2026-11-30, created from the exact target SHA.
- Contour A only. Read-only source and integration-boundary trace; no runtime, migration, workflow, secret, provider, D1, dispatch, deployment or production mutation.

## Reconciled PR / CI state
- PR #188 owner-event controller stack: OPEN / DRAFT / UNMERGED. Pass 157 records branch head 2d82028b7600bbeb88f96b36461e5584f7172dd5 and successful D1/Pool Contract runs 46497763568 / 46497763619 on that tested stack. No formal review recorded in the latest audit.
- PR #208 backend-admission composition: OPEN / DRAFT / UNMERGED; API head edf2a0ebb1b571592981feb3e95d2d390c3c7b0f; stacked on PR #188 feature branch. Exact-head Pool Contract Validation run 46498085565, job 142128305793, SUCCESS. Formal reviews: 0. Current PR API reports mergeable=false; do not promote.
- PR #209/210 are documentation-only Pass 156/157 records; neither supplies production wiring or independent review.
- Default branch HEAD remains 34e8c055d20874966382a9de1b0c4ed341a667d. Branch API reports protected=false; Pass 157 observed active ruleset ID 26550182 with PR required, no bypass actors, thread resolution required, zero mandatory approvals. Ruleset details must be re-read before any merge; zero required approvals is not independent review.

## Traced lifecycle and trust boundary
1. scripts/owner-next-controller.mjs collects and verifies the owner-authored GitHub issue-comment envelope. It emits only read-only source evidence; it does not create a task/attempt or carry a qualified backend identity.
2. scripts/controller-backend-admission.mjs (PR #208) composes the backend policy and Ed25519 verifier. It requires injected trusted-time and attestation-source callbacks; the production keyring is empty. It is a pure deny-only composition, not a production adapter/callsite.
3. proofs/d1-ledger/src/admit-qualified-task.mjs atomically consumes an approval, binds the qualified route, creates/reuses a prepared attempt, writes outbox/admission/receipt, and returns ADMITTED_QUEUED with dispatch/execution false.
4. proofs/d1-ledger/src/acquire-attempt-lease.mjs separately authenticates executor principal, reads current task/attempt on primary, checks pending/prepared state, increments fencing generation and writes the lease; it also returns dispatch/execution false.
5. scripts/pool-supervisor.mjs is heartbeat-only and permanently rejects legacy label-driven dispatch when the dispatch flag is enabled. No production caller composes steps 1–4 or launches an executor.

## Concrete integration gaps
- No trusted production callsite invokes evaluateControllerBackendAdmission.
- No production controller-owned trusted clock or backend-attestation fetch adapter is instantiated. The injected callbacks are only test contracts.
- Canonical task identity v2 binds repository, issue, target SHA, profile and executor ID; it does not bind backend ID.
- Migration 0012 admission and commit-receipt rows bind executor ID and route qualification, but do not persist backend ID, host ID, runtime digest, isolation class or backend-attestation digest as immutable admission identity.
- acquireAttemptLease accepts a separately supplied executor identity and authenticator; it does not receive or verify the Pass 155 backend-admission result or durable backend-attestation evidence.
- Therefore a composition that simply calls Pass 155 before or after lease acquisition would not establish an immutable backend-to-task/attempt binding. A gate result held only in process memory could be swapped or become stale between admission and lease acquisition.
- The lease adapter trustedClock contract is synchronous, whereas Pass 155 readTrustedTime callback is awaited. The integration must normalize the clock interface explicitly and sample at the correct point; do not pass an async function into a synchronous contract.

## Required design before implementation
Freeze the exact binding tuple and its persistence semantics before changing code:

taskKey + attemptId + executorId + backendId + hostId + profileId + runtimeDigest + isolationClass + attestationDigest + validUntil + attestorKeyId + admissionId + leaseGeneration

Required ordering:
1. Verify owner event and construct immutable task/attempt identity.
2. Resolve a trusted controller-owned backend record and trusted time; verify signature, backend ID, host, profile, runtime digest, required isolation capabilities, freshness and revocation.
3. Atomically persist the verified backend identity/digest and expiry bound to the exact task/attempt/admission; database constraints must prevent substitution or mutation.
4. Acquire lease using the same persisted binding and executor principal; recheck attestation expiry/revocation policy and monotonic fencing generation before returning an eligible result.
5. Only after independent review and runtime qualification may a separate worker-claim/execution authority consume the durable receipt. This pass does not design or enable that authority.

Failure modes must deny: missing/unknown key, expired/revoked/stale attestation, backend/host/profile mismatch, digest mismatch, task/attempt substitution, lease-generation mismatch, stale worker, clock rollback/unavailable source, ambiguous D1 commit, missing primary readback, and any dispatch flag other than false.

## Reuse First
No new dependency/runtime selected. Reuse the existing Node built-in Ed25519 verifier, pure backend policy, canonical task identity, D1 append-only admission/receipt and lease-fencing adapter. Do not add another queue, gateway, signature library or scheduler before the immutable backend-binding gap is solved. A schema migration is likely required; it must be additive/forward-only with migration replay and frozen historical-upgrade tests.

## Verification / metrics
- Source read-back: VERIFIED for owner controller, Pass 155 composition, task identity, admission adapter, lease adapter, migration 0012/0014, supervisor.
- Exact-head Pool Contract Validation for PR #208: run 46498085565 SUCCESS.
- Local tests in this pass: NOT RUN (read-only audit).
- Source-level independent review: completed by this pass only; external/independent security review NOT RUN.
- Secrets read: 0; provider calls: 0; dispatches: 0; executor launches: 0; hosted D1 writes: 0; deployments/merges: 0; paid resources: 0.
- Actual elapsed time: not instrumented. No hours claimed.

## Disposition / next
Pass 158: VERIFIED as a source-level lifecycle and trust-boundary trace. No code change is appropriate until the durable backend identity schema and trusted controller-owned adapter ownership are specified.

Next: create a narrow additive D1 migration and adapter contract that binds the attested backend identity/digest/expiry to admission + attempt, then add adversarial substitution/revocation/expiry/replay tests. Keep dispatch and execution authorization false; do not provision production trust keys or launch workers.

Contour A: BLOCKED / NOT ACCEPTED. Contour B: DEFERRED.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
