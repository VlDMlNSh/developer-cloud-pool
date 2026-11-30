# Pass 149 checkpoint — Bubblewrap runner capability result

Date: 2026-11-30

- Target default branch HEAD: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Implementation branch/head: `feat/pass149-bubblewrap-hosted-runner-probe-2026-11-30` @ `23cdd23c3621c940d725fe4ab571ee7056bbeaf8`.
- PR #199: OPEN / DRAFT / UNMERGED; base `Основной` @ `34e8c055...`.
- Exact merge-result checked out by both CI jobs: `e7a2a38f10b1d6f3e0899c91702129a805b14b3d`.
- Pool Contract Validation run `46486241538`: SUCCESS; `POOL_CONTRACT_VALIDATION=PASS`.
- Bubblewrap Runner Capability Probe run `46486241779`: workflow SUCCESS, but structured environment result `final_state=BLOCKED`.
- Pinned upstream Bubblewrap v0.13.1 archive SHA-256 verified; source built successfully without setuid.
- AppArmor enabled; `apparmor_restrict_unprivileged_userns=1`; namespace probes failed writing `/proc/self/uid_map` with `Operation not permitted`.
- Bubblewrap failed loopback setup: `Failed RTM_NEWADDR: Operation not permitted`.
- cgroup v2 present but no delegated writable cgroup. Host seccomp mode 0 and NoNewPrivs 0.
- No policy relaxation, sysctl/AppArmor changes, cgroup writes, host-network fallback or untrusted code.
- Secrets 0; provider calls 0; dispatches 0; external destinations from sandbox 0; paid resources 0; deployments/merges/production writes 0.
- PR #199 formal reviews 0; inline threads 0. Independent security review NOT RUN.
- Contour A BLOCKED / NOT ACCEPTED; Contour B DEFERRED.
- Decision: current standard GitHub-hosted Ubuntu runner is not qualified for no-setuid Bubblewrap. Do not weaken host policy.
- Next: Pass 150 — evaluate Docker daemon/container candidate and strict separation from daemon socket/host, with only benign synthetic controls.
- Report: `docs/reports/2026-11-30-pass149-bubblewrap-runner-capability-result.md`.
- Context Window: `docs/context/GITHUB-CONTEXT-WINDOW.md`.
- Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
