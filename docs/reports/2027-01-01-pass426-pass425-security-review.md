# PASS426 — PASS425 Security Review

Date: 2027-01-01
Status: **REVIEW COMPLETED WITH FINDINGS; QUALIFICATION BLOCKED**

## Scope and baseline

- Repository: https://github.com/VlDMlNSh/developer-cloud-pool
- Canonical branch: `Основной`, SHA `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Working branch: `security/pass425-authenticated-expected-context-2026-12-31`.
- Review target code/documentation baseline: `4d9c5129f874634862ee423d320297494b74c6f9`.
- PR #305: OPEN / DRAFT / UNMERGED; 0 formal reviews.
- Exact-head CI before this review: run [53036411264](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53036411264), SUCCESS.
- No source code was modified in this review pass.

## Reuse First

No additional dependency is warranted. PASS425 already uses GitHub Actions runtime contexts, the authenticated GitHub Actions Runs API and Node.js built-ins. Retain these platform-native mechanisms; avoid introducing a second API client or cryptographic implementation.

## Review coverage

Reviewed:
- `scripts/attestation-expected-context.mjs`
- `scripts/attestation-expected-context.test.mjs`
- `scripts/pass419-event-policy.mjs`
- `.github/workflows/pass419-trusted-runner-proof.yml`
- `.github/workflows/pool-contract-validation.yml`
- `scripts/validate-pool-contract.mjs`

The review inspected fixed API origin, bearer-token handling, redirect rejection, response status/schema handling, run ID/attempt binding, repository identity, immutable run head SHA/branch, PR event binding, called-workflow identity, permissions, file creation mode, workflow pinning and adversarial tests.

## Findings

### F-01 — PR event repository numeric identities are not fully cross-bound

Severity: **MEDIUM — trust-boundary hardening required**

The event policy checks PR head/base repository `full_name`, while the expected-context adapter checks repository IDs in authenticated Runs API metadata. However, the adapter does not explicitly cross-check all of:
- `event.repository.id` and `event.repository.full_name`;
- `event.pull_request.head.repo.id` and `full_name`;
- `event.pull_request.base.repo.id` and `full_name`;

against the fixed repository ID/name.

The existing authenticated Runs API checks materially reduce the risk, and no exploitable bypass was demonstrated in this review. Still, the event envelope should be independently and explicitly bound to the same repository identity.

Required disposition:
1. Add strict event repository object/ID/name validation.
2. Add adversarial tests for mismatched, missing, null and malformed event repository identities.
3. Preserve fail-closed behavior and do not weaken the authenticated Runs API checks.

### F-02 — Expected context is produced but not consumed by a verifier

Severity: **HIGH — integration completion blocker**

The reusable workflow writes `pass425-expected-context.json` using exclusive creation and mode 0600. The reviewed workflow does not pass its values into a subsequent attestation verification/policy invocation. Current proof therefore demonstrates trusted context derivation and protected file creation, not end-to-end cryptographic verification against that context.

Required disposition:
1. Keep expected context non-authoritative.
2. In a later separately scoped change, bind the verifier's expected values to this exact file from the trusted reusable workflow revision.
3. Validate file ownership/mode and strict schema before use; do not source authority from predicate/certificate fields.
4. Add integration tests for context substitution, stale context, run-attempt mismatch and candidate/source SHA confusion.
5. Keep dispatch and execution authorization false.

### F-03 — Independent review is not evidenced

Severity: **BLOCKER for QUALIFIED / ACCEPTED**

This pass is an internal static review. PR #305 currently has zero formal reviews. No independent reviewer identity, approval or signed review evidence was found.

Required disposition: obtain an authorized independent security review and record the reviewer, reviewed SHA, findings and disposition before qualification or merge.

## Positive controls observed

- Fixed GitHub API origin; bearer token sent only to that origin.
- `redirect: error`, `cache: no-store`, strict HTTP status and JSON parsing, generic errors.
- Run ID/attempt, event name, repository identity, run head SHA/branch and PR number are checked.
- Mutable PR head/base pointers in Runs API are not treated as immutable run identity.
- Called reusable workflow repository/path/SHA/ref are checked.
- Expected context file uses exclusive creation and mode 0600.
- Permissions remain actions:read and contents:read; no OIDC/signing permissions.
- Expected context does not grant authority; no cryptographic attestation verification or task execution is claimed.

## Governance

Ruleset #26550182 is ACTIVE, but currently requires 0 approving reviews and exposes no required status checks in the returned rules. PR #305 remains Draft and unmerged. Do not merge. CI success does not replace formal review or governance requirements.

## Verification and limitations

- Existing exact-head CI run 53036411264: SUCCESS at reviewed baseline `4d9c5129f874634862ee423d320297494b74c6f9`.
- No new tests were run in this documentation-only review.
- Historical failure root cause for run 53035261644 remains NOT VERIFIED.
- Independent review: NOT RUN.
- Actual cryptographic attestation verification: NOT VERIFIED.
- Replay ledger: NOT IMPLEMENTED.
- Real task execution: NOT VERIFIED.
- Gemini/Claude executor dispatch: NOT RUN in this pass.
- Actual engineering time: NOT RECORDED; estimated time: NOT RECORDED.

## Decision

PASS425 expected-context implementation remains **VERIFIED at its tested code SHA**, but security qualification is **BLOCKED** by F-01 hardening, F-02 consumer integration and F-03 independent review evidence.

Contour A: **NOT ACCEPTED**. Contour B: **BLOCKED**.

## Next bounded step

PASS427 should address F-01 only: bind all PR event repository IDs/names to the fixed repository identity, add adversarial tests, preserve the current immutable run and workflow checks, then run exact-head CI. Do not begin F-02 implementation in the same pass.
