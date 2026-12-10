# Pass 283 — Chromium sandbox proof and host user-namespace policy blocker

Date: 2026-12-10

## Status

**VERIFIED: exact-head runner smoke and constrained Docker configuration. FAILED: Chromium sandbox proof on this hosted runner context. BLOCKED: browser-worker qualification. Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.**

This pass tested Chromium itself inside the previously proven Docker user-namespace pattern. Docker container security assertions passed, but the host/container policy denied the user-namespace syscalls required by Chromium. No security boundary was weakened to force a pass.

## Target and scope

- Repository: VlDMlNSh/developer-cloud-pool
- Working branch: ops/agent-browser-runner-setup-2026-12-10
- Target/code SHA: f2c6be6974de761b917fc934b584648668dbf102
- Parent: f31906ec617a5eff276c3de07e2cb1ae88194a63
- Canonical Основной: c0ab6a2e610901e3f070c59e895897416416c9a1
- DoD: pinned Chrome identity, immutable seccomp provenance, local-only fixture, network-none non-root container, all capabilities dropped, read-only rootfs, no-new-privileges, bounded resources, no host mounts, evidence of userns and seccomp sandbox. No sandbox bypass or host policy weakening.

## Reuse First and security design

- Retain Vercel Labs Agent Browser 0.45.0 (Apache-2.0) as the existing browser control CLI.
- Retain Chrome for Testing 160.0.8195.19; executable SHA-256 eee6647fcd39aee31cbc3e343fc9bf36193baf72d7d984bd6cbf4d131711fcf9. The official Chrome archive was fetched into a disposable build context, binary digest and exact version checked, and no chrome-sandbox setuid helper was accepted.
- Seccomp base is Moby profiles/seccomp/default.json at signed immutable commit 9ee3204f0d0cfa19ca2c6a7b0fcf5a2b353954ae. Source SHA-256 3320527d4568265ac97a077609b1bfd4cfd0d789eeb9239b7e094b1526675406; Apache-2.0.
- Chromium Linux user-namespace initialization uses clone(CLONE_NEWUSER | SIGCHLD) and then unshare(CLONE_NEWUSER). The proof extends the Moby profile only for x86_64 to permit clone/unshare when the namespace-flag mask equals CLONE_NEWUSER. No setns rule, unrelated namespace bit, SYS_ADMIN, privileged mode, or unconfined policy was added. Chromium sandbox design and its namespace/Seccomp-BPF layers are described in upstream Chromium sources.
- Runtime container configuration: NetworkMode none; read-only rootfs; cap-drop ALL; no-new-privileges; non-root UID/GID 65532; custom pinned-derived seccomp profile; no host bind/volume mounts; private PID namespace; 128 PIDs, 1 GiB memory, 1 CPU, 64 MiB shm, 256 MiB tmpfs; no privileged mode.
- The workflow is push/workflow_dispatch only on the trusted working branch, with contents:read and checkout persist-credentials:false. It does not trigger on pull_request because Docker daemon control is host-root-equivalent.

## Code and harness corrections

Pass 283 was developed through these commits:
- 3baa67dd8c1b2ed1f2d2403daca018e4bb356f81 — added the Chromium verifier.
- f847f6bc9e1672dbfec3d117d854f57a20e9f94f — added the Docker driver.
- da7089c6cc2835d9ee0dd50d1919c10b8f3bdb40 — added the trusted-branch workflow.
- e22553dbd6fb3f707ab0181ff679b8f72ebb81a9 — fixed missing sys import discovered before image build.
- 81a03cbad58bab361841b483389acf6ab6bb2985 — split Chrome archive, digest, version and dependency checks to isolate build failures.
- 0ce90b52384e8e56f8478823a0d2b849bd16defa — corrected shell variable expansion in the Dockerfile identity checks.
- f31906ec617a5eff276c3de07e2cb1ae88194a63 — made Chromium stderr diagnostics capture both head and tail.
- f2c6be6974de761b917fc934b584648668dbf102 — added direct clone/unshare syscall probes and kernel/AppArmor indicators.

The initial NameError, build-command quoting defect and first image-check failure were harness defects, not sandbox results. They were corrected without relaxing the security controls.

## Exact-head CI and observed behavior

### Agent Browser Runner Smoke

- Run 48547276392, job 149154637629: SUCCESS on exact SHA f2c6be6974de761b917fc934b584648668dbf102.
- Ordinary local browser control passed.
- Host separate-UID and loopback-only network-namespace Chromium launches remained unavailable with fatal No usable sandbox!.
- Host unprivileged user namespaces remained unavailable; cgroup v2 root/subtree delegation remained non-writable.

### Docker Chromium Sandbox Proof

