# PASS427 — Repository Identity Binding Hardening

Date: 2027-01-01
Status: **IMPLEMENTATION SUCCEEDED; EXACT PR-HEAD CI VERIFIED**

## Baseline and scope

- Target branch: `security/pass425-authenticated-expected-context-2026-12-31`
- PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/305
- Baseline HEAD before PASS427: `2846b7a1cbea2d0694a24d268fe81d61c2b19c22`
- Canonical branch `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`
- Scope: resolve PASS426 F-01 only by explicitly binding PR event root/head/base repository numeric IDs and names to the fixed trusted repository identity.
- Exclusions: no cryptographic verifier integration (F-02), no replay ledger, no independent security review, no dispatch/signing/OIDC or execution authorization.

## Reuse First

Retained the existing Node.js built-in test runner and GitHub Actions event payload. No new dependency or third-party component was introduced. This is the smallest compatible implementation and avoids duplicating GitHub identity logic in a new package.

## Changes

1. `scripts/pass419-event-policy.mjs`
   - Fixed repository identity to `VlDMlNSh/developer-cloud-pool`, repository ID `1445644538`.
   - Added `repositoryIdentityMatches`, requiring a non-array object with exact `full_name` and numeric `id`.
   - For pull_request events, now validates root `event.repository`, `pull_request.head.repo` and `pull_request.base.repo`.
   - Push event repository identity also requires the exact numeric ID and name.
   - All mismatches fail closed.

2. `scripts/pass419-event-policy.test.mjs`
   - Updated fixtures to include the authenticated repository ID and root repository object.
   - Added adversarial cases for wrong ID, wrong full_name, missing ID and null repository objects across root/head/base.
   - Added push identity mismatch cases.

3. `.github/workflows/pool-contract-validation.yml`
   - Added direct execution of `node --test scripts/pass419-event-policy.test.mjs` in the normal validation job, not only the reusable workflow path.

4. `scripts/validate-pool-contract.mjs`
   - Enforces the fixed repository ID, all three repository identity checks, adversarial test marker and direct CI test invocation.

## Verification

- Final PR head: `c70b8e0e912e315240e12618c2c51fbcddda4bb5`.
- Exact PR-head run [53041376967](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53041376967): **SUCCESS**.
- Validation job [164241461864](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53041376967/job/164241461864): **SUCCESS**. This job ran YAML parsing, `validate-pool-contract.mjs`, PASS419 event-policy tests, PASS423 consumer tests, PASS424 invocation tests and PASS425 expected-context tests.
- Trusted runner proof job [164241462342](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53041376967/job/164241462342): **SUCCESS**, including event binding, expected-context derivation, immutable object acquisition, adversarial tests and object graph verification.
- Browser smoke: SKIPPED by explicit PR-body condition.
- Intermediate attempts:
  - Run 53041268826 at SHA `0c5165bb313b3978621d316de865ffc7803c4ae5`: validation SUCCESS; trusted-runner expected-context step FAILED. Exact log detail was not retrievable; cause NOT VERIFIED.
  - Run 53041347155 at SHA `cba71efcd615e3ed9e8268a084c0dc778a3ac3ec`: validation FAILED during pool contract validation. Exact diagnostic was not retrievable. Later validator correction and final exact-head run passed.
  - Run 53041367291 at SHA `c70b8e0e912e315240e12618c2c51fbcddda4bb5`: push validation SUCCESS.
- The final PR-head run supersedes intermediate attempts for final-head verification; do not infer their exact root causes.

## Governance and remaining risk

- PR #305 remains OPEN / DRAFT / UNMERGED; formal reviews remain 0.
- Ruleset #26550182 ACTIVE; required approving reviews = 0 and no required status checks in the returned configuration. No merge.
- F-01 implementation is addressed and CI-verified. Independent security disposition of this fix remains NOT VERIFIED.
- F-02 remains HIGH: expected context is produced but not consumed by an end-to-end cryptographic verifier.
- F-03 remains BLOCKER for qualification: independent formal review not evidenced.
- No OIDC/signing permissions, production action, task dispatch, merge or execution authority.
- Actual and estimated engineering time: NOT RECORDED.
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.

## Next bounded step

PASS428 should be a focused review of the PASS427 repository identity binding against actual GitHub webhook payload shape and the trusted reusable workflow's event provenance. Do not start F-02 until that review confirms the event binding and the branch governance requirements are addressed.
