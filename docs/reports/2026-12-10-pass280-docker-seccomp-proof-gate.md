# Pass 280 — Docker/seccomp sandbox proof gate review

Date: 2026-12-10

## Status

**VERIFIED: diagnostic smoke evidence reconciled. BLOCKED: Docker/seccomp Chromium proof not run. Browser Worker NOT QUALIFIED. Contour A BLOCKED / NOT ACCEPTED.**

No runtime, workflow, package, firewall, namespace, helper, host, or persistent state was changed in this pass.

## Target and current refs

- Repository: `VlDMlNSh/developer-cloud-pool`
- Working branch: `ops/agent-browser-runner-setup-2026-12-10`
- Target SHA: `59ba87e2979bf34dd4f4a20342dc9c1bba6ece9c`
- Canonical `Основной`: `c0ab6a2e610901e3f070c59e895897416416c9a1`
- PR #246: OPEN / DRAFT / UNMERGED; head `59ba87e2979bf34dd4f4a20342dc9c1bba6ece9c`; base `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`; 71 commits / 31 changed files; mergeable=false.
- PR #247: OPEN / UNMERGED; head `72addb0c12806b60f48e39920d627696cb7e563f`; base canonical; 2 commits / 2 files; mergeable=true.
- PR #246 and #247 have zero formal reviews. No merge, rebase, or governance bypass attempted.

## Exact smoke evidence

- Run [48508843872](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48508843872): completed SUCCESS on exact SHA `59ba87e2979bf34dd4f4a20342dc9c1bba6ece9c`.
- Job [149021583511](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48508843872/job/149021583511): SUCCESS.
- The run installed pinned Agent Browser 0.45.0 and Chromium, inspected package/helper metadata, ran read-only runner probes, and passed ordinary runner-context local browser control.
- The logs show the separate-UID browser probe failed with Chromium fatal `No usable sandbox!`.
- The network namespace itself was verified loopback-only with no IPv4/IPv6 default route, but Chromium inside it failed with the same `No usable sandbox!`.
- Runner probes: UID 1001; passwordless sudo and root namespace primitives available; unprivileged user namespaces unavailable; bubblewrap absent; cgroup v2 root and subtree_control not writable.
- No firewall/routing/sysctl/cgroup changes, helper activation, `--no-sandbox`, external browsing, or secret access occurred.
- Workflow semantics: capability probes intentionally record `UNAVAILABLE` and return zero, so overall SUCCESS means the diagnostic script completed. It does not mean sandbox capability passed. This distinction is now explicitly recorded.
- No workflow artifacts were published.

## Docker/seccomp candidate review

Microsoft Playwright's official Docker guidance recommends a non-root browser user and a seccomp profile for Chromium sandboxing on untrusted websites. The documented profile is based on Docker's default profile with user-namespace syscall permissions for `clone`, `setns`, and `unshare`. The same documentation explicitly warns that its prebuilt Playwright image is not recommended for visiting untrusted websites. We therefore do not adopt that image as a production browser base.
- Documentation: https://playwright.dev/docs/docker
- Upstream profile: https://github.com/microsoft/playwright/blob/main/utils/docker/seccomp_profile.json
- Docker seccomp guidance: https://docs.docker.com/engine/security/seccomp/

Docker documents its default seccomp profile as an allowlist and cautions against changing it casually. A permissive or unpinned profile is not acceptable evidence. Seccomp changes also cannot be assumed to override host kernel or AppArmor restrictions.

### Why the Docker proof was not implemented in this pass

The proposed test requires a complete, immutable, reviewed seccomp profile and a reproducible browser image definition. The current evidence does not establish that a container user namespace will be available on this hosted runner, and the upstream profile currently referenced by the documentation is a mutable branch URL rather than a revision-pinned artifact in this repository. Introducing it directly into a worker workflow would be an unreviewed security-policy change.

A proof workflow must not use `seccomp=unconfined`, `apparmor=unconfined`, `--privileged`, `SYS_ADMIN`, host networking/IPC, or `--no-sandbox` to force success. The implementation gate remains BLOCKED pending a revision-pinned profile, license/provenance check, and fail-closed test design.

## Reuse First decision

- REUSE: Vercel Labs Agent Browser Apache-2.0, pinned 0.45.0.
- ADAPT candidate only: Docker per ephemeral hosted VM with non-root user, immutable image, narrow reviewed seccomp policy, no-new-privileges, dropped capabilities, read-only filesystem, bounded tmpfs/PIDs/resources, and network disabled for the first synthetic-page test.
- NOT SELECTED: Microsoft Playwright prebuilt image as production base.
- DEFER: gVisor until compatibility and resource limits are evidenced.
- REJECT: any runtime path requiring paid fallback or weakened Chromium sandbox.

## Governance and dispatch

- Active ruleset 26550182 targets `refs/heads/Основной`, requires PR and review-thread resolution, has zero required approvals and no bypass actors.
- Issue #5 remains OPEN; browser acceptance criteria are not met.
- Issue #1 remains OPEN; dispatch remains fail-closed.
- Canonical workflow directory does not contain `.github/workflows/gemini-batch-dispatch-controller.yml`; Gemini roles 1–3 NOT RUN.
- Claude Code on server 3 NOT VERIFIED.
- No Worker profile enabled.

## Metrics

- Code/runtime changes: 0.
- Documentation changes: report, checkpoint, Context Window.
- Actual engineering time: NOT MEASURED.
- CI: diagnostic push smoke SUCCESS; sandbox probes UNAVAILABLE; PR-event CI NOT VERIFIED.
- Defect: green diagnostic run can coexist with unavailable isolation capabilities; do not interpret it as acceptance.
- Risk: container-level user namespace and Chromium sandbox compatibility remain unknown.
- Completion percentage: NOT REPORTED.

## Next step

Before modifying worker workflows, pin the upstream seccomp profile to an immutable source revision, record its license and SHA-256, and review the complete policy. Then add a separate fail-closed offline Docker proof: first verify non-root user namespace creation inside the container, then launch Chromium on a local synthetic page with the browser sandbox demonstrably active. No external egress until both checks pass. If the host blocks user namespaces, stop and record the candidate FAILED rather than weakening AppArmor/seccomp or enabling a setuid helper without a separate security review.

Canonical MediaHub architecture map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
