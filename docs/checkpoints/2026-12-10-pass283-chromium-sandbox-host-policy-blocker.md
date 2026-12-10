# Pass 283 checkpoint — Chromium sandbox blocked by host userns policy

- Working branch: ops/agent-browser-runner-setup-2026-12-10.
- Target/code SHA: f2c6be6974de761b917fc934b584648668dbf102; parent f31906ec617a5eff276c3de07e2cb1ae88194a63.
- Canonical Основной: c0ab6a2e610901e3f070c59e895897416416c9a1.
- Added Docker Chromium sandbox workflow and two verifier/driver scripts. Workflow is push/workflow_dispatch only; no pull_request because Docker daemon access is host-root-equivalent. Contents read-only; checkout credentials not persisted.
- Reused Chrome for Testing 160.0.8195.19, binary SHA-256 eee6647fcd39aee31cbc3e343fc9bf36193baf72d7d984bd6cbf4d131711fcf9. No SUID chrome-sandbox helper.
- Moby seccomp baseline pinned to signed commit 9ee3204f0d0cfa19ca2c6a7b0fcf5a2b353954ae, SHA-256 3320527d4568265ac97a077609b1bfd4cfd0d789eeb9239b7e094b1526675406, Apache-2.0. Added x86_64-only masked clone(CLONE_NEWUSER) and unshare(CLONE_NEWUSER) rules; no setns/SYS_ADMIN/unconfined mode.
- Docker container policy assertions all passed: network none, read-only rootfs, cap-drop ALL, no-new-privileges, UID 65532, custom seccomp, no host bind/volume mounts, bounded CPU/memory/PIDs, no privileged mode.
- Exact-head Runner Smoke run 48547276392, job 149154637629: SUCCESS; ordinary browser control PASS; host userns probes unavailable; separate-UID/netns Chrome says No usable sandbox.
- Exact-head Docker Chromium Sandbox Proof run 48547276398, job 149154637515: FAILED. In-container probes: clone(CLONE_NEWUSER|SIGCHLD) -> EPERM; unshare(CLONE_NEWUSER) -> EPERM. Kernel indicators: docker-default (enforce), AppArmor enabled Y, apparmor_restrict_unprivileged_userns=1, unprivileged_userns_clone=1, max_user_namespaces=58121. This is consistent with host AppArmor/LSM restriction; precise denial layer NOT VERIFIED without audit logs.
- Previous run 48546882169 attempted Chromium itself: local synthetic page did not render, process exited -6 with fatal No usable sandbox. chrome://sandbox not reached. No --no-sandbox, helper activation, unconfined AppArmor/seccomp, privileged mode, SYS_ADMIN, host net/IPC, or host policy change.
- Earlier Pass 282 Docker userns run 48541270009 succeeded on another ephemeral host; Pass 283 demonstrates host-to-host policy variability. Browser sandbox remains NOT QUALIFIED.
- Workflow image-build/network nuance: proof container was NetworkMode none; the workflow/build phase fetched pinned profile, packages and Chrome archive over network. Workflow-wide egress isolation NOT VERIFIED.
- Exact-head PR-event CI NOT VERIFIED.
- PR #246 OPEN/DRAFT/UNMERGED at target SHA, 85 commits / 42 files, mergeable=false, 0 reviews/threads. PR #247 OPEN/UNMERGED, 2 files, mergeable=true, 0 reviews/threads. Ruleset 26550182 active; classic protection endpoint protected=false. Issues #1 and #5 OPEN.
- Gemini NOT RUN (canonical controller absent); Claude server 3 NOT VERIFIED. No merge, dispatch, deployment or Contour B work.
- Actual time NOT MEASURED; no completion percentage. Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.
- Next: evaluate an execution boundary with supported Chromium user namespaces without relaxing host AppArmor. Read-only Reuse First capability/provenance assessment first.

Report: [Pass 283](../reports/2026-12-10-pass283-chromium-sandbox-host-policy-blocker.md)