- Run 48547276398, job 149154637515: FAILED on exact SHA f2c6be6974de761b917fc934b584648668dbf102.
- All Docker configuration assertions passed. Container was network-none, non-root, capability-free, read-only and no-new-privileges, with the custom profile and resource bounds.
- Direct in-container user-namespace syscall probes both returned EPERM:
  - clone(CLONE_NEWUSER | SIGCHLD): CLONE_USERNS_FAIL errno=1
  - unshare(CLONE_NEWUSER): UNSHARE_USERNS_FAIL errno=1
- Read-only host/kernel indicators observed inside the container:
  - /proc/self/attr/current: docker-default (enforce)
  - /sys/module/apparmor/parameters/enabled: Y
  - /proc/sys/kernel/apparmor_restrict_unprivileged_userns: 1
  - /proc/sys/kernel/unprivileged_userns_clone: 1
  - /proc/sys/user/max_user_namespaces: 58121
- This combination is consistent with an AppArmor/host LSM restriction despite the test seccomp exceptions. The exact denial layer is NOT VERIFIED because the job could not retrieve a host AppArmor audit record; the observed syscall errno is EPERM.
- Earlier full Chromium launch run 48546882169, job 149153275275, failed while loading the synthetic local file. Chromium exited -6 with fatal No usable sandbox!. The synthetic page was not rendered and chrome://sandbox was not reached. No --no-sandbox flag was used.
- Therefore there is no evidence that Chromium obtained its user-namespace sandbox or renderer Seccomp-BPF layer in this environment.

### Cross-runner variability

Pass 282 Docker User Namespace Proof run 48541270009 succeeded on a different ephemeral GitHub-hosted runner instance. Pass 283 shows that result is not portable across ephemeral hosts: the current runner/container stack denies both userns syscalls. One positive run is insufficient to qualify a free ephemeral runner pool whose host policy varies.

## Network and authority boundaries

The test container itself ran with Docker NetworkMode none. The workflow/build stage was not globally offline: it retrieved the pinned Moby JSON, downloaded the Ubuntu package dependencies and fetched the Chrome for Testing archive before starting the isolated container. This pass does not establish workflow-wide egress isolation or preserve GitHub control-plane traffic under a network-deny job.
The workflow can control the rootful Docker daemon, which is host-root-equivalent. Therefore its trigger is intentionally restricted to a trusted push branch and workflow_dispatch; do not add pull_request. No arbitrary task/model code, secrets, credentials, provider calls or persistent state were used.

## Governance and dispatch

- PR #246 OPEN/DRAFT/UNMERGED; head f2c6be6974de761b917fc934b584648668dbf102; base 8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd; 85 commits / 42 changed files; mergeable=false; 0 formal reviews; 0 review threads.
- PR #247 OPEN/UNMERGED; head 72addb0c12806b60f48e39920d627696cb7e563f; base canonical c0ab6a2e610901e3f070c59e895897416416c9a1; 2 files; mergeable=true; 0 formal reviews; 0 review threads.
- Exact-head PR-event CI was not returned; PR-event CI NOT VERIFIED.
- Active ruleset 26550182 requires a PR and resolved review threads, with 0 configured required approvals and no bypass actors. Classic branch-protection API still reports protected=false; discrepancy remains.
- Issues #1 and #5 OPEN.
- Canonical Gemini dispatch controller absent: Gemini roles NOT RUN. Claude Code on server 3 NOT VERIFIED.
- No dispatch, merge, deployment, production action, secret read, or Contour B work.

## Metrics, defects and risks

- Runtime sandbox qualification: FAILED on this current hosted runner context.
- Docker configuration assertions: all PASS.
- User-namespace syscalls: both EPERM in the current container.
- Browser Worker: NOT QUALIFIED.
- Independent security review: NOT RUN.
- Workflow-wide network egress: NOT VERIFIED.
- Changes: 3 new workflow/test files, plus diagnostic/verifier updates across the listed commits; no production/runtime service deployment.
- Actual engineering time: NOT MEASURED. Completion percentage: NOT REPORTED.
- Primary risk: host AppArmor/LSM restrictions vary between ephemeral GitHub-hosted runners; current container policy does not allow userns, even though the generated seccomp profile is narrowly scoped.
- Critical path: qualify an execution boundary with userns enabled by its host policy; then re-run Chrome local-fixture, chrome://sandbox and renderer /proc assertions; then independent security review and governance acceptance.

## Next step

Do not weaken AppArmor, use apparmor=unconfined, seccomp=unconfined, privileged mode, SYS_ADMIN, host networking/IPC, --no-sandbox, or activate an unreviewed setuid helper. Continue Reuse First with a read-only assessment of a free isolated-VM or supported gVisor execution path that provides the required userns capability by design. If no compatible free execution boundary exists, record this GitHub-hosted runner class as unsuitable for Chromium sandboxed browsing rather than bypassing host controls.

Canonical MediaHub OS map (reference only; no Contour B work): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
