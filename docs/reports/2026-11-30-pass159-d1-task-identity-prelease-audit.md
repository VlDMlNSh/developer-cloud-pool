# Pass 159 — D1 task identity and pre-lease admission source audit (2026-11-30)

## Status
**VERIFIED — source audit and Pass 158 correction. Backend-attestation-to-executor binding NOT VERIFIED. Contour A BLOCKED / NOT ACCEPTED.**

## Target / scope
- Default branch `Основной` observed at `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Active implementation lineage is on PR #188 branch `feat/pass124-readonly-owner-next-controller-2026-11-28`, whose current PR API head was observed as `15c9a421ff096dbdcae46535ee9aef5733889664` (not default-branch code).
- Pass 159 corrects Pass 158's mistaken claim that no task identity constructor exists, and locates the precise pre-lease gap. No runtime code changes.

## Reuse First / files inspected
The existing D1 proof package on the PR #188 feature branch already contains the task and attempt identity path; reuse it rather than creating a second constructor or ledger.

| File | Blob | Finding |
|---|---|---|
| `proofs/d1-ledger/src/task-identity.mjs` | `6c7b50a9aa18a461ff05926d076333ad52023f83` | `canonicalTaskIdentity` v2 creates a fixed tuple from repositoryId, issueNumber, targetSha, profile and executorId; `canonicalTaskKey` hashes it with SHA-256. |
| `proofs/d1-ledger/src/admit-qualified-task.mjs` | `f4c788c1d5231cdce3a84d006b07407971ef6491` | Recomputes canonical task key from approval-bound repository/issue/target/profile/executor, rejects mismatch, atomically consumes approval and writes admission, prepared attempt, outbox binding and commit receipt. Readback checks the immutable task/attempt/route tuple. |
| `proofs/d1-ledger/src/acquire-attempt-lease.mjs` | `0b4798a8a0a38484682165ef8c5265807a04e27b` | Authenticates executor principal, binds principal executorId to task.executor_id, checks current attempt/prepared state, trusted clock and fencing generation, then acquires lease and verifies primary readback. |
| `proofs/d1-ledger/test/task-identity.test.ts` | `f0dbf7c1d810fadcdfc06c7194cec4565ba7b830` | Tests deterministic v2 identity, separation by executor/profile and malformed identity rejection. |
| `proofs/d1-ledger/test/lease-fencing.test.ts` | `e5d51bdac5171ceaafdda452e2e90a323c3be024` | Includes authenticated lease adapter tests for caller-time substitution, invalid/rollback/throwing trusted clock, principal binding and lease/fencing. |

## Corrected architecture finding

1. **Task identity constructor exists.** Pass 158's statement that the current repository did not identify a task/attempt constructor was incorrect. The D1 proof branch already defines canonical task identity v2 and admission constructs/reuses an immutable prepared attempt.
2. **It is not on the default branch.** These D1 files are part of the open PR #188 feature branch, not the observed default HEAD. Their local Workers-runtime tests do not mean the feature is deployed or accepted.
3. **The pre-lease point is precise.** `acquireAttemptLease` is the first adapter that changes task state from pending to leased and attempt state from prepared to running. Its safe extension point is after authenticated principal binding and primary task/attempt readback, but before trusted-time sampling and the conditional lease UPDATE.
4. **A trust-domain mapping is still missing.** D1 task identity stores `executorId`; Pass 155 Ed25519 attestation describes `backendId`, `hostId`, `profileId`, runtime digest, isolation and capabilities. The inspected lease adapter has no controller-owned mapping that proves which attested backend/host is represented by a given executorId, and no production-owned attestation-source callback. Treating caller-provided backendId/hostId as authoritative would be unsafe.
5. **Admission and lease are distinct gates.** D1 admission binds the executorId to the approved task and qualified route; lease auth binds an authenticated principal to that executorId. Neither alone proves that the current physical/runtime backend is the attested backend. Pass 155 verifier composition remains deny-only and not wired to this lease path.

## Decision
Do not create another task constructor. Do not add a fake backendId or trust task-supplied host identity. The next implementation must define an immutable, controller-owned mapping from authenticated executor principal to backendId/hostId/runtime identity, then call the existing Pass 155 admission verifier before lease mutation. The attestation lookup, trusted clock and identity mapping must be injected only by the trusted controller/runtime, never by the task payload. Negative tests must prove mismatch, missing source, empty keyring, revoked/expired attestation and adapter exceptions all deny before any lease write. Preserve `dispatch=false` and `executionAuthorized=false`.

## CI / governance
- PR #188 current head observed: `15c9a421ff096dbdcae46535ee9aef5733889664`; OPEN / DRAFT / UNMERGED. This is a stacked implementation branch; do not promote or merge on this audit.
- PR #188 formal review and independent security review remain NOT RUN / NOT VERIFIED in the latest evidence carried by the PR body. Exact current-head CI was not re-fetched in Pass 159; mark NOT VERIFIED rather than reusing old run IDs.
- Issue #140 requires a single current-base D1 admission/lease proof chain and explicitly forbids dispatch/hosted D1/secret/provider actions.
- Issue #172 remains PLANNED / NOT IMPLEMENTED / NOT QUALIFIED.

## Metrics / safety ledger
- Source files changed: 0.
- Docs added: report + checkpoint + Context Window update.
- Tests run in Pass 159: NOT RUN (read-only audit).
- Secret/private-key reads: 0; provider calls: 0; dispatches/executor launches: 0; hosted D1 writes: 0; deployments/merges: 0; paid resources/dependencies: 0.
- Actual engineering time: NOT MEASURED.
- No owner action required.

## Next bounded step
Implement the narrow executor-principal-to-attested-backend binding contract at the existing pre-lease boundary, without changing task identity v2 or D1 schema unless the contract proves it necessary. First specify which trusted runtime identity field binds executorId to backendId/hostId, then add deny-first adapter-composition tests. Keep the production keyring empty and dispatch/execution disabled.

Contour A: **BLOCKED / NOT ACCEPTED**. Contour B: **DEFERRED**.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
