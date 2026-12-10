# Pass 282 — constrained Docker user namespace proof

Date: 2026-12-10

## Status

**VERIFIED: non-root user namespace creation in a constrained Docker container on the GitHub-hosted runner. NOT QUALIFIED: Chromium browser sandbox. Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.**

This pass adds a narrowly scoped, one-purpose capability proof. It does not qualify a browser worker, run Chromium inside Docker, or authorize untrusted code execution in the workflow job.

## Target and scope

- Repository: `VlDMlNSh/developer-cloud-pool`
- Working branch: `ops/agent-browser-runner-setup-2026-12-10`
- Corrected code target: `f8d08c0cf20f4a647148c2ef640ca44fbb28ab92`
- Parent: `17e6e52326aa014eb540a7370ac5238159de37cd`
- Canonical `Основной`: `c0ab6a2e610901e3f070c59e895897416416c9a1`
- DoD: test only `CLONE_NEWUSER` under pinned seccomp-derived policy; non-root container; no network; no capabilities; no-new-privileges; read-only rootfs; bounded resources; independently inspect configuration and uid/gid maps.

## Reuse First and security design

- Reused the existing Docker Runner Boundary Probe design from Pass 150, which already proved bounded synthetic container configuration using a pinned Ubuntu image digest. Historical run [46488963177](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46488963177) returned `PROBE_PASS_NOT_SANDBOX_QUALIFICATION`.
- Retained Agent Browser 0.45.0 as the browser CLI; Chromium execution was not part of this pass.
- Seccomp base: Moby `seccomp/default.json` pinned at signed commit `9ee3204f0d0cfa19ca2c6a7b0fcf5a2b353954ae`. Original file SHA-256 `3320527d4568265ac97a077609b1bfd4cfd0d789eeb9239b7e094b1526675406`; blob `9c0fcd1c2ab524e1044af172b003b8b5563388f5`; Apache-2.0.
- The generated test policy preserves `SCMP_ACT_ERRNO` default and adds a single `unshare` rule using `SCMP_CMP_MASKED_EQ` so that the namespace flag mask equals `CLONE_NEWUSER`. No `setns` or `clone` syscall exception was introduced. The generated profile was 23,076 bytes.
- Workflow is push-only on the trusted working branch plus manual `workflow_dispatch`; it has no `pull_request` event because the job can control a host-root-equivalent Docker daemon. Token permission is `contents: read`; checkout does not persist credentials.

## First attempt and correction

- Initial code commit `17e6e52326aa014eb540a7370ac5238159de37cd` triggered Docker proof run [48540949054](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48540949054), job 149132641927: FAILED before the container started.
- The harness incorrectly expected a tmpfs mount to be listed as a normal bind mount in Docker's `Mounts` array. The runner returned no bind/volume mounts (as intended), so the assertion rejected a valid configuration. The user-namespace syscall was not attempted in that run.
- Fixed only the introspection assertion in commit `f8d08c0cf20f4a647148c2ef640ca44fbb28ab92`. No sandbox, seccomp, AppArmor, privilege or network restriction was weakened.

## Successful user-namespace proof

- Corrected exact-head Docker run [48541270009](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48541270009), job [149133706874](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48541270009/job/149133706874): SUCCESS.
- Docker: 28.0.4; daemon rootful; cgroup v2; Docker security options observed: AppArmor, built-in seccomp and cgroup namespace. Kernel reported by daemon: 7.0.0-1018-aws.
- Base image: `ubuntu@sha256:9a04f13b3f80ef056361e30868593b1cfd2279fe19e4081cb93a90bf56819d6a`; inspected image ID `sha256:2b147973fd863c93ced60f325461fe0e262b91317b008e6a2d961f13e81af0e4`.
- All Docker configuration assertions passed:
  - `NetworkMode=none`
  - read-only root filesystem
  - `CapDrop=ALL`
  - `no-new-privileges=true`
  - non-root `65532:65532`
  - custom seccomp file derived from the immutable Moby source
  - no bind/volume mounts
  - private PID namespace
  - bounded PIDs (32), memory (128 MiB), CPU (0.5), tmpfs `/tmp` (16 MiB)
  - no privileged mode
