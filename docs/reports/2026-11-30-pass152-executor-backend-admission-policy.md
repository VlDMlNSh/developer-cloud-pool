# Pass 152 — fail-closed executor backend admission policy (2026-11-30)

## Target and scope
- Repository: VlDMlNSh/developer-cloud-pool.
- PR #188 working branch: feat/pass124-readonly-owner-next-controller-2026-11-28.
- Final inspected source/test head before documentation commits: 18854dd95406150a4cb39b778d55852b23a3a6e0.
- Policy blob: 5ff0e57b83dffbe375cc966a114567aa4822ddf7.
- Test blob: 2c9eb3caf874f115308a15c071e13e86b21b0c74.
- PR API still reports base 565404f84b6b86afb4dc2d8fa939341f42df6eca; latest Основной branch API read is b239d336cd1ea68e08851a82f40e1a7274e39a6f. This ref/base mismatch remains unresolved; do not merge or force-sync.
- Scope: implement and test a pure, fail-closed backend admission policy. No scheduler integration, signer/issuer implementation, real backend launch, provider call, D1 write, deployment or production mutation.

## Reuse First
- Reused the existing Node.js runtime, Node built-ins, node:test and Pool Contract Validation workflow.
- No external executor framework, runtime dependency, package or service was added.
- No new paid resource or provider route.

## Implementation
- Added scripts/executor-backend-policy.mjs with evaluateExecutorBackendAdmission(request, record, trustedNow).
- Rejects invalid task ID/profile/target SHA/backend ID, missing trusted time, absent or malformed attestation, wrong issuer/schema/signature flag, backend/host/profile mismatch, non-QUALIFIED status, unsupported isolation class, invalid runtime digest, stale/future/expired/overlong attestation, incomplete capabilities, incomplete digest evidence and invalid attestation digest.
- Permitted isolation classes are limited to microvm and dedicated-host; shared-kernel containers are denied.
- Required capabilities: kernel isolation, ephemeral workspace, process-tree containment, network egress denial, filesystem isolation, non-root execution, resource limits, secret isolation and audit provenance.
- Required evidence digests: runtime probe, egress-deny proof, process-containment proof, independent review and audit trail.
- Eligible output is advisory only: decision=ADMISSION_ELIGIBLE, dispatch=false, executionAuthorized=false.
- Additional hardening requires plain own-field records for request/attestation and own properties for every capability/evidence key. Prototype-inherited values and arrays cannot satisfy admission.
- Added three structural/adversarial test cases to the initial seven: inherited request/record fields, inherited capability/evidence fields, and array/non-plain containers. Final suite contains 10 Node test cases.
- The policy function does not verify cryptographic signatures or fetch a trusted registry. signatureVerified=true is a caller-supplied assertion at this layer. Its caller must independently establish signature/provenance; no verified production callsite or authoritative attestor/registry integration is evidenced. This policy is not an execution authorization or executor launch path.

## Verification
- Local Node replay: node --test executor-backend-policy.test.mjs on Node v22.16.0: 10/10 passed, zero failed/skipped.
- Local Git blob verification: policy git hash-object 5ff0e57b83dffbe375cc966a114567aa4822ddf7 matches GitHub policy blob; test git hash-object 2c9eb3caf874f115308a15c071e13e86b21b0c74 matches GitHub test blob.
- Pool Contract Validation run 46479093302 is SUCCESS and its log shows the policy test command and POOL_CONTRACT_VALIDATION=PASS; however it checked out merge-result 048c9f67eb771af3f09f936a501fc034e9a021f2 (PR code head f262dd8... merged into current default b239d336...). At that point the test file was also present on the default branch due the separate accidental commit described below. It does not qualify the current final policy/test blobs.
- D1 run 46479093284 is SUCCESS, 9/9 files and 140/140 tests, on the same older merge-result. It is a local Workers-runtime proof and not a hosted D1 or executor qualification.
- Exact-head Actions checks and workflow runs for final PR #188 source/test head 18854dd95406150a4cb39b778d55852b23a3a6e0: NOT VERIFIED / no run returned. The previous green runs do not apply to the final hardening commits.
- Independent security review: NOT RUN.

## Governance and blockers
- PR #188 remains OPEN / DRAFT / UNMERGED; formal reviews: 0; mergeability: false.
- Active ruleset 26550182 targets refs/heads/Основной, requires a PR and review-thread resolution, but currently sets required approving reviews to 0 and CODEOWNERS review false. Classic branch protection API says disabled. Do not treat this as independent review.
- An unintended direct default-branch commit b239d336cd1ea68e08851a82f40e1a7274e39a6f added scripts/executor-backend-policy.test.mjs. Corrective PR #191 removes that file through a normal PR; it remains OPEN / DRAFT / UNMERGED with head d7465d637781d54cdf5a565d80d2dbf4747270b3 and base b239d336.... Its CI run 46479292910 / job 142061923162 passed on merge-result 7881a05...; PR #191 still needs normal governance closure. No bypass or merge was attempted.
- PR #188 API base SHA still differs from current default branch SHA; synchronization is blocked pending PR #191 / controlled reconciliation.
- No connected SentinelX host exists; prior Pass 151 read-only inventory found 0 connected hosts, one offline Mac mini, two user-disabled hosts. Host identity/capabilities/allowlist are NOT VERIFIED.
- The default branch still lacks .github/workflows/next-event-controller.yml; live owner controller activation NOT RUN.
- Existing Zizmor High dangerous-triggers and Low adhoc-packages findings remain unresolved; CI does not suppress/clear them.

## Metrics and safety
- New dependencies: 0. Paid resources: 0.
- Secret reads: 0. Provider/model calls: 0. Dispatches: 0. Real executor launches: 0.
- Hosted D1 writes: 0. Deployments: 0. Merges: 0. Production mutations: 0.
- Active engineering time and historical cumulative time: NOT MEASURED.
- Pass status: policy implementation SUCCEEDED; local test replay VERIFIED; final exact-head CI NOT VERIFIED; backend attestor integration NOT IMPLEMENTED / NOT VERIFIED; CODE executor NOT QUALIFIED.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: DEFERRED.

## Next bounded pass
1. Resolve PR #191 through ordinary governance; do not merge it without the applicable checks and reviews.
2. Reconcile PR #188 base with the actual default HEAD and obtain exact-head Pool Contract CI on the final policy/test commit.
3. Independently define and implement the cryptographic attestor/registry read boundary; do not let task or agent input set signatureVerified or capabilities.
4. Only then integrate the policy into a trusted admission callsite. Continue lease/fencing/cancellation/recovery synthetic tests separately.
5. Keep execution blocked until a real approved host, runtime isolation and network controls are verified; no untrusted code execution.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md