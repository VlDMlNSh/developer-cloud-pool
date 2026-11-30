# Pass 151 — gVisor / KVM capability survey

Date: 2026-11-30

## Target and scope

- Contour: A only.
- Target default branch `Основной` HEAD: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Implementation branch/head: `feat/pass151-gvisor-kvm-runner-survey-2026-11-30` @ `d4eb07ea78496d7c6410b7022685af232c0d69cb`.
- PR #203: OPEN / DRAFT / UNMERGED; base `Основной` @ target SHA.
- Exact-head Pool Contract Validation run: `46489779415`; job `142098916019`; SUCCESS.
- Probe terminal state: `OBSERVED_NOT_QUALIFIED`.
- This pass was read-only: no runtime installation, daemon changes, host policy changes, containers/VMs, or task/model-supplied code.

## Reuse First — candidate assessment

### gVisor / runsc

- Upstream: https://github.com/google/gvisor; OCI runtime `runsc`.
- License: Apache-2.0 at repository level; dependency license policy is separately tracked upstream.
- Upstream maturity/activity: established Google-maintained application-kernel sandbox, active public repository with a substantial commit history and release cadence.
- Latest release observed in this pass: `20261026.0`, published 2026-10-28.
- Default platform: `systrap`; it uses seccomp signal interception and does not require hardware virtualization or `/dev/kvm`.
- KVM platform is an optional alternative; it requires an accessible `/dev/kvm`. gVisor docs note that systrap is often preferable inside a VM, while nested KVM is not the preferred configuration.
- gVisor is a stronger candidate than building a custom syscall virtualization layer, but still requires qualification of its runtime setup, privileges, filesystem/Gofer boundary, network mode, resource limits, lifecycle, and host integration.

### Alternatives and decision

- REUSE / QUALIFICATION CANDIDATE: gVisor/runsc. Prefer upstream OCI runtime over a bespoke application-kernel implementation.
- DO NOT SELECT: gVisor KVM platform on this standard runner at present; `/dev/kvm` exists but is inaccessible to the workflow user.
- DO NOT BUILD: custom syscall virtualization or a new application kernel.
- Docker remains defense-in-depth only; its rootful daemon authority and shared host kernel remain separate risks.
- MicroVM/nested virtualization remains a future research option only; GitHub states nested virtualization is technically possible but not officially supported and is experimental.

## Implementation

Added:
- `scripts/gvisor-kvm-runner-survey.py` — bounded, read-only survey of runsc presence, Docker runtime registration, KVM device access, CPU virtualization flags, KVM modules/nested flag, seccomp actions, AppArmor and user-namespace settings.
- Updated `.github/workflows/pool-contract-validation.yml` to run the probe only for the dedicated Pass 151 branch prefix.
- Workflow retains `contents: read`, checkout action pinned to immutable SHA, and `persist-credentials: false`.

The probe does not install runsc, edit Docker daemon configuration, restart services, create containers/VMs, alter AppArmor/sysctl/cgroups, or invoke task/model code. The KVM ioctl is attempted only if the device is both readable and writable; this runner did not meet that condition, so the ioctl was NOT RUN.

## Actual GitHub-hosted Ubuntu 24.04 observations

- Kernel: `7.0.0-1020-azure`; architecture: `x86_64`.
- CPU virtualization flag: `svm` (AMD virtualization extension exposed in CPU flags).
- `/sys/module/kvm` and `/sys/module/kvm_amd`: present.
- `/sys/module/kvm_amd/parameters/nested`: `1`.
- `/dev/kvm`: exists, but workflow user has neither read nor write access; KVM API ioctl NOT RUN.
- `runsc`: not installed / not found in PATH.
- Docker runtimes: `io.containerd.runc.v2`, `runc`; no `runsc` runtime registered.
- Seccomp actions include `trap`; current workflow process Seccomp mode is 0.
- AppArmor enabled: `Y`.
- `apparmor_restrict_unprivileged_userns=1`.
- `unprivileged_userns_clone=1` (this sysctl alone does not prove a user namespace can actually be created).
- Pass 149 independently attempted unprivileged user namespace creation on the same runner image and received `Operation not permitted` while writing `/proc/self/uid_map`. Do not infer that the sysctl value overrides the AppArmor/namespace denial.

## Interpretation

- KVM: NOT AVAILABLE to this workflow identity despite the kernel module, CPU flag, nested parameter and device node being present. Device permissions are the decisive observed blocker.
- gVisor systrap: the lack of /dev/kvm does not rule it out because systrap does not require KVM. However, runsc is absent and no runtime execution was attempted. The rootless runsc path relies on user namespaces; Pass 149's observed namespace denial is a material blocker for that route.
- Rootful Docker + runsc integration could be a distinct route, but it requires installing/configuring runsc and changing daemon runtime configuration/restarting Docker. That was deliberately not attempted in this read-only pass. It would also retain rootful Docker daemon authority in the workflow job.
- Therefore gVisor is a promising Reuse First candidate, not a qualified sandbox on this runner.

## Verification

- Pool Contract Validation run [46489779415](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46489779415): SUCCESS.
- Exact tested implementation head: `d4eb07ea78496d7c6410b7022685af232c0d69cb`.
- Exact PR base: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Python `py_compile`: PASS in CI.
- Pool security contract validator: `POOL_CONTRACT_VALIDATION=PASS`.
- Read-only survey step: SUCCESS and emitted the observations above.
- PR #203 formal reviews: 0; inline review threads: 0; independent security review NOT RUN.
- No secrets read, provider/model calls, dispatches, task code, container/VM launches, host-policy changes, deployment, merge, production writes or paid resources.
- D1 suite: NOT RUN (no D1/ledger files changed).

## Decision

- Survey implementation and exact-head CI: VERIFIED.
- gVisor/runsc as Reuse First candidate: QUALIFICATION CANDIDATE.
- gVisor sandbox on current runner: NOT QUALIFIED.
- KVM platform on current runner identity: BLOCKED by inaccessible `/dev/kvm`.
- Rootless runsc path: BLOCKED / NOT VERIFIED due user-namespace restrictions; prior Pass 149 observed uid_map denial.
- Rootful runsc integration: NOT RUN; requires host Docker daemon mutation and is outside this pass.
- Contour A: BLOCKED / NOT ACCEPTED.
- Contour B: DEFERRED.

## Next bounded pass

Pass 152: review gVisor's rootless and Docker integration trust boundaries against the existing executor lifecycle and artifact contract. Determine whether a no-host-policy-change execution path is possible on the free runner; otherwise record the exact external capability gap and keep dispatch disabled. No untrusted workload execution until an independent security design and an enforceable isolation boundary are proven.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md

## References

- gVisor upstream: https://github.com/google/gvisor
- gVisor latest releases: https://github.com/google/gvisor/releases
- gVisor license: https://github.com/google/gvisor/blob/master/LICENSE
- gVisor platform selection: https://gvisor.dev/docs/user_guide/platforms/
- gVisor rootless model: https://gvisor.dev/docs/user_guide/rootless/
- gVisor security model: https://gvisor.dev/docs/architecture_guide/security/
- GitHub-hosted runners and nested virtualization: https://docs.github.com/en/actions/concepts/runners/github-hosted-runners
