# PASS428 — GitHub Event Payload and Trusted Workflow Provenance Review

Date: 2027-01-01
Status: **REVIEW SUCCEEDED FOR PASS427 EVENT BINDING; INDEPENDENT SECURITY REVIEW NOT VERIFIED**

## Baseline and scope

- Target branch: `security/pass425-authenticated-expected-context-2026-12-31`
- Reviewed source/documentation HEAD: `2fa65507c38f03ea787266ba1e5f761072eeaf02`
- Canonical branch `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`
- PR #305: OPEN / DRAFT / UNMERGED; formal reviews: 0.
- Scope: review PASS427's repository identity guard and PASS425's use of the GitHub Actions event payload, runtime contexts, authenticated workflow-run API metadata, and immutable reusable-workflow identity.
- No production action, merge, dispatch, OIDC signing, authority grant, or cryptographic attestation verification.

## Reuse First

No additional dependency is needed. The implementation uses the platform-provided `GITHUB_EVENT_PATH`, GitHub Actions `github` and `job` contexts, authenticated Actions Runs REST API, and Node.js built-ins. This is preferable to introducing a third-party event parser or a second source of event identity.

## Evidence reviewed

### Official GitHub contract

- GitHub documents `github.event` as the event webhook payload and `github.event_path` as the runner file containing that payload.
- For `pull_request`, GitHub documents `GITHUB_REF` as `refs/pull/PULL_REQUEST_NUMBER/merge` and `GITHUB_SHA` as the merge-branch commit; the PR head SHA must be read from `github.event.pull_request.head.sha`.
- GitHub documents the reusable-workflow `job.workflow_repository`, `job.workflow_file_path`, `job.workflow_ref`, and `job.workflow_sha` properties, including the supported pattern of checking out the reusable workflow source at `job.workflow_sha`.
- GitHub notes that the `pull_request` event payload is empty for merged pull requests and fork-originated PRs. The current trusted proof deliberately accepts only same-repository PRs; fork PRs fail closed and do not enter this trusted proof path.

Official references:
- https://docs.github.com/en/actions/reference/workflows-and-actions/contexts
- https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows
- https://docs.github.com/en/webhooks/webhook-events-and-payloads

### Live GitHub Actions run

- Exact PR-head run [53041564425](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53041564425): SUCCESS at `2fa65507c38f03ea787266ba1e5f761072eeaf02`.
- Validation job [164242037345](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53041564425/job/164242037345): SUCCESS.
- Trusted runner proof job [164242037709](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53041564425/job/164242037709): SUCCESS.
- Live log evidence records:
  - `eventName=pull_request`
  - `github.ref=refs/pull/305/merge`
  - `github.sha=89d11df0aca0db5cad10f4ff066dee5644919f5e` (synthetic merge commit)
  - candidate/head SHA `2fa65507c38f03ea787266ba1e5f761072eeaf02`
  - base SHA `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`
  - called reusable workflow path `.github/workflows/pass419-trusted-runner-proof.yml`
  - called workflow SHA `acb36618b0907273ba525804be60abdc1141cc58`
  - run ID `53041564425`, attempt `1`
  - PASS425 authenticated event/run context: PASS.
- PASS425 trusted-workflow adversarial test run on the review baseline: 17 passed, 0 failed, 0 skipped.
- PASS428 correction exact PR-head run [53043159163](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53043159163): SUCCESS at `2020e4984aafe6dfc0e0eb684d83f33aa8605372`.
- Validation job [164247306126](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53043159163/job/164247306126): SUCCESS.
- Trusted runner proof job [164247306436](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53043159163/job/164247306436): SUCCESS; PASS425 suite 18 passed, 0 failed, 0 skipped; immutable object acquisition, event-bound verification, and bounded Git object graph verification passed.
- Final PASS428 documentation-updated head `d188cc6a52b6839ce9abcfd2f7319143cb5d3b3a` exact PR-head run [53043296873](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53043296873): SUCCESS.
- Final-head validation job [164247722559](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53043296873/job/164247722559): SUCCESS.
- Final-head trusted proof job [164247723090](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53043296873/job/164247723090): SUCCESS; 18 tests passed, 0 failed, 0 skipped.
- Browser smoke: SKIPPED by explicit condition; not part of this review.

## Review findings

### F-01 — PASS427 repository identity binding

**Disposition: VERIFIED against the documented event contract and a live same-repository PR run.**

