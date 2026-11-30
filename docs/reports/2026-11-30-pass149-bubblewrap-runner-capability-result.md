# Pass 149 — Bubblewrap capability probe on GitHub-hosted Ubuntu 24.04

Date: 2026-11-30

## Target and scope
- Contour: A only.
- Target default branch `Основной` HEAD: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Implementation branch: `feat/pass149-bubblewrap-hosted-runner-probe-2026-11-30`.
- Implementation head: `23cdd23c3621c940d725fe4ab571ee7056bbeaf8`.
- PR #199: OPEN / DRAFT / UNMERGED; targets the default branch at the target SHA above.
- Exact merge-result exercised by both CI jobs: `e7a2a38f10b1d6f3e0899c91702129a805b14b3d`.
- Bounded objective: verify (not assume) unprivileged namespace, filesystem and network isolation capability on the actual free GitHub-hosted `ubuntu-24.04` runner. No implementation was activated as an executor.

## Reuse First
- Selected candidate: upstream `containers/bubblewrap` v0.13.1, a mature low-level sandbox building block. The upstream repository metadata reports license `NOASSERTION`; the exact v0.13.1 `COPYING` file is GNU LGPL 2.1.
- Tag `v0.13.1` tag-object SHA: `46ec5c413a3c1da265624ddac3a715b4d1bc487d`; target commit: `362936aea0d5c6e70f7af75d2d44b5a914cb4ba2`; GitHub tag signature verification: valid.
- Release archive SHA-256 pinned and checked before build: `0e85c8702248b8dd64144f594147553650cdd0e4c951690345faace79c217c4d`.
- Built from source on the ephemeral runner, without setuid; no persistent runner installation and no project runtime dependency added.
- Bubblewrap is not a ready-made complete isolation policy: it is a low-level primitive whose security properties depend on the exact namespaces, mounts, environment and capabilities supplied by the caller.
- Prior candidates retained for later comparative review: NsJail (namespace/cgroup/seccomp support; likely affected by the same user-namespace restriction), gVisor (separate runtime/compatibility work). No alternative was silently substituted when Bubblewrap was blocked.

## Probe implementation
Added:
- `.github/workflows/bubblewrap-runner-capability-probe.yml`
- `scripts/sandbox-capability-probe.py`

Workflow controls:
- Runs only on PR changes to the probe workflow/script, on GitHub-hosted `ubuntu-24.04`.
- Workflow and job permissions are `contents: read`; checkout uses an immutable action SHA and `persist-credentials: false`.
- Builds the pinned upstream archive after checksum verification.
- Refuses a setuid Bubblewrap executable.
- Probes user, mount, PID, IPC, UTS, network and cgroup namespaces.
- Reads AppArmor, seccomp, user namespace and cgroup v2 observations without writing any policy/configuration.
- If Bubblewrap can start a candidate boundary, runs only repository-owned synthetic checks: loopback-only interface, host-only loopback listener negative control, host workspace canary invisibility, host PID invisibility, read-only `/usr`, writable temporary filesystem and `NoNewPrivs`.
- Unsupported capabilities are recorded as `BLOCKED`; the workflow never falls back to host networking or privileged/setuid execution.

## Live runner observations
Runner image:
- OS label: `ubuntu24`; image version: `20261122.23.1`; kernel: `7.0.0-1020-azure`.
- AppArmor enabled: `Y`; current profile observation: `unconfined`; `apparmor_restrict_unprivileged_userns=1`; `unprivileged_userns_clone=1`.
- Host seccomp: mode `0`; filters `0`; `NoNewPrivs=0`.
- cgroup v2: present with controllers `cpuset,cpu,io,memory,hugetlb,pids,rdma,misc,dmem`; cgroup root not writable/delegated to the job user.

Namespace probes:
- User, mount, PID, IPC, UTS, network and cgroup: all `BLOCKED`.
- Each `unshare` attempt failed while writing `/proc/self/uid_map`: `Operation not permitted`.

Bubblewrap attempt:
- Build and version verification succeeded (`bubblewrap 0.13.1`).
- Boundary creation failed while bringing up loopback: `bwrap: loopback: Failed RTM_NEWADDR: Operation not permitted`.
- Probe result: `final_state=BLOCKED`.
- This is direct live evidence that the current standard runner security/capability configuration does not permit this no-setuid Bubblewrap boundary. AppArmor is enabled and its unprivileged-userns restriction flag is set; the probe does not claim that this single flag is the only cause of both kernel denials.

## Verification
- Pool Contract Validation run [46486241538](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46486241538): SUCCESS; runner log explicitly checked out exact merge-result `e7a2a38f10b1d6f3e0899c91702129a805b14b3d`; `POOL_CONTRACT_VALIDATION=PASS`.
- Bubblewrap capability probe run [46486241779](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46486241779): workflow/job SUCCESS; runner log checked out the same exact merge-result, built Bubblewrap and ran the probe. The environment result inside its structured report is **BLOCKED**, not QUALIFIED.
- Local Python syntax check: PASS on the probe script development copy. Full local sandbox test: NOT RUN; host Bubblewrap/runtime is not the target runner.
- Exact current PR #199 reviews: 0; inline review threads: 0.
- D1 suite: NOT RUN (no D1 proof files/schema changed; not part of the bounded probe scope).

## Safety and governance
- Secrets referenced/read: 0.
- Provider/model calls: 0.
- External network destinations contacted from within the candidate sandbox: 0.
- Untrusted task/model code executed: 0.
- Sysctl/AppArmor policy changes: 0.
- cgroup writes: 0.
- Dispatches/executor launches outside this repository-owned probe: 0.
- Deployments, merges, production mutations and paid resources: 0.
- No sudo was used to relax policy, no sysctl was changed, no setuid binary was used, and no host-network fallback was attempted.
- Ruleset #26550182 remains active for `refs/heads/Основной`: PR required, zero required approvals, review-thread resolution required, no bypass actors. Independent security review remains a project acceptance gate and was NOT RUN.
- Current exact `POOL_DISPATCH_ENABLED` value remains NOT VERIFIED; CI only asserts it is not literal `true`.

## Decision and residual boundary
- Bubblewrap v0.13.1: REUSE/ADAPT candidate, but runner fit is **BLOCKED** on this standard GitHub-hosted Ubuntu profile.
- Do not enable this Bubblewrap path on the current runner and do not attempt to weaken runner policy.
- Namespace-only sandboxing would still share the host kernel even if it worked; this probe never claimed VM-level isolation or complete executor qualification.
- Contour A remains BLOCKED / NOT ACCEPTED. Contour B remains DEFERRED.

## Next bounded pass
Pass 150: assess the runner-provided Docker daemon as a distinct candidate, using only benign synthetic workloads. Verify daemon ownership/access boundaries and that the task container receives no Docker socket or host mounts; test `--network none`, read-only root filesystem, all capabilities dropped, no-new-privileges, PID/memory/CPU limits and artifact export. Treat Docker daemon control as host-root authority and reject the design if that authority can cross into the task container. No untrusted code, credentials, provider calls, dispatch, deployment or paid resources.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md

## References
- Bubblewrap upstream: https://github.com/containers/bubblewrap
- Bubblewrap v0.13.1 release: https://github.com/containers/bubblewrap/releases/tag/v0.13.1
- Bubblewrap v0.13.1 license file: https://github.com/containers/bubblewrap/blob/v0.13.1/COPYING
- GitHub-hosted runner specifications: https://docs.github.com/en/actions/reference/runners/github-hosted-runners
- GitHub Actions security guidance: https://docs.github.com/en/actions/reference/security/secure-use
