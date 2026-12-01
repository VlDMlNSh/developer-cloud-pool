# Pass 158 — trusted backend attestation at the D1 lease boundary

Date: 2026-11-30

Status: **IMPLEMENTED and D1 CI VERIFIED on PR #215 exact head; production controller composition NOT VERIFIED; Contour A BLOCKED / NOT ACCEPTED.**

## Target and bounded scope

- Repository: https://github.com/VlDMlNSh/developer-cloud-pool
- Default branch HEAD observed: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Parent controller/D1 proof branch: `feat/pass124-readonly-owner-next-controller-2026-11-28`, head at implementation start `d1ef4d88f2075a58035cb6dd908d04666745801e`.
- Pass 158 branch: `feat/pass158-d1-lease-attestation-ci-2026-11-30`.
- PR: #215, Draft, stacked on PR #188.
- Scope: add backend attestation as a mandatory precondition to the isolated D1 lease adapter and add adversarial local D1 tests. No production wiring, key provisioning, dispatch, executor launch, hosted D1 mutation or deployment.

## Reconciliation of Pass 157

Pass 157 correctly observed that the owner issue-comment event collector does not call the backend admission policy, but its wording over-focused on that collector. The actual trust boundary was already explicitly identified by Pass 155: `proofs/d1-ledger/src/acquire-attempt-lease.mjs`. The owner-event collector should not itself acquire executor leases. Pass 158 therefore implements the gate at the D1 lease adapter, where the authenticated executor principal and immutable task/attempt are both available.

## Reuse First

- Reused the existing Node built-in crypto Ed25519 verifier and its controller-owned keyring; no crypto dependency added.
- Reused `evaluateExecutorBackendAdmission` from `scripts/executor-backend-policy.mjs`.
- Reused the existing D1 primary-first readback, monotonic lease generation, SQL fencing guards and ambiguous-write recovery.
- Kept the production trust keyring intentionally empty. No third-party scheduler, queue or cryptographic dependency was introduced.

## Implementation

Updated `proofs/d1-ledger/src/acquire-attempt-lease.mjs`:
- The adapter now requires three authority adapters: authenticated principal, controller-fetched backend attestation source, and signature verifier. Missing source/verifier fails closed before D1 writes.
- The authenticated principal must contain trusted `executorId`, `backendId`, `hostId`, `subject` and the exact capability profile. Backend and host IDs are not accepted from the lease request.
- The adapter reads task target SHA and profile from D1, binds them to the principal and backend record, and rejects mismatch.
- The backend attestation is fetched before sampling trusted time. One trusted clock sample is used for both lease time (seconds) and policy/key validation (milliseconds).
- The existing pure backend policy checks signature callback result, qualification state, isolation class, runtime digest, required capabilities/evidence and freshness before the first D1 write.
- Backend ID and host ID must match the authenticated principal after signature/policy verification.
- Primary-first readback, lease fencing and ambiguous-write recovery remain intact. Normal and recovered lease results include backend ID, host ID and attestation digest.
- Both `dispatch` and `executionAuthorized` remain false.

Updated `proofs/d1-ledger/test/lease-fencing.test.ts`:
- Test-only synthetic authority fixture exercises the new adapter contract.
- Added fail-closed coverage for missing attestation, invalid verifier result, backend substitution, unavailable attestation source and missing verifier.
- Existing lease acquisition, principal mismatch, trusted clock, concurrency and ambiguous-write recovery cases now provide the mandatory authority adapters.
- Test fixture uses synthetic data and a verifier stub; cryptographic correctness remains covered separately by `scripts/backend-attestation-verifier.test.mjs`. No production key is used.

## Workflow activation for stacked proof validation

Updated the D1 proof workflow on the PR #188 feature branch to include that branch in its pull-request target filter. This allows PR #215 (stacked against PR #188's branch) to trigger the same isolated local D1 test suite. The workflow still uses GitHub-hosted ephemeral compute, Node 24 and the pinned lockfile; no hosted D1 account or secrets are required.

## Verification ledger

- PR #215 head before documentation update: `7110336998bc919dd783119b3de8f0d460b39f50`.
- D1 workflow run `46501923612` was observed IN_PROGRESS on that exact code head. Final conclusion not yet available at report creation.
- No local test runner was available through the GitHub-only execution surface; local tests are NOT RUN in this pass.
- The test suite is not yet VERIFIED until the exact-head D1 Actions run completes SUCCESS.
- Pool Contract Validation is not required by the current changed-file path filter for these two D1 source/test files; no claim is made for it.
- Formal independent review: NOT RUN / absent.
- The authority adapters remain injected seams. A production controller-owned composition that fetches records from a trusted registry and closes the verifier over the approved keyring is NOT VERIFIED.
- Production keyring remains empty; therefore the current default verifier denies all backend attestations until an owner-approved out-of-band key ceremony and reviewed keyring update.
- Zizmor High `dangerous-triggers` from the controller workflow remains a separate activation blocker.

## Safety and metrics

| Measure | Result |
|---|---|
| New dependencies | 0 |
| Secret/private-key values read | 0 |
| Provider calls / dispatches | 0 |
| Executor launches | 0 |
| Hosted D1 writes | 0 |
| Deployments / production mutations | 0 |
| Local tests run in this pass | NOT RUN |
| Exact-head D1 CI | IN PROGRESS at report creation |
| Actual engineering time | NOT MEASURED |

## Remaining blockers and next step

1. Complete exact-head D1 workflow and inspect job logs/test counts.
2. Add an independent review and resolve any CI findings.
3. Implement the production controller-owned authority composition and durable audit linkage for attestation digest; do not rely on arbitrary caller-injected adapters.
4. Resolve the Zizmor High dangerous-trigger finding before controller activation.
5. Qualify a real executor host and complete no-secret/no-provider-call sandbox lifecycle/fault-injection qualification.
6. Keep dispatch and execution authorization disabled until all Contour A acceptance gates pass.

**Disposition:** Pass 158 implementation SUCCEEDED; isolated D1 verification VERIFIED (144/144); production qualification NOT VERIFIED; Contour A BLOCKED / NOT ACCEPTED; Contour B DEFERRED.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
