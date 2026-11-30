# Pass 150 — sandbox backend fit reassessment after hosted-runner denial (2026-11-30)

## Target and scope
- PR #188 current head at start: `5e615816ccfd837f32bda3692967ace4f2662b36`; base/default `Основной`: `565404f84b6b86afb4dc2d8fa939341f42df6eca`.
- Scope: Reuse First reassessment of candidate sandbox backends after Pass 149 proved user/mount/PID/network namespaces unavailable on standard Ubuntu 24.04 GitHub-hosted runners.
- Read-only architecture research and documentation only. No runtime, provider, credential, dispatch, resource provisioning or paid fallback.

## Reuse First findings
1. **Microsoft MXC** — useful typed policy/SDK and backend abstraction; not a drop-in escape from the Linux runner constraint. Its documented Linux default backend is Bubblewrap, which relies on unprivileged user namespaces. Other backends exist, but Linux runner compatibility and their required capabilities were not established in this pass. MXC explicitly distinguishes policy intent from actual backend enforcement; unsupported restrictions must be rejected rather than assumed.
   - https://github.com/microsoft/mxc
   - https://github.com/microsoft/mxc/blob/main/docs/backends/bwrap/bubblewrap-backend.md
   - https://learn.microsoft.com/en-us/windows/apps/develop/mxc/architecture
2. **Anthropic sandbox-runtime** — its upstream documentation explicitly describes EPERM failures for nested user namespaces, Bubblewrap, rootless Podman and related operations in constrained environments. It therefore corroborates the observed class of hosted-runner limitation; it does not remove the missing kernel capability. Candidate: RESEARCH only for policy/reference, not selected for this runner.
   - https://github.com/anthropics/sandbox-runtime
3. **Firecracker** — a stronger microVM boundary, but its upstream requirements include Linux KVM and read/write access to `/dev/kvm`; virtual machines require nested virtualization. This pass has no evidence that GitHub-hosted runners expose those facilities. Candidate: RESEARCH for a separately qualified KVM host only; not assumed runnable on hosted Actions.
   - https://github.com/firecracker-microvm/firecracker
   - https://github.com/firecracker-microvm/firecracker/blob/main/docs/dev-machine-setup.md
   - https://github.com/firecracker-microvm/firecracker/blob/main/docs/getting-started.md

## Decision
- Do not replace Bubblewrap with MXC on the same Linux runner and claim stronger isolation: its default Linux backend shares the same user-namespace prerequisite.
- Do not use Anthropic sandbox-runtime as a workaround for EPERM or enable a weaker nested-sandbox mode.
- Do not attempt Firecracker unless a separately authorized host has verified KVM, /dev/kvm, nested-virtualization policy, network/firewall controls and lifecycle ownership.
- No viable sandbox backend is currently qualified on the standard GitHub-hosted Ubuntu 24.04 runner. Keep it limited to source validation, static checks and synthetic tests.
- Executor architecture should expose a backend capability contract and fail closed when required isolation features are unavailable; backend selection must not silently weaken the task policy.

## Verification and governance
- Pass 149 exact merge-result CI: Pool Contract Validation run 46476432885 SUCCESS (probe 2/2, contract 42/42, child execution 7/7); D1 Ledger run 46476432895 SUCCESS (140/140). Runner probe showed user/mount/PID/network namespaces unavailable, Bubblewrap absent, cgroup v2 present, seccomp mode 0 / filters 0.
- Pass 150 itself is research/documentation only; no new CI run is claimed.
- PR #188 remains OPEN / DRAFT / UNMERGED; 0 formal reviews; independent security review NOT RUN.
- No secrets/provider calls/dispatch/executor launch/hosted D1 writes/deployments/merge/paid resources.
- Actual engineering time NOT MEASURED. Contour A BLOCKED / NOT ACCEPTED; Contour B DEFERRED.

## Next bounded step
Read-only inspect the approved executor host inventory and governance boundary, without connecting or issuing commands. If no already-authorized host with a documented isolation capability exists, keep execution blocked and continue only synthetic control-plane qualification. No host changes, secrets, dispatch, provider calls or provisioning.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md


## SentinelX executor-host inventory read-back (same pass)
- Read-only SentinelX host inventory: Free plan, one active-host slot, zero connected/operational hosts, one enrolled host offline (`Voktors-Mac-mini.local`; last connection 2026-11-17), and two hosts disabled by user in dashboard (`mh-dev-01`, `mh-dev-02`).
- No online host was available for capability/allowlist inspection. No command, browser session, file read, or host mutation was attempted. Offline host capabilities and approved writable/read paths remain NOT VERIFIED.
- The existing offline Mac mini is not treated as an authorized executor until it reconnects and its host ID, capabilities, exec mode, command allowlist and file_ops boundaries are revalidated. Disabled hosts are not targetable unless re-enabled by the owner in dashboard; no enablement was attempted.
- Result: no already-connected authorized isolated executor host is currently available. Continue synthetic/control-plane work only; do not dispatch or run untrusted code.
