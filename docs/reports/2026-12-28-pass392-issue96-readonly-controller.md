# PASS392 — trusted Issue #96 read-only controller

Date: 2026-12-28

Status: VERIFIED (implementation contract, local tests and exact-head CI); NOT RUN (live issue-comment event); NOT QUALIFIED (hosted admission, runtime deployment, executor dispatch).

## 1. Target and scope

- Canonical Cloud Pool branch `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Working code PR: [#288](https://github.com/VlDMlNSh/developer-cloud-pool/pull/288).
- PR branch: `integration/pass386-d1-proof-rebase-canonical-2026-12-27`.
- Target before this pass: `17fe443cd7e2e5c1473b00961e11bf2b329d04ed`.
- Final source head: `37d6b6d3b37557265c54d83ce4caacf8d2c896f9`.
- Base remains canonical SHA above. PR #288 remains OPEN / DRAFT / UNMERGED.
- Owner control surface: Issue #96, OPEN.

Bounded scope: add a trusted-main owner event probe for exact Issue #96 `/next` comments. The controller is read-only. No D1 writes, dispatch, provider calls, workflow chaining, merge or deployment are in scope.

## 2. Implementation

### Workflow

Added `.github/workflows/next-event-controller.yml` to PR #288.

- Trigger: `issue_comment` / `created` only.
- Job runs only for exact repository `VlDMlNSh/developer-cloud-pool`, canonical ref `refs/heads/Основной`, Issue #96 (not a PR), exact comment body `/next`, owner comment numeric ID `157891068`, `author_association=OWNER`, and workflow actor ID `157891068`.
- Permissions are limited to `actions: read`, `contents: read`, `issues: read`.
- No `workflow_dispatch`, `workflow_run`, or schedule trigger; no write permissions or repository secret references.
- Checkout is pinned to `github.sha` with `persist-credentials: false`; both external Actions references are full commit-SHA pinned.
- Node.js is pinned to 24.9.0.
- The ephemeral `github.token` is exposed only to the API read step as `GITHUB_TOKEN`.

### Controller entrypoint

Added `scripts/issue96-readonly-controller.mjs`.

- Reads the runner event payload and environment.
- Uses the existing fixed-origin, bounded GitHub API GET client and existing API collector.
- Independently cross-checks the API-derived envelope with the runner event context using the existing strict envelope verifier.
- Returns only the decision, source comment ID, target SHA, workflow run ID, envelope digest, and explicit false/NOT RUN flags. It does not expose the raw envelope.
- Writes a small GitHub Step Summary only; no durable D1 insert, state mutation, child dispatch, or result callback.
- On any missing/mismatched identity, ref, run, workflow metadata, or API response, the entrypoint fails closed.

### Governance contract tests

Updated `scripts/validate-pool-contract.mjs` to include the new workflow in the pinned-action audit and require the exact Issue #96 owner/ref/body gates, read-only permissions, the fixed entrypoint, and the non-dispatching contract.

Updated the D1 proof `npm run check` to syntax-check the new entrypoint and API collector.

### Reuse First

Reused the existing bounded GitHub API client, API attestation collector, strict envelope verifier, pinned Node runtime and GitHub Actions runner. No new package, framework, third-party action, provider adapter or credential was added.

## 3. Exact-head CI

Both workflows ran on exact PR #288 head `37d6b6d3b37557265c54d83ce4caacf8d2c896f9`:

- [Isolated D1 Ledger Proof — run 52367005838](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52367005838), job 161973149048: SUCCESS. 11/11 test files, 164/164 tests. The owner/API regression suite is 5/5. `npm run check` syntax-checks the worker, API collector and controller entrypoint. Pinned zizmor 1.33.1 completed without findings on the D1 validation workflow.
- [Pool Contract Validation — run 52367005889](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52367005889), job 161973150712: SUCCESS. Ruby YAML parse passed for the new workflow; all external Actions references were full-SHA pinned; static validation printed `Issue #96 controller is owner-bound, read-only and non-dispatching` and `POOL_CONTRACT_VALIDATION=PASS`.
- Optional Chrome lifecycle job 161973152568 was SKIPPED and is not controller, browser-console or executor evidence.

## 4. Important activation boundary

GitHub documents that an `issue_comment` workflow uses the last commit on the default branch and the default branch ref, and the workflow file must exist on the default branch before that event can trigger it. The `github.actor_id` context is a string containing the account ID.

Sources:
- https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows
- https://docs.github.com/en/actions/reference/workflows-and-actions/contexts

The new workflow currently exists only on PR #288's working branch. It is not present in the canonical `Основной` tree and is therefore NOT ACTIVE. No real Issue #96 event was submitted to it. The two successful PR CI workflows validate syntax/contracts and local synthetic tests; they do not prove a live webhook run.

## 5. Governance and qualification boundaries

- PR #288 remains OPEN / DRAFT / UNMERGED; mergeable=true; formal reviews: 0.
- Active ruleset #26550182 applies to `refs/heads/Основной`; approving review count is configured as 0, review-thread resolution is enabled, and no bypass actors are configured.
- Independent/external review remains deferred by owner direction in Issue #96 comment #6974279341 until Cloud Pool can run its own bounded review workflow. CI is not independent review.
- Issue #96 remains OPEN. This controller does not persist the comment ID or admission decision in D1.
- Hosted D1, trusted production clock, production issuer/executor identity, leases/fencing/recovery, durable outbox, cross-repository Gemini sender, result collector, quota/account qualification and remote UI are still NOT QUALIFIED / NOT IMPLEMENTED.
- MediaHub PR #767 remains OPEN / DRAFT / UNMERGED and is unchanged. No Cloud Pool sender or receiver bridge is active.
- No secret values or provider credentials were read. The new workflow's ephemeral token was not exercised because the workflow is not in canonical default branch. No live event, provider call, dispatch, hosted D1 write/migration, deployment, merge or production mutation occurred.
- Gemini agent tasks: NOT RUN.
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.

## 6. Metrics

- New files: 2 (workflow, controller entrypoint).
- Updated source/test/contract files: 3 (API suite, contract validator, D1 package scripts).
- New tests: 2 (read-only controller wrapper and bounded GET-only API client); exact-head suite total 164 PASS / 0 FAIL.
- CI workflows: 2 SUCCESS on final head.
- Added dependencies: 0.
- External Actions references: 2, both pinned to full commit SHAs.
- Measured CI execution window from Actions log timestamps: approximately 19 seconds for D1 proof and 4 seconds for Pool Contract Validation. Engineering elapsed time was not instrumented.

## 7. Next critical path

After this read-only controller is independently reviewed and accepted for integration, qualify the hosted durable data plane and trusted runtime identity/clock. Then add atomic owner-comment admission and lease/fencing/recovery under a fail-closed feature gate. Only after those gates should the fixed Gemini receiver sender and result/artifact reconciliation be introduced. Keep executors on GitHub-hosted ephemeral runners; do not activate Colab or Contour B.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