- The evaluator requires the exact repository name and numeric ID `1445644538` on the event root repository and PR head/base repository objects.
- Wrong/missing IDs, wrong names, null repository objects, fork head identity, unsupported PR actions, malformed SHAs and invalid PR numbers are rejected by adversarial tests.
- The live run demonstrates that the supported same-repository PR event has the required event fields and that the candidate SHA is distinct from the synthetic merge SHA.
- Scope limitation: fork-originated PRs are intentionally unsupported by this trusted proof. This must remain explicit; do not broaden the policy by trusting mutable PR API pointers as a replacement for the event payload.

### F-02 — expected context is not consumed by an end-to-end cryptographic verifier

**Disposition: HIGH / NOT VERIFIED.**

- PASS425 securely derives a run/event context and writes it for downstream use.
- The current trusted proof still runs the GitHub CLI invocation contract and post-cryptographic policy adapter as separate components; no successful real attestation certificate verification bound to the derived expected context was demonstrated in this pass.
- Artifact retrieval, exact subject digest binding, certificate/SAN binding, predicate verification, and the complete verifier-to-policy handoff remain to be demonstrated end-to-end.
- No claim is made that an attestation was created or cryptographically verified.

### F-03 — governance and independent review

**Disposition: BLOCKER for qualification.**

- PR #305 remains Draft and has zero formal reviews.
- Active ruleset #26550182 requires a PR but has `required_approving_review_count=0`; no required reviewers are configured.
- The canonical branch API reports `protected=false`. The active ruleset is present, but it does not enforce an approving review.
- This PASS428 is an internal implementation review, not independent security review.
- Do not merge the stacked PRs or start F-02 until independent review and required governance controls are established.

## PASS428 runtime-state correction

- A trusted-runner execution at head `1692ef142f8dd1285ff5e98ee0e0a0a9ae83fe86` failed at `PASS425_API_RUN_BINDING_MISMATCH` during expected-context derivation.
- The guard accepted only `runMetadata.status === "in_progress"`. The API status value at the exact failure instant was not captured in the job output; therefore the precise historical status is **NOT VERIFIED**.
- The adapter now accepts only `queued` or `in_progress`, while retaining exact run ID, attempt, event, repository, caller workflow path, and trusted workflow identity checks.
- Added an adversarial regression test proving that `queued` is accepted; completed/other status remains rejected.
- The static pool validator now enforces the narrow allowed-status contract and regression-test marker.
- Trusted reusable workflow is pinned to immutable revision `a1fb6ebfea0d366ebf38a802c30a802d748d509c`.
- Exact PR-head CI at `2020e4984aafe6dfc0e0eb684d83f33aa8605372` passed after the correction. The earlier failed run is retained as a known historical failure; it is not erased by the successful rerun.

## Documentation CI coverage

- `.github/workflows/pool-contract-validation.yml` now includes `docs/context/**`, `docs/checkpoints/**`, and `docs/reports/**` in both pull-request and push path filters.
- `scripts/validate-pool-contract.mjs` enforces these path filters, so Context Window/checkpoint/report changes are not silently omitted from the pool validation workflow.
- Exact PR-head run [53043468276](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53043468276) at `2fc11471eb2d47f421a4c2d2cd583da2cccc4699`: SUCCESS.
- Validation job [164248310311](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53043468276/job/164248310311): SUCCESS.
- Trusted runner proof job [164248310597](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53043468276/job/164248310597): SUCCESS; 18 tests passed, 0 failed, 0 skipped.

## Executor state

- Gemini dispatch controller on canonical `Основной`: NOT FOUND (404); dispatch NOT RUN.
- SentinelX: 0 connected hosts; 8 offline; 3 disabled; Free plan, one active slot. Capability check: `agent_offline`.
- Claude Server 3: NOT VERIFIED / NOT RUN.
- No credentials or secret values were read.

## Metrics and disposition

- PASS427 exact-head CI remains green at the reviewed source head.
- PASS428 includes a narrow source correction to tolerate the GitHub Actions run-status startup transition, plus one regression test and validator enforcement. Report/checkpoint/context are documentation artifacts.
- Actual engineering time: NOT RECORDED.
- Estimated engineering time: NOT RECORDED.
- Defects: no new code defect confirmed in this review; F-02 remains a material integration gap.
- Contour A: NOT ACCEPTED.
- Contour B: BLOCKED.

## Next bounded step

PASS429 must first close the governance prerequisite: establish an independent security reviewer and enforce at least one approving review on the canonical target branch/ruleset. Do not start the F-02 cryptographic consumer integration until that gate is evidenced. No ruleset mutation was performed in PASS428.
