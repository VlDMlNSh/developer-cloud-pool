# Pass 160 — Backend attestation at the D1 lease boundary

Date: 2026-11-30
Status: VERIFIED — bounded source/CI audit; Contour A remains BLOCKED / NOT ACCEPTED.

## Frozen target and scope
- Cloud Pool default branch: `Основной`.
- Observed default HEAD: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Scope: read-only review of PR #215, its D1 merge-result CI, controller base PR #188, and the backend attestation policy module.
- No dispatch, execution authorization, hosted D1 write, secrets/variables inspection, provider call, deployment, merge, or production mutation.

## Evidence
- PR #215: https://github.com/VlDMlNSh/developer-cloud-pool/pull/215
- Implementation head: `7110336998bc919dd783119b3de8f0d460b39f50`.
- PR #215 base: PR #188 controller branch at `d1ef4d88f2075a58035cb6dd908d04666745801e`; this is stacked work, not a direct current-default-base PR.
- D1 merge-result commit: `bc9aea658e22f2332cc2f4aba63deb165fb9e81e` (implementation head merged with PR #188 base).
- Actions run: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46501923612
- Job: `142141918122`, completed SUCCESS.
- Job log confirms exact merge-result checkout `bc9aea658e22f2332cc2f4aba63deb165fb9e81e`, Node 24.9.0, `npm ci`, `npm run check`, and `npm test`: 9/9 files, 144/144 tests passed.
- The workflow lookup returned one D1 run only. Pool Contract Validation for this head: NOT VERIFIED.
- PR #215 formal review submissions: 0; inline review threads: 0; draft/open/unmerged.
- PR #188 remains draft/open/unmerged; formal reviews 0 and threads 0. Its body states the live default-branch controller workflow file is absent, so live issue_comment activation is NOT RUN.

## Source review
PR #215 changes `proofs/d1-ledger/src/acquire-attempt-lease.mjs` and `proofs/d1-ledger/test/lease-fencing.test.ts`.
- Lease acquisition now requires injected executor authentication, trusted clock, attestation fetcher and verifier.
- Backend/host identity is bound to the authenticated principal; target SHA/profile are read from D1.
- Attestation policy evaluation happens before the lease write; failure paths deny without lease mutation.
- The test suite exercises missing record, failed verifier, backend substitution, source failure, trusted-clock failures, and successful lease/recovery/concurrency paths.

## Security limitations / findings
1. **No production trust root:** PR #215 explicitly states the production trust keyring is empty. The verifier is an injected callback; tests use synthetic callbacks, including a verifier returning true. This proves the D1 adapter's dependency gate, not cryptographic signature verification in a trusted controller.
2. **No controller composition yet:** PR #215 is stacked on PR #188. The actual controller-owned principal mapping, attestation source and verifier/keyring must be composed in trusted code. Do not treat arbitrary callbacks or task/executor-supplied records as authority.
3. **Digest semantics incomplete:** the policy validates the attestation digest as a SHA-256-shaped string; this module does not recompute that digest from canonical signed bytes. The verifier contract must define exact canonical payload, signature algorithm, issuer/audience, key ID, key rotation/revocation, and digest binding.
4. **Base is stale relative to observed default:** PR #188 targets `Основной` at `565404f84b6b86afb4dc2d8fa939341f42df6eca`; current observed default is `34e8c055d20874966382a9de1b0c4ed341a667d2`. Reconcile on current default before considering integration.
5. **Missing independent review and second CI gate:** no formal reviews; Pool Contract Validation for PR #215 exact merge result is NOT VERIFIED.

## Disposition
- PR #215 D1 merge-result CI: VERIFIED (9 files / 144 tests).
- Backend cryptographic trust: NOT VERIFIED.
- Controller-owned attestation composition: NOT VERIFIED.
- Current-default integration: NOT VERIFIED.
- Pool Contract Validation: NOT VERIFIED.
- Dispatch and execution authorization remain false; no runtime was activated.
- Reuse First: retain existing D1 lease adapter, backend policy module and Workers/Vitest harness. No new dependency/service is justified by this pass.

## Next pass
Pass 161: define and implement the canonical backend-attestation trust contract in controller-owned code; bind signed bytes/digest, issuer/audience, key ID, rotation/revocation, backend/host/profile/runtime/evidence, and trusted principal mapping. Rebase/reconcile the stacked controller + lease work onto current default. Add negative-first crypto and controller-to-D1 integration tests, then require D1 and Pool Contract Validation on exact merge result. Keep keyring empty, dispatch false, and no hosted/production actions until separately qualified.

## Metrics
- Active time: not measured by the execution environment.
- Wall-clock duration: not reliably measured.
- CI: 1 successful D1 job; 144/144 tests; second CI gate NOT VERIFIED.
- Defects/blockers: 5 security/integration gaps listed above.
- Gemini roles: NOT RUN; no approved controller/gates were invoked.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: DEFERRED.
