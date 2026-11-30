# Pass 159 — bind attestation key validity to the lease trusted-time sample (2026-11-30)

## Target and scope
- Parent PR: #214, branch `feat/pass158-d1-lease-backend-attestation-rebased-2026-11-30`.
- Parent base: PR #188 working head `15c9a421ff096dbdcae46535ee9aef5733889664`.
- Parent code head before this pass: `e28ebb4efbe2a9b13a5c4eb8d7a62531a1a8ec1b`.
- Pass 159 target commit: `0f7402e67960ab0ad3aa8e2611a6af7d6849268c`.
- Scope: one security-contract correction in D1 lease admission and one deterministic regression test. No migration, controller activation, dispatch, provider or production changes.

## Reuse First
- Reuse the existing `evaluateExecutorBackendAdmission` policy and Ed25519 verifier from Pass 154.
- No new dependency or crypto implementation. The existing controller-supplied verifier remains the trust boundary.

## Finding
The Pass 158 lease adapter sampled trusted time and used it for attestation freshness, but called `authority.verifyBackendAttestation(record)` without forwarding that exact sample. The signature verifier enforces key `notBefore`, `notAfter`, and `revokedAt` against its own captured `trustedNow`; without an explicit argument, the D1 adapter could not guarantee that key lifecycle validation used the same trusted-time instant as the lease policy. This was an interface-level time-provenance gap, not evidence that a production key was active.

## Change
- Wrap the verifier callback so it receives `(record, trustedNowMs)`, where `trustedNowMs` is the exact single sample returned by the injected trusted clock and already passed to admission policy.
- Add a Workers-runtime D1 test that captures the verifier's second argument and asserts it equals `NOW * 1000`; the test also asserts lease success remains non-dispatching and non-authorizing.
- Existing deny-before-write, identity binding, time rollback, ambiguous-write recovery and concurrency cases remain unchanged.
- New dependencies: 0.

## Immutable evidence
- Lease adapter blob: `d84d38f858ee73637ef2d1571dc381e336f8f557`.
- Lease test blob: `6e7e010d244b8b7fa71ffa0cff1ab793c1074d1d`.
- Pass 159 commit: `0f7402e67960ab0ad3aa8e2611a6af7d6849268c`.
- Branch ref read-back returned the exact Pass 159 commit above.
- Parent PR #214 metadata had not yet refreshed its reported head at the last API read; its branch ref is authoritative for this write and must be re-read before treating PR CI as attached to the new head.

## Verification
- Source and test files were fetched back from the exact branch after the writes; both expected changes are present and blob SHAs match above.
- Local execution: NOT RUN (no local repository runtime exposed in this pass).
- GitHub Actions exact-head CI for Pass 159: NOT VERIFIED / pending. D1 workflow `d1-ledger-proof-validation.yml` is configured for pull requests targeting `Основной` or `feat/pass124-readonly-owner-next-controller-2026-11-28` and paths under `proofs/d1-ledger/**`; confirm that a run is attached to exact commit `0f7402e...` before marking tests passed.
- No source-level claim is made that this pass has passed tests.

## Safety and governance
- Production attestor keyring remains empty; no production key provisioning or owner trust ceremony.
- Callback ownership still requires a future controller-owned production composition. This change ensures consistent time input; it does not prove the callback is trustworthy.
- `dispatch=false` and `executionAuthorized=false` remain enforced.
- No secrets read, provider/model calls, dispatches, executor launches, hosted D1 writes, deployments, merges or paid resources.
- PR #214 remains DRAFT / UNMERGED. Independent review NOT RUN. Contour A BLOCKED / NOT ACCEPTED; Contour B DEFERRED.
- Engineering time: NOT MEASURED.

## Next
1. Verify PR #214 head equals `0f7402e...` and inspect exact-head D1 workflow run/log.
2. If CI passes, request independent review of the complete stacked admission path; do not mark the lease adapter production-qualified.
3. Implement controller-owned composition that injects the real controller keyring, authenticated attestation source, principal mapping and one trusted clock sample. Keep dispatch disabled.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
