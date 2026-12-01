# Pass 161 — bind backend verifier to invocation-time trusted clock

Date: 2026-12-01
Repository: https://github.com/VlDMlNSh/developer-cloud-pool

## Target and scope
- Target branch: `feat/pass159-trusted-time-verifier-binding-2026-11-30`
- Immutable target SHA before changes: `ef9960f82e2bac5a0889f0de32235909dd71d1c7` (PR #217, Pass 159).
- Scope: correct the real Ed25519 verifier callback factory to consume the trusted clock sample supplied by the D1 lease adapter; add deterministic synthetic key-lifecycle tests; update the evidence trail.
- No migration, controller activation, key provisioning, live D1, dispatch, worker execution, provider calls, deployment or merge.

## Finding
Pass 159 forwards the D1 lease adapter's exact `trustedNowMs` sample as the second argument to `authority.verifyBackendAttestation`. The production factory `createTrustedBackendAttestationVerifier(trustedNow)` still captured time when the callback was constructed and returned a one-argument callback. A production composition using that factory could ignore the invocation-time sample and evaluate Ed25519 key `notBefore`, `notAfter` and `revokedAt` against stale time. The Pass 159 adapter test alone did not exercise the real verifier factory.

## Reuse First
- Reuse the existing Node built-in `node:crypto` Ed25519 verifier and canonical signing/digest implementation.
- Reuse the existing `verifyBackendAttestationSignature` and controller-owned keyring; no cryptographic implementation or external scheduler added.
- New dependencies: 0.

## Change
- Added `createBackendAttestationVerifier(keyRegistry)`, returning the explicit two-argument callback `(record, trustedNow) => verifyBackendAttestationSignature(...)`.
- Changed `createTrustedBackendAttestationVerifier()` to bind only the controller-owned trust root, not a timestamp; the trusted sample is consumed at callback invocation.
- Added deterministic synthetic test using a signed Ed25519 fixture and a bounded key-validity interval. The same callback accepts at `notBefore`, denies immediately before it, and denies at `notAfter`.
- Asserted the production callback has the two-argument contract and remains fail-closed with the intentionally empty production keyring.
- Existing D1 adapter invariants remain unchanged: `dispatch=false`, `executionAuthorized=false`.

## Verification
- Source/test changes were created against the immutable target SHA and are published atomically with this report/checkpoint/context update.
- Source and test blob SHA: `93bebebdb1c5e0feb70da3f264e440818a24073c`, `a8ced9171060ea0e4b51d473a8431e08f2169086`.
- Local tests: NOT RUN (no local repository checkout/runtime available in this pass).
- GitHub exact-head Pool Contract Validation: PENDING / NOT VERIFIED at report creation. The workflow path filter includes `scripts/**`; confirm the new head's run and inspect the job log before claiming success.
- D1 lease suite result from Pass 158 does not cover this verifier-factory correction and is not reused as evidence.
- Independent security review: NOT RUN.
- Effective key provisioning and production controller-owned composition: NOT VERIFIED. Production trust root remains empty.

## Safety
No secret or private-key value read; no provider calls, dispatch, executor launch, hosted D1 write, deployment, production mutation, merge or paid resource. PR remains Draft pending exact-head CI and independent review.

## Disposition
Pass 161 implementation: PUBLISHED; tests: NOT RUN locally; exact-head CI: NOT VERIFIED pending workflow evidence. Contour A remains BLOCKED / NOT QUALIFIED / NOT ACCEPTED. Contour B remains DEFERRED.

Next: inspect exact-head Pool Contract Validation, then request an independent security review of the verifier/lease composition.