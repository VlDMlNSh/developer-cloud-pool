# Pass 172 — GitHub-hosted runner probe enablement

Date: 2026-12-01
Status: PR CREATED; hosted runner execution NOT VERIFIED; agent dispatch NOT RUN.

## Target and scope
- Canonical base branch: `Основной`
- Target base SHA: `34e8c055d20874966382a9de1b0c4ed341a667d2`
- Implementation branch: `feat/pass172-runner-resource-probe-pr-validation-2026-12-01`
- Current head SHA: `51f7f764446b3b4a11037a9c4807d261ca2d65f9`
- PR #224: https://github.com/VlDMlNSh/developer-cloud-pool/pull/224

## Change
1. Added a narrow `pull_request` path trigger to the existing manual `runner-resource-probe.yml` workflow. It still has `workflow_dispatch` and `permissions: contents: read`.
2. Added a read-only capability probe step to the already-existing `pool-contract-validation.yml`, intended to measure:
   - runner OS/kernel, architecture, vCPU, memory and workspace disk;
   - /dev/kvm availability;
   - bubblewrap availability/version;
   - user and mount namespace availability.
3. No agent binaries, model SDKs, provider keys, secrets, write permissions or model execution are involved.

## CI / execution result
- PR #224 is OPEN / DRAFT / UNMERGED; mergeable true at last read.
- Commit status for head `51f7f764446b3b4a11037a9c4807d261ca2d65f9` returned `pending` with 0 statuses.
- `fetch_commit_workflow_runs` and Actions runs filtered by exact head returned no workflow runs.
- Therefore the runner probe has **NOT RUN / NOT VERIFIED**. No runner capacity or isolation claims are made.
- The separate workflow_dispatch-only workflow cannot be manually dispatched with the available GitHub connector surface; no dispatch API action is available. The PR-trigger approach is awaiting an actual Actions run.
- No direct workflow-dispatch workaround, merge, or branch protection bypass was attempted.

## Agent execution gate
- Issue #96 explicitly rejects workflow_dispatch as authority for agent dispatch; only a new top-level exact owner `/next` comment is a valid source, and dispatch is disabled until all gates pass.
- Issue #94 requires trusted controller, immutable target SHA, durable idempotent admission, lease/fencing/recovery, least-privilege worker, quotas, no-secret runtime and independent review.
- No approved Gemini controller exists on default branch. The current runner probe does not run agents.
- Claude Code first-executor route still lacks a connected qualified host / proven free provider route.
- Gemini: NOT RUN. Claude Code: NOT RUN. Provider calls: 0. Secret reads: 0.

## Governance and safety
- Base SHA remains `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Ruleset #26550182 requires PR and review-thread resolution but 0 approvals and no required status checks. Default branch protection endpoint reports `protected=false`.
- PR #224 remains draft; do not merge until actual CI, workflow security review and required governance are satisfied.
- No production writes, deployments, paid resources, secret access, provider dispatch, or Contour B work.

## Reuse First
Reused existing GitHub-hosted `ubuntu-24.04` runner workflow and existing contract validation workflow. No additional dependencies or runtime installed. A runner probe is a prerequisite measurement, not an agent.

## Metrics
- Code/workflow changes: 1 existing workflow + 1 read-only probe workflow trigger.
- Tests: no workflow run observed; NOT RUN.
- Agent roles: NOT RUN.
- Actual time: NOT MEASURED.
- Defects: none observed; no runtime test evidence yet.
- Critical path: get actual Actions run evidence -> qualify runner isolation -> owner-only controller and durable lease -> independent security/governance -> bounded agent wave.

## Next step
Resolve why PR #224 has no Actions run (verify Actions enabled, workflow event/path eligibility, and exact-head checks); then obtain real runner capability output. Do not dispatch models until Issue #94/#96 gates pass.

## Links
- PR #224: https://github.com/VlDMlNSh/developer-cloud-pool/pull/224
- Base workflow: https://github.com/VlDMlNSh/developer-cloud-pool/blob/feat/pass172-runner-resource-probe-pr-validation-2026-12-01/.github/workflows/pool-contract-validation.yml
- Resource probe workflow: https://github.com/VlDMlNSh/developer-cloud-pool/blob/feat/pass172-runner-resource-probe-pr-validation-2026-12-01/.github/workflows/runner-resource-probe.yml
- Issue #94: https://github.com/VlDMlNSh/developer-cloud-pool/issues/94
- Issue #96: https://github.com/VlDMlNSh/developer-cloud-pool/issues/96
- MediaHub map (separate project): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
