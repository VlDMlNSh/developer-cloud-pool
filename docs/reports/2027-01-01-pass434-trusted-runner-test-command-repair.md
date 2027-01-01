# PASS434 — trusted runner test command repair (2027-01-01)

## Status

- Implementation: SUCCEEDED; source read-back VERIFIED.
- Exact-head PR CI: SUCCESS at `e5daf1e84a12c07296f1b6137d3232aa3d758e8c`.
- PR run: [53192684110](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53192684110).
- Validation job: `164721452947`, SUCCESS; four suites 9 + 22 + 8 + 18 = 57 test executions, zero failures.
- Trusted reusable workflow job: `164721453337`, SUCCESS; three suites 5 + 9 + 18 = 32 test executions, zero failures.
- Browser smoke: SKIPPED by its opt-in condition; not counted as passed.
- Artifact: [18423346018](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53192684110/artifacts/18423346018), 714 bytes, digest `sha256:23531854b01324d8dfb31ac1e73ddba789badd63a663d20ddc3ed49d50b39408`, expires 2027-01-08T20:08:13Z. Non-authoritative proof artifact.
- Governance: BLOCKED; ruleset #26550182 still requires zero approving reviews; PR #305 has zero formal reviews.
- Executor dispatch: NOT RUN. Contour A: NOT ACCEPTED. Contour B: BLOCKED.

## Frozen target and scope

- Start target: PR #305 HEAD `6f2392ba6e1fa9f3705b01b7ff704a6a2fc7800f`.
- Canonical base: `Основной` at `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Final candidate HEAD: `e5daf1e84a12c07296f1b6137d3232aa3d758e8c`.
- Scope: repair the malformed test command in the trusted reusable workflow, pin the caller to the corrected immutable workflow commit, and update the static contract's expected pin.
- Exclusions: no secrets, provider calls, dispatch, D1 writes, merge, governance mutation, deployment or production changes.

## Finding

The trusted reusable workflow contained a literal `\\n` between two `node --test` commands. The runner interpreted that as part of a single command line, not as a newline. The actual job log showed the malformed combined command. This weakened the intended independent test invocation even though the caller-side validation also ran the relevant test suites.

## Changes

1. `.github/workflows/pass419-trusted-runner-proof.yml`: split event-policy and expected-context test invocations into separate shell lines. Fix commit / immutable called-workflow revision: `4158ef6a7f46b3af39df63ce8bb52a6a3033aae0`.
2. `.github/workflows/pool-contract-validation.yml`: pin reusable workflow to the corrected immutable revision above.
3. `scripts/validate-pool-contract.mjs`: update the exact expected reusable-workflow pin so static validation rejects drift.

Read-back confirmed the two commands are separate lines, the old pin is absent, and the new pin is consistent across caller and validator.

## Verification

- Initial attempt at candidate `3879791bcbcc85d32e8b684d8d6ab83de08358e8`: trusted reusable job SUCCESS, but caller validation FAILED because the validator still expected the old immutable pin. This was a real contract mismatch and was corrected; the failed run was not treated as passing.
- Final exact-head candidate `e5daf1e84a12c07296f1b6137d3232aa3d758e8c`: run `53192684110` SUCCESS.
- Final called-workflow reference confirmed by GitHub run metadata: `4158ef6a7f46b3af39df63ce8bb52a6a3033aae0`.
- Trusted runner test logs confirm three separate Node invocations and summaries: 5, 9 and 18 tests.
- Compare from start target to final candidate: three commits, exactly three files changed across the pass (workflow, caller, validator); no dependencies added.
- Ruleset read-back: active, PR required, `required_approving_review_count=0`, no required reviewers, no bypass actors.
- PR #305 remains OPEN / DRAFT / UNMERGED, zero formal reviews.
- No secret values read; no provider credentials, OIDC write permission, attestation signing, D1 writes, dispatch, merge or deployment.

## Reuse First

Used native GitHub reusable workflows and Node's built-in test runner. No third-party action or package was added.

## Metrics

- Files changed: 3 source/config files.
- Added dependencies: 0.
- CI: final exact-head SUCCESS; one intermediate failed validation corrected.
- Actual engineering time: NOT RECORDED.
- Estimated time: NOT RECORDED.
- New defect found: malformed test command; corrected and verified.
- Critical path remains governance -> independent review -> cryptographic provenance qualification -> executor bridge and qualification -> independent Contour A acceptance.

## Next step

Reconcile the outstanding governance prerequisite and independent reviewer identity; then continue F-02 cryptographic provenance/attestation qualification only after the required gates. Do not merge or dispatch.

- PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/305
- Context Window: https://github.com/VlDMlNSh/developer-cloud-pool/blob/security/pass425-authenticated-expected-context-2026-12-31/docs/context/GITHUB-CONTEXT-WINDOW.md
- MediaHub canonical map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
