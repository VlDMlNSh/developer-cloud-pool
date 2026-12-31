# PASS420 — independent adversarial audit of PASS419 (2026-12-31)

## Status

- PASS419 workflow identity: **VERIFIED against GitHub runner log** for the latest candidate run.
- Raw Git object verifier: **5/5 synthetic tests PASS** in the PASS419 implementation; this pass did not rerun or alter those tests.
- Event-policy adversarial coverage: **INSUFFICIENT / NOT VERIFIED**.
- Mandatory governance enforcement of the proof job: **NOT VERIFIED; current ruleset does not require the check or an approval**.
- Consumer attestation verification and replay prevention: **NOT IMPLEMENTED / NOT RUN**.
- PASS420 result: **VERIFIED audit findings; no production code or authority changes**.
- Contour A: **NOT ACCEPTED**. Contour B: **BLOCKED**.

## Frozen scope

- Audit base: PASS419 branch HEAD `727155e9db3bc638fc60bb4f20baa82abc771ee1`.
- Canonical `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- PR #299: https://github.com/VlDMlNSh/developer-cloud-pool/pull/299
- Current PR #299 head at audit start: `727155e9db3bc638fc60bb4f20baa82abc771ee1`.
- Latest exact-head run observed: `53021165013`, conclusion SUCCESS.
- Scope: independently inspect PASS419 caller/reusable workflow, verifier, tests, current workflow run logs, validator coverage, branch governance and GitHub attestation/verification documentation.
- No signing permissions, attestations, secrets, executor/dispatcher integration, merge, deployment, hosted D1, Cloudflare writes or production changes.

## Reuse First

- GitHub `job.workflow_repository`, `job.workflow_file_path`, `job.workflow_ref`, `job.workflow_sha` are the native source of reusable-workflow identity. The PASS419 runner log confirms the actual values and the exact called workflow SHA.
- GitHub Artifact Attestations with `actions/attest` are the native signing mechanism for public repositories; `gh attestation verify` is the native consumer verification interface.
- Node built-ins and existing GitHub Actions remain sufficient; no additional third-party dependency is justified.
- GitHub documentation states Artifact Attestations are available on public repositories across current plans, including GitHub Free. Signing requires deliberate OIDC/attestation permissions and is not enabled in this pass.

## Findings

### F420-01 — PASS419 workflow identity binding is consistent with observed runner context

**Status: VERIFIED.**

The current run `53021165013` reusable job `164174519557` logs:

- `Uses: VlDMlNSh/developer-cloud-pool/.github/workflows/pass419-trusted-runner-proof.yml@6264e1ed69aa5adb5982ae1c12fa3b7a4c61de44`
- `job.workflow_repository=VlDMlNSh/developer-cloud-pool`
- `job.workflow_file_path=.github/workflows/pass419-trusted-runner-proof.yml`
- `job.workflow_ref=VlDMlNSh/developer-cloud-pool/.github/workflows/pass419-trusted-runner-proof.yml@6264e1ed69aa5adb5982ae1c12fa3b7a4c61de44`
- `job.workflow_sha=6264e1ed69aa5adb5982ae1c12fa3b7a4c61de44`

The identity assertion passed, checkout used that SHA, and checkout HEAD equality passed. This specifically resolves the concern that `workflow_ref` might use a branch-style ref instead of the SHA: the actual run log shows the exact expected SHA form. No defect is asserted here.

### F420-02 — Event trust boundary lacks isolated adversarial tests

**Status: VERIFIED GAP.**

The event binding is implemented as inline Node code in the reusable workflow. Existing PASS419 tests cover Git object framing, commit/tree parsing, unsafe names, duplicate names and truncation (5 tests), but do not exercise the event policy itself.

Missing explicit synthetic cases include:

- fork head repository rejection;
- wrong base repository and wrong base branch rejection;
- missing/malformed head SHA and base SHA;
- unsupported event and unsupported pull-request action;
- push repository/ref/after mismatch and deleted-ref event;
- proof that PR head SHA, rather than synthetic merge SHA, is the candidate subject;
- event/run identity consistency and stale/replayed evidence handling.

The workflow currently checks same-repository PR and base branch and binds head/base SHAs from the GitHub event payload. The audit did not find evidence that these inline conditions are covered by isolated automated tests. This is a test-coverage gap, not evidence that GitHub event payloads are forgeable.

### F420-03 — Existing pool contract validator does not pin the PASS419 proof job

**Status: VERIFIED GAP.**

Inspected `scripts/validate-pool-contract.mjs`. Its workflow inventory covers the existing contract, supervisor, worker, DSH evaluation and resource-probe workflows. It checks full-SHA action references in that inventory, but does not:
- include `.github/workflows/pass419-trusted-runner-proof.yml` in its required workflow inventory;
- assert that `pool-contract-validation.yml` contains the `trusted-runner-proof` job;
- assert that this job calls the approved reusable-workflow path at an approved immutable SHA;
- assert the job's same-repository PR condition and read-only permissions.

The current caller does contain the job and pins it to `6264e1ed69aa5adb5982ae1c12fa3b7a4c61de44`, but the validator does not enforce that invariant. A future candidate edit could remove or redirect the call without this validator detecting the specific regression. This is a defense-in-depth contract gap; a candidate-controlled validator is not an independent security boundary.

### F420-04 — Current branch governance does not require PASS419 check or independent approval

**Status: VERIFIED.**

Ruleset `26550182` is ACTIVE and requires a PR, prohibits deletion/non-fast-forward and requires review-thread resolution. However:
- `required_approving_review_count=0`;
- `required_status_checks` is absent;
- no bypass actors are configured and current-user bypass is never.

PR #299 is OPEN/DRAFT/UNMERGED and has zero formal reviews. Therefore the current governance evidence does not establish that the trusted-runner proof check is mandatory for merges or that an independent reviewer must approve PASS419. The audit does not change repository governance.

### F420-05 — Evidence remains unsigned and replay is not prevented

**Status: VERIFIED / EXPECTED LIMITATION.**

PASS419 uploads a JSON evidence artifact. The recorded ZIP digest identifies the uploaded ZIP, not the inner JSON subject. No signed attestation binds the exact evidence subject digest to a trusted workflow identity. Evidence reports `provenanceStatus=NOT_VERIFIED`, `dispatch=false`, `executionAuthorized=false`.

The evidence includes run ID and attempt, but there is no consumer-side atomic ledger that rejects duplicate consumption, stale attempts, wrong repository/ref/workflow identities or repeated subjects. A signed attestation alone would not provide application-level anti-replay.

### F420-06 — Raw object proof has deliberate, bounded coverage limits

**Status: VERIFIED / DOCUMENTED.**

PASS419 verifies the superproject commit/tree/blob object graph. Gitlinks are recorded but submodule commit objects are not recursively acquired or verified. Git SHA-256 object format is unsupported and fails closed. These limits must remain explicit in any consumer policy; the current proof must not be described as a complete recursive submodule proof or as universal Git object-format support.

## Required next controls

1. Extract event validation into a pure policy module and test positive and negative event fixtures independently of the workflow shell.
2. Extend the pool contract validator to assert the PASS419 caller job, exact reusable-workflow path/SHA, condition and least-privilege permissions. Treat this as regression protection, not as independent authorization.
3. Establish governance that requires the intended CI checks and an independent review before any trust-bearing workflow can be merged. Do not silently modify governance in this pass.
4. Only after the reusable workflow is reviewed and merged into canonical `Основной`, add a separate attestation step with minimum required permissions. Attest the exact evidence JSON file digest, not only the artifact ZIP.
5. Build a consumer verifier that enforces repository identity, signer workflow path, signer/source SHA policy, predicate type, subject digest, event/ref policy and run attempt; then atomically consume a unique run/attempt/nonce record before any authority decision.
6. Keep `dispatch=false` and `executionAuthorized=false` until the above controls are implemented and independently qualified.

## Verification evidence

- Current PASS419 head: `727155e9db3bc638fc60bb4f20baa82abc771ee1`.
- Canonical SHA: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Latest PR-head workflow run: [53021165013](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53021165013) — SUCCESS.
- Reusable workflow job: [164174519557](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53021165013/job/164174519557) — SUCCESS.
- Contract validator job: [164174519007](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53021165013/job/164174519007) — SUCCESS.
- Browser smoke: SKIPPED by design.
- PASS419 test suite: 5/5 PASS as observed in the PASS419 implementation; PASS420 did not modify or rerun it.
- PR #299 reviews: 0.
- Ruleset #26550182: ACTIVE; zero required approvals; no required status checks in returned rules.
- Gemini controller on canonical: NOT VERIFIED in this pass; dispatch NOT RUN.
- Secrets read: 0. Signing permissions added: 0. Merges/deployments/dispatches: 0.

## Metrics

- Scope: one independent audit pass.
- Source code changed: 0.
- Documentation artifacts: report, checkpoint, Context Window.
- New tests: 0; existing PASS419 suite observed at 5/5 PASS.
- Actual engineering wall time: NOT RECORDED.
- Critical path: event policy tests + validator regression assertions → mandatory governance/review → merge trusted reusable workflow into canonical → exact-subject attestation → consumer verification + replay ledger → dispatcher integration.

## Next

PASS421 — implement the pure event-policy evaluator and adversarial fixture tests, and close the PASS419 validator coverage gap in a bounded candidate change. Keep all authority disabled. Do not merge PASS419 or PASS421 without independent review, required CI and governance evidence.

## References

- GitHub job context: https://docs.github.com/en/actions/reference/workflows-and-actions/contexts#job-context
- GitHub Artifact Attestations availability and setup: https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/use-artifact-attestations
- Artifact Attestations trust model: https://docs.github.com/en/actions/concepts/security/artifact-attestations
- GitHub CLI attestation verification: https://cli.github.com/manual/gh_attestation_verify
- PASS419 PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/299
- PASS419 report: https://github.com/VlDMlNSh/developer-cloud-pool/blob/security/pass419-trusted-runner-workflow-2026-12-31/docs/reports/2026-12-31-pass419-trusted-runner-proof-workflow.md
- Canonical MediaHub OS map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
