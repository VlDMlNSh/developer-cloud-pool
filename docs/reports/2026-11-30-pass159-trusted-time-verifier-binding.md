# Pass 159 — bind attestation key validity to the lease trusted-time sample (2026-11-30)

## Target
- Parent implementation: PR #215, branch `feat/pass158-d1-lease-attestation-ci-2026-11-30`.
- Frozen parent SHA for this pass: `3f54122f59815e3c33718724e6e1efe3bd03e49d`.
- Pass 159 branch: `feat/pass159-trusted-time-verifier-binding-2026-11-30`.
- Scope: one security-contract correction in D1 lease admission and one D1 regression test. No migrations, controller activation, dispatch or production operations.

## Reuse First
Reuse the existing `evaluateExecutorBackendAdmission` policy and Ed25519 verifier from Pass 154. No new dependency or crypto implementation.

## Finding
Pass 158 samples trusted time and uses it for attestation freshness, but passes `authority.verifyBackendAttestation` directly to the policy evaluator. The verifier implementation checks key `notBefore`, `notAfter`, and `revokedAt` against a trusted-time value captured by its closure. The D1 lease adapter cannot guarantee that this key-lifecycle check uses the same instant as the trusted clock sample used for admission freshness and lease timestamps.

## Change
- Wrap the callback as `(record) => authority.verifyBackendAttestation(record, trustedNowMs)`.
- This forwards the exact one-time trusted sample (milliseconds) already passed to policy evaluation.
- Add a Workers-runtime D1 test capturing the verifier's second argument and asserting it equals `NOW * 1000`; it also asserts `dispatch=false` and `executionAuthorized=false`.
- No changes to database schema, lease fencing, recovery or task state semantics.

## Evidence
- Frozen source parent: `3f54122f59815e3c33718724e6e1efe3bd03e49d`.
- Pass 159 source commit: `2b73fd32e9f2855e346f54f93e9f33cfe3bddf37`; source blob `00e4ed6be4cd0845bb83810433b0d9cdcba87a43`.
- Pass 159 test commit: `018d19f74a7491775bc328de73795f96a6c26213`; test blob `6e7e010d244b8b7fa71ffa0cff1ab793c1074d1d`.
- Source and test were fetched back from this isolated branch and the expected changes confirmed.
- New dependencies: 0.

## Verification status
- Source/test read-back: VERIFIED.
- Local tests: NOT RUN (no local checkout/runtime available in this GitHub-only pass).
- GitHub exact-head D1 CI: PENDING / NOT VERIFIED. Must run against Pass 159 PR merge-result, not infer from parent PR #215's successful run.
- Parent PR #215 D1 run `46502387121`, job `142143549528`, succeeded on earlier SHA `50d4a4b60cd7d09b0ab12fb9746dd35210f20f64`; it does NOT include Pass 159.
- Parent PR #215 advanced concurrently during this pass. This branch is frozen from its observed head `3f54122...` to avoid racing further pushes.

## Safety and governance
- Production keyring remains empty; no owner-approved trust ceremony or controller-owned production callsite.
- The callback is still an injected authority adapter; this pass ensures time consistency but does not prove callback ownership or authenticity.
- No secrets read, provider/model calls, dispatch, executor launches, hosted D1 writes, deployments, merges, production mutations or paid resources.
- PR remains draft until exact-head CI and independent security review.
- Contour A BLOCKED / NOT ACCEPTED; Contour B DEFERRED.
- Engineering time NOT MEASURED.

## Next
1. Open/verify a draft PR for this isolated branch and inspect exact-head D1 CI.
2. Obtain independent security review of the complete Pass 158/159 stacked lease admission path.
3. Implement a controller-owned production composition binding authenticated principal, attestation source, approved keyring and the single trusted clock sample. Keep dispatch disabled.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
