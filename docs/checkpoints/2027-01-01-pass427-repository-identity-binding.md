# PASS427 Checkpoint — Repository Identity Binding

Date: 2027-01-01

- Status: implementation SUCCEEDED; exact PR-head CI VERIFIED.
- PR #305: OPEN / DRAFT / UNMERGED; formal reviews 0.
- Baseline: `2846b7a1cbea2d0694a24d268fe81d61c2b19c22`.
- Code/test/CI head: `c70b8e0e912e315240e12618c2c51fbcddda4bb5`.
- Canonical branch `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Fixed repository identity: `VlDMlNSh/developer-cloud-pool`, numeric ID `1445644538`.
- Event policy now requires exact numeric ID and full name on root event repository, PR head repository and PR base repository; push event also requires exact ID/name.
- Adversarial tests cover mismatched/missing/null root/head/base repository objects and push identity mismatches.
- Pool Contract Validation directly runs `scripts/pass419-event-policy.test.mjs`; validator asserts identity guard and test wiring.
- Exact PR-head run [53041376967](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53041376967) SUCCESS.
- Validation job [164241461864](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53041376967/job/164241461864) SUCCESS.
- Trusted runner proof job [164241462342](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53041376967/job/164241462342) SUCCESS.
- Browser smoke SKIPPED by condition.
- Intermediate failures 53041268826 and 53041347155: exact diagnostic unavailable; root causes NOT VERIFIED. Final exact-head CI is green.
- F-01 implementation addressed; independent security disposition still NOT VERIFIED.
- F-02 expected-context consumer integration remains NOT VERIFIED; no cryptographic attestation claim.
- F-03 independent formal review remains NOT RUN; 0 PR reviews.
- Ruleset #26550182 ACTIVE; required approvals 0; no required status checks in returned configuration. No merge.
- No OIDC/signing, dispatch, execution authorization or production mutation.
- Actual/estimated time NOT RECORDED.
- Contour A NOT ACCEPTED; Contour B BLOCKED.
- Report: https://github.com/VlDMlNSh/developer-cloud-pool/blob/security/pass425-authenticated-expected-context-2026-12-31/docs/reports/2027-01-01-pass427-repository-identity-binding.md
- Next: PASS428 focused verification of actual GitHub webhook payload shape and event provenance in the immutable trusted reusable workflow.
