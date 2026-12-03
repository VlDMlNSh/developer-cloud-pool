# PASS 192 — Workers envelope JSON whitespace parser repair

Date: 2026-12-03

## Scope and target

- Upstream candidate PR #228 head: `b93de66ce90b25248eb2f34bfb0a027a35450189`.
- PASS 192 branch: `fix/pass192-envelope-json-whitespace-2026-12-03`.
- Final head: `eeff6dea8691bc0ec7630b66ac0f6f8600c8c9d3`.
- PR #229 is OPEN / DRAFT / UNMERGED, based on PR #228's branch; 5 commits ahead / 0 behind; 3 changed files.
- Reuse First: used existing pinned Vitest/Workers D1 harness and pinned zizmor workflow audit; no new dependencies.

## Changes

1. Fixed the duplicate-key scanner's JSON whitespace handling to accept exactly the JSON whitespace characters: space, horizontal tab, line feed and carriage return.
2. Corrected decimal/exponent number token scanning so valid JSON numbers are fully consumed before the authoritative JSON.parse and schema checks.
3. Added four tests:
   - pretty-printed envelope with spaces/newlines is accepted;
   - tabs, CR and LF are accepted;
   - duplicate keys are rejected after JSON escape decoding;
   - valid decimal/exponent numbers reach schema validation (rather than being misclassified as invalid JSON).
4. Added pull_request trigger to the isolated D1 proof workflow for PRs targeting the canonical branch. Existing push trigger retained; workflow still uses exact SHA checkout, read-only contents permission, no persisted checkout credentials and offline pinned zizmor.

## Exact-head CI

Final head: `eeff6dea8691bc0ec7630b66ac0f6f8600c8c9d3`.

- D1 Ledger Proof PR run #47190774358: SUCCESS; job #144555351584; 9/9 files, 144/144 tests; suite duration 3.59s; zizmor 1.33.1 reports no findings for the scoped workflow file.
- Pool Contract Validation PR run #47190774327: SUCCESS.
- D1 Ledger Proof push run #47190724024: SUCCESS on the same head.
- Initial run #47190520763 failed 1/144 because the first tab/CR fixture used literal backslash sequences. 143 tests passed. Corrected the fixture to use actual JSON whitespace; final exact-head PR and push runs are green.

## Review and governance

- PR #229: OPEN / DRAFT / UNMERGED; formal reviews 0; review threads 0. Mergeability reported true, but this is not a merge authorization.
- PR #228 remains OPEN / DRAFT / UNMERGED at `b93de66ce90b25248eb2f34bfb0a027a35450189`.
- Ruleset #26550182 still requires 0 approvals and has no required reviewers.
- Issue #140 still excludes independent/external review requests. Project-level independent qualification requirement remains in conflict with issue scope.
- Independent security review: NOT RUN.

## Limits

- No SQL migrations changed. PASS 191 findings remain open: new empty-sentinel INSERT acceptance in migration 0018; route qualification freshness/revocation not explicitly rechecked at lease acquisition; API collector direct-test gap.
- No hosted D1, secrets, provider calls, dispatch, executor launch, deployment, merge or production writes.
- `dispatch:false` and `executionAuthorized:false` remain enforced.
- The green D1 suite is a local Workers-runtime D1 proof, not hosted D1 or live event authenticity evidence.

## Metrics

- Changed files: 3.
- Source/test changes: 2 lines fixed, 26 test lines added.
- Workflow change: PR trigger and branch allowlist.
- New dependencies: 0.
- Final exact-head CI: 3 successful runs across push and PR events; 144/144 D1 tests.
- First-pass defect: 1 failed test due to fixture escaping; corrected and reverified.
- Formal PR reviews: 0.
- Actual engineering time, throughput, cost and quota: NOT MEASURED.

## Decision

The whitespace parser defect is fixed and VERIFIED by exact-head CI. PR #229 remains Draft, stacked on PR #228. PASS 191 security findings and governance conflict remain blockers. Contour A remains BLOCKED / NOT ACCEPTED; Contour B remains BLOCKED.

Next bounded pass: fix migration 0018 so legacy sentinel rows remain readable but cannot be newly inserted; add direct SQL and adapter adversarial tests; re-run exact-head D1 and Pool Contract checks. Keep both PRs Draft until independent review and governance are resolved.

Canonical MediaHub OS map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
