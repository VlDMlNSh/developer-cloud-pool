# PASS421 — PASS419 event policy and validator hardening (2026-12-31)

## Status

- Implementation: **SUCCEEDED** on the PASS421 candidate branch.
- Exact-head GitHub Actions run: **VERIFIED — SUCCESS** at `e385a7d26352fadca5bda5cdf56f4dc3a8576c50`.
- Trusted reusable-workflow identity: **VERIFIED** against actual runner environment at immutable revision `9a385d122500d2a7e4481b2cdd115d7d9e11410c`.
- Event-policy adversarial tests: **VERIFIED — 8/8 PASS**.
- Existing PASS419 raw Git object tests: **VERIFIED — 5/5 PASS**.
- Pool Contract Validation job: **VERIFIED — SUCCESS**.
- Attestation, consumer-side provenance, anti-replay, dispatch and execution authorization: **NOT IMPLEMENTED / NOT VERIFIED**.
- Contour A: **NOT ACCEPTED**. Contour B: **BLOCKED**.

## Frozen scope

- Target/base branch: `security/pass420-pass419-adversarial-audit-2026-12-31`.
- Target SHA: `eb58bc57e8ef13f7dda1c9e7deb2a0d1dd51e61c`.
- PASS421 branch: `security/pass421-event-policy-and-validator-2026-12-31`.
- Exact tested candidate SHA: `e385a7d26352fadca5bda5cdf56f4dc3a8576c50`.
- PR #301: https://github.com/VlDMlNSh/developer-cloud-pool/pull/301
- Immutable called reusable workflow SHA: `9a385d122500d2a7e4481b2cdd115d7d9e11410c`.
- Scope: pure event-policy evaluator, adversarial tests, reusable workflow test integration, caller pin update and contract validator regression assertions.
- No dispatch, signing, attestation, permissions escalation, secrets, hosted D1, Cloudflare writes, deployment, production mutation or merge.

## Reuse First

- **REUSE:** GitHub authenticated event payload and reusable-workflow identity context; native Node.js ESM, `node:test`; existing pinned GitHub Actions.
- **ADAPT:** Existing PASS419 reusable workflow now calls the pure event evaluator from its immutable trusted checkout and executes the new tests.
- **BUILD:** Small pure policy module because the project needs a narrow event contract specific to its canonical repository and branch. No added dependency.

## Implementation

Added:
- `scripts/pass419-event-policy.mjs` — pure, fail-closed evaluator for supported PR and push event envelopes.
- `scripts/pass419-event-policy.test.mjs` — adversarial tests.

Updated:
- `.github/workflows/pass419-trusted-runner-proof.yml` — calls the pure evaluator from `trusted-source`, executes the event policy suite, and retains existing object-verification tests. Immutable revision: `9a385d122500d2a7e4481b2cdd115d7d9e11410c`.
- `.github/workflows/pool-contract-validation.yml` — pins the reusable workflow to the exact immutable revision above.
- `scripts/validate-pool-contract.mjs` — includes the trusted reusable workflow in pin checks and enforces the caller job, same-repository PR condition, exact immutable pin, read-only contents permission, helper/test integration and key adversarial fixture presence.

### Event policy

Pull requests:
- Accept only `opened`, `synchronize`, and `reopened` actions.
- Require base and head repositories to equal the configured repository.
- Require base branch `Основной`.
- Validate positive PR number and lower-case 40-character head/base SHA.
- Select PR head SHA as the candidate subject, never GitHub's synthetic merge SHA.

Push:
- Require the configured repository and exact canonical ref.
- Require event ref to equal `github.ref`.
- Require a valid event `after` SHA equal to `github.sha`.
- Reject deleted refs and unsupported event types.

All other envelopes fail closed. The evaluator does not authenticate a caller independently; it evaluates the event supplied by GitHub inside the trusted reusable workflow.

## Verification — exact final HEAD

GitHub Actions:
- Run [53023119238](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53023119238) — SUCCESS, exact head `e385a7d26352fadca5bda5cdf56f4dc3a8576c50`.
- Pool Contract Validation job [164180941783](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53023119238/job/164180941783) — SUCCESS.
- Trusted reusable proof job [164180942412](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53023119238/job/164180942412) — SUCCESS.
- Browser smoke job [164180945082](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53023119238/job/164180945082) — SKIPPED by design.

Runner log evidence:
- Trusted workflow repo/path/ref/SHA matched expected identity.
- Called workflow SHA: `9a385d122500d2a7e4481b2cdd115d7d9e11410c`.
- Candidate and target SHA: `e385a7d26352fadca5bda5cdf56f4dc3a8576c50`.
- Base SHA: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Existing Git object suite: 5/5 PASS.
- New event policy suite: 8/8 PASS.
- Evidence invariants passed; artifact ID `18353053278`, 716 bytes, 7-day retention. Artifact remains unsigned and non-authoritative.
- Raw object verification observed 17 unique trees, 78 unique blobs, and 871,019 object bytes for this candidate.

No separate `npm run check` was run; repository path did not expose a root `package.json` in the checked tree. Workflow YAML parsing, Pool Contract Validation and both Node test suites ran in CI.

## Findings resolved

- F420-02 test coverage gap: **addressed** with 8 isolated event-envelope tests.
- F420-03 validator omission: **addressed** with explicit trusted job, condition, exact pin, read-only permission and event test assertions.
- F420-01 workflow identity: retained and verified at actual runner context.

## Remaining risks / explicit non-goals

- F420-04 governance gap remains: ruleset #26550182 has zero required approvals and no required status checks in the observed ruleset response; PR #301 has no independent review.
- F420-05 remains: no signed attestation over the inner evidence JSON subject; no consumer-side signer/predicate policy; no atomic anti-replay ledger.
- F420-06 remains: gitlinks/submodule objects are not traversed; Git SHA-256 object format remains unsupported and fail-closed.
- The pure event evaluator assumes its input is the GitHub event payload supplied to the trusted workflow. It is not a standalone authentication primitive.
- The candidate PR remains DRAFT/UNMERGED; no merge performed.

## Metrics

- Actual engineering wall time: **NOT RECORDED**.
- Estimated engineering effort: **NOT RECORDED** (no reliable timer/measurement).
- New event-policy tests: 8 PASS / 0 FAIL.
- Existing PASS419 tests: 5 PASS / 0 FAIL.
- CI runs: 1 exact-head run; 2 executed jobs SUCCESS; 1 browser job SKIPPED.
- New/closed defects: 2 identified gaps materially addressed; governance/provenance gaps remain open.
- Executor dispatch: NOT RUN.
- Contour A: NOT ACCEPTED.
- Contour B: BLOCKED.

## Next

PASS422 — independent governance and consumer-side provenance design review: inspect available GitHub attestation verification interface and establish a minimal consumer verification contract (signer identity, workflow identity, subject digest, predicate constraints and atomic replay-state requirements). Do not enable attestation permissions or dispatch until the trusted workflow is merged into canonical and governance is independently qualified.
