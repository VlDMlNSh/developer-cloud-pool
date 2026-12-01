# Pass 172 — GitHub-hosted runner probe enablement

Date: 2026-12-01
Status: hosted runner probe VERIFIED; AI-agent dispatch NOT RUN.

## Target and scope
- Canonical base branch: `Основной`
- Target base SHA: `34e8c055d20874966382a9de1b0c4ed341a667d2`
- Implementation branch: `feat/pass172-runner-resource-probe-pr-validation-2026-12-01`
- Current head SHA: `51f7f764446b3b4a11037a9c4807d261ca2d65f9`
- PR #224: https://github.com/VlDMlNSh/developer-cloud-pool/pull/224
- Runner Resource Probe run #46721792130: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46721792130
- Pool Contract Validation run #46721792055: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46721792055

## Change
1. Added a narrow `pull_request` path trigger to the existing manual `runner-resource-probe.yml` workflow. It still has `workflow_dispatch` and `permissions: contents: read`.
2. Added a read-only capability probe step to the already-existing `pool-contract-validation.yml`, intended to measure:
   - runner OS/kernel, architecture, vCPU, memory and workspace disk;
   - /dev/kvm availability;
   - bubblewrap availability/version;
   - user and mount namespace availability.
3. No agent binaries, model SDKs, provider keys, secrets, write permissions or model execution are involved.

## CI / execution result
- PR #224 is OPEN / DRAFT / UNMERGED; head `3d6f5e0555247b626d2336f9bd1514dac3524c3c`, base `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Runner Resource Probe run #46721792130: SUCCESS; job #142908883017.
- Pool Contract Validation run #46721792055: SUCCESS; job #142908883784.
- Both runs executed against the PR head and used ephemeral GitHub-hosted Ubuntu 24.04 runners.
- Measured resource envelope on two separate jobs: 4 vCPU, 15 GiB RAM (about 14 GiB available at sample), 145 GiB root filesystem with 85–88 GiB available. OS Ubuntu 24.04.5; kernel 7.0.0; Node 22.23.5; Python 3.12.3.
- Isolation capability probe: `/dev/kvm present`; bubblewrap unavailable; unprivileged user namespaces unavailable; mount namespaces unavailable. KVM device presence alone does not qualify Firecracker/microVM execution; no microVM was started.
- Contract workflow: dispatch gate `false`; workflow YAML parse PASS; pool security validator PASS; `POOL_CONTRACT_VALIDATION=PASS`.
- Initial run logs wrote capability output only to job summary; workflow was amended to tee results to logs, then rerun. The final run produced inspectable measurements.
- The standalone workflow_dispatch-only workflow cannot be manually dispatched with the available GitHub connector surface; PR CI now gives real runner measurements without bypassing controller authority.
- No agent binaries, model SDKs, provider credentials or model calls were used.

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
- Tests: runner probe + contract validation both SUCCESS; no model/agent tests were run.
- Agent roles: NOT RUN.
- Actual time: NOT MEASURED.
- Defects: none observed; no runtime test evidence yet.
- Critical path: get actual Actions run evidence -> qualify runner isolation -> owner-only controller and durable lease -> independent security/governance -> bounded agent wave.

## Next step
Investigate a KVM-backed microVM option on GitHub-hosted runners (Firecracker or equivalent) without secrets, then qualify a minimal executor. In parallel, implement trusted owner-only controller and durable lease/fencing/recovery. Provider-backed agent execution remains blocked until an approved free route and credential isolation are verified.

## Links
- PR #224: https://github.com/VlDMlNSh/developer-cloud-pool/pull/224
- Base workflow: https://github.com/VlDMlNSh/developer-cloud-pool/blob/feat/pass172-runner-resource-probe-pr-validation-2026-12-01/.github/workflows/pool-contract-validation.yml
- Resource probe workflow: https://github.com/VlDMlNSh/developer-cloud-pool/blob/feat/pass172-runner-resource-probe-pr-validation-2026-12-01/.github/workflows/runner-resource-probe.yml
- Issue #94: https://github.com/VlDMlNSh/developer-cloud-pool/issues/94
- Issue #96: https://github.com/VlDMlNSh/developer-cloud-pool/issues/96
- MediaHub map (separate project): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md


## Pass 173 — KVM access qualification (2026-12-01)

- PR #224 head: `6d905df79408f65df0e9bcaf28da8ac20a37c99f`; base remains `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Runner Resource Probe #46722543937 SUCCESS; job #142911586219.
- Pool Contract Validation #46722543970 SUCCESS; exact same PR head.
- Actual runner findings: `/dev/kvm` device exists (root:kvm, mode 0660) but runner user has neither read nor write access (`KVM_READ=NO`, `KVM_WRITE=NO`). AMD `svm` flag is exposed. Passwordless sudo is available; cgroup v2 controllers include cpuset, cpu, io, memory, hugetlb, pids, rdma, misc, dmem. Current process seccomp is inactive or unknown. Firecracker jailer is not installed. Earlier same runner image probe found bubblewrap, user namespaces and mount namespaces unavailable.
- Decision: Firecracker is NOT QUALIFIED on the standard GitHub-hosted runner. KVM node presence is not KVM capability; do not change device permissions or bypass host policy. Do not attempt to start a VM. Need a separately authorized host exposing KVM access and the complete jailer/namespace/seccomp controls, or another approved isolation architecture.
- No agent binaries, model SDKs, provider credentials or model calls. Gemini/Claude Code NOT RUN. No secrets read, no deployment, no merge.
- Reuse First: Firecracker remains a mature Apache-2.0 candidate, but its documented KVM read/write prerequisite and production jailer requirements are unmet on this runner. No package installed.