- In-container process successfully ran `unshare --user --map-root-user` and emitted:
  `USERNS_PROOF inside_uid=0 inside_gid=0 uid_map=0:65532:1 gid_map=0:65532:1 no_new_privs=1`.
- Workflow final state: `USERNS_PASS_NOT_CHROMIUM_SANDBOX_QUALIFICATION`.
- No task/model-supplied code or Chromium was executed.

### Network boundary nuance

The proof container itself had Docker `NetworkMode=none`. The workflow job was not globally offline: it fetched the pinned seccomp JSON over HTTPS, pulled the pinned Ubuntu image, and built a disposable image installing `util-linux` from Ubuntu repositories before starting the proof container. This is not evidence of workflow-wide egress isolation.

## Separate Agent Browser runner smoke

- Exact-head Agent Browser Runner Smoke run [48541269991](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48541269991), job 149133706929: SUCCESS.
- Ordinary local browser control passed.
- Separate-UID and loopback-only network-namespace Chromium launches still failed with `No usable sandbox!`.
- Host runner's unprivileged user namespace probe remained UNAVAILABLE; cgroup v2 root and subtree control remained non-writable.
- Therefore Docker's successful user namespace proof is a separate, stronger container-specific capability result; it does not retroactively qualify the host-context Chromium launch.

## Governance and CI

- Exact-head push workflows at corrected SHA `f8d08c0cf20f4a647148c2ef640ca44fbb28ab92`: Docker User Namespace Proof and Agent Browser Runner Smoke both SUCCESS.
- Exact-head `pull_request` workflow query returned no runs; PR-event CI / Pool Contract Validation for this head NOT VERIFIED.
- PR #246 OPEN/DRAFT/UNMERGED; head `f8d08c0cf20f4a647148c2ef640ca44fbb28ab92`; base `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`; 76 commits / 37 files; mergeable=false; formal reviews 0; review threads 0.
- PR #247 OPEN/UNMERGED; head `72addb0c12806b60f48e39920d627696cb7e563f`; base canonical; 2 files; mergeable=true; formal reviews 0; review threads 0.
- Active ruleset 26550182 targets `refs/heads/Основной`, requires PR and resolved review threads, has 0 required approvals and no bypass actors. Classic branch endpoint reports `protected=false`; discrepancy remains.
- Issues #1 and #5 OPEN. Canonical Gemini dispatch controller absent; Gemini roles NOT RUN. Claude Code server 3 NOT VERIFIED.
- No dispatch, merge, deployment, production action, secret read, account/key interaction, or Contour B work.

## Metrics and residual risks

- Files added: 2; one script assertion correction; no deletions relative to Pass 281.
- Docker userns: VERIFIED for this GitHub-hosted Docker runner and this test profile.
- Chromium sandbox: NOT RUN inside container; browser Worker NOT QUALIFIED.
- Workflow-wide network egress: NOT VERIFIED; the proof container alone was network-none.
- Independent security review: NOT RUN.
- Actual engineering time: NOT MEASURED. Completion percentage: NOT REPORTED.
- Residual: Docker daemon control remains host-root-equivalent; this job must never be enabled on untrusted `pull_request` code. The test proves only user namespace mapping, not a complete process sandbox, seccomp coverage for Chromium, or resistance to kernel/runtime escape.

## Next step

Add a pinned Chromium/Chrome for Testing binary to the disposable container and launch only a local synthetic page. Do not use `--no-sandbox`, privileged mode, `SYS_ADMIN`, unconfined seccomp/AppArmor, host networking/IPC, or a setuid helper without separate review. Verify the browser's own `chrome://sandbox` view and renderer process state (`Seccomp`, `NoNewPrivs`, namespaces) before claiming sandbox activation. Keep the test container non-root, cap-drop all, no-new-privileges, read-only and network-none. If host AppArmor or kernel policy blocks it, stop and record the result without weakening host policy.

Canonical MediaHub OS map (reference only; no Contour B work): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
