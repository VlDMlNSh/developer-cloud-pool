# Pass 175 — GitHub-hosted runner capability qualification (2026-12-02)

## Status
- Runner resource probe: VERIFIED (read-only, one GitHub-hosted Ubuntu 24.04 PR job).
- Pool contract validation: VERIFIED for PR #224 exact head.
- Sandbox suitability: NOT QUALIFIED; required isolation primitives are unavailable in the observed hosted runner.
- Gemini dispatch / four-agent execution: NOT RUN.
- Cloud Pool Contour A: NOT ACCEPTED. Contour B remains blocked.

## Immutable inputs
- Cloud Pool canonical branch: Основной
- Target/default HEAD: 34e8c055d20874966382a9de1b0c4ed341a667d2
- PR #224 branch: feat/pass172-runner-resource-probe-pr-validation-2026-12-01
- PR #224 HEAD: 6d905df79408f65df0e9bcaf28da8ac20a37c99f
- PR base SHA: 34e8c055d20874966382a9de1b0c4ed341a667d2

## Exact-head evidence
- Runner Resource Probe: run 46722543937, job 142911586219, event pull_request, exact PR head, conclusion SUCCESS.
- Pool Contract Validation: run 46722543970, job 142911586493, event pull_request, exact PR head, conclusion SUCCESS.
- Formal PR reviews: 0. PR #224 remains OPEN / DRAFT / UNMERGED.
- Combined commit-status contexts for PR head were empty; the two exact-head Actions workflow runs above are the positive CI evidence. Empty status contexts are not a pass.

## Observed hosted-runner facts
From job 142911586219:
- Ubuntu 24.04.5, runner image ubuntu-24.04 version 20261122.23.1, x86_64.
- AMD EPYC 9V74 host; 4 visible vCPU.
- 15 GiB RAM, 3 GiB swap, 84.69 GiB free workspace filesystem.
- /dev/kvm exists but current job identity cannot read or write it (KVM_READ=NO, KVM_WRITE=NO).
- cgroup v2 controllers observed: cpuset, cpu, io, memory, hugetlb, pids, rdma, misc, dmem.
- Passwordless sudo was reported by the probe; this is not itself a sandbox guarantee and grants no authorization to weaken host isolation.
- Process Seccomp state reported INACTIVE_OR_UNKNOWN.
- Firecracker jailer was not installed.

From exact-head Pool Contract Validation job 142911586493:
- KVM device: present.
- bubblewrap: unavailable.
- User namespaces: unavailable.
- Mount namespaces: unavailable.

## Engineering interpretation
- The hosted runner provides useful disposable compute for bounded CI and read-only probes.
- The observed runner is NOT qualified for Firecracker/microVM execution because KVM device access is denied and the Firecracker jailer is absent.
- It is also NOT qualified for a bubblewrap/user-namespace sandbox profile on this image because bubblewrap, user namespaces and mount namespaces are unavailable.
- These results do not prove all container-based execution impossible; they specifically block the tested isolation profiles. Any alternative must demonstrate an effective boundary, not rely on the presence of sudo, Docker CLI, or cgroup v2 alone.
- No agent, provider, secret, credential, or model runtime was invoked.

## Reuse First
- Reused the existing runner-resource-probe.yml and Pool Contract Validation workflow; no new dependencies or infrastructure.
- Decision: REUSE the ephemeral GitHub-hosted runner for safe CI and capability discovery; DEFER Firecracker and bubblewrap profiles on this observed host; do not BUILD a custom sandbox before evaluating existing supported hosted-runtime boundaries and their actual isolation properties.

## Security / governance
- Active ruleset #26550182 applies to refs/heads/Основной: PR required, deletion/non-fast-forward blocked, review-thread resolution required, but required approval count is 0 and there are no required status contexts. No bypass actors are configured.
- PR #224 has no formal reviews and remains draft; do not merge.
- Cloud Pool canonical default tree does not contain .github/workflows/gemini-batch-dispatch-controller.yml; Cloud Pool Issue #96 / #94 require a Cloud Pool-native controller and fail-closed admission. MediaHub's similarly named controller is in a separate repository and is not an authorized substitute.
- MediaHub PR #760 (fourth Gemini role) remains OPEN / DRAFT / UNMERGED at 56bfc1b9ef324e100b4b9bd6d770d0247e8301ed, with zero formal reviews. MediaHub main controller remains a separate control plane. No Gemini dispatch was attempted.
- No secrets read, provider calls, deployments, production mutations, paid resources, merges, or secret/variable existence claims.

## Next mission
1. Continue current-default reconciliation of the owner /next controller work (PR #188 / #218) and the Issue #96 event/identity contracts.
2. Keep the controller fail-closed until the Zizmor HIGH dangerous-triggers finding, provenance, independent security review, effective governance and exact-head CI are addressed.
3. Separately evaluate sandbox options that are actually available on GitHub-hosted runners; do not claim KVM, bubblewrap, user-namespace or microVM qualification from this probe.
4. Keep Agent 4 isolated in the MediaHub controller review track; no cross-repository controller substitution or dispatch.

## Time and metrics
- Actual engineering time: NOT MEASURED by the tools; no wall-clock work duration is asserted.
- New tests authored in this pass: 0.
- Exact-head workflow runs inspected: 2; both SUCCESS.
- Qualified agent executors added: 0.
- Security findings closed: 0.
- Dependencies added: 0.

## Technology Watch / OSS disposition
- GitHub's official hosted-runner documentation states that nested virtualization is not officially supported; any nested-VM use is experimental and carries no stability/performance/compatibility guarantee: https://docs.github.com/en/actions/concepts/runners/github-hosted-runners
- gVisor documents Systrap as its default platform, based on seccomp traps and not requiring host virtualization; its KVM platform requires KVM access and is best suited to bare-metal. Official references: https://gvisor.dev/docs/architecture_guide/intro/ and https://github.com/google/gvisor/blob/master/g3doc/architecture_guide/platforms.md
- Technology decision: REJECT Firecracker/KVM as a GitHub-hosted runner execution dependency; retain gVisor Systrap as WATCH / PoC candidate only. No binary installation, runtime deployment, dependency adoption, or untrusted workload execution occurred. The observed absence of user/mount namespaces and current-process Seccomp status INACTIVE_OR_UNKNOWN require a dedicated compatibility/security PoC before any qualification.
- License/activity/release/provenance and exact runner integration for a gVisor build were not fully evaluated in this pass; therefore no REUSE/ADOPT decision is made.
