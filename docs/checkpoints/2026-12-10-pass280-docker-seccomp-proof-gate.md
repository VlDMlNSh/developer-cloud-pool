# Pass 280 checkpoint — Docker/seccomp proof gate review

- Target SHA: `59ba87e2979bf34dd4f4a20342dc9c1bba6ece9c`; working branch `ops/agent-browser-runner-setup-2026-12-10`; canonical `Основной` `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Agent Browser smoke [48508843872](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48508843872), job [149021583511](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48508843872/job/149021583511): workflow SUCCESS on exact target SHA.
- Actual diagnostics: normal local browser control PASS; separate-UID Chromium UNAVAILABLE due `No usable sandbox!`; loopback-only network namespace verified, but Chromium launch inside it UNAVAILABLE with same error; unprivileged user namespaces unavailable; bubblewrap absent; cgroup v2 delegation unavailable.
- The smoke workflow records optional isolation probe failures without failing the job. Green run means diagnostic script completed, not browser sandbox qualified.
- Docker/seccomp Chromium proof NOT RUN. Do not treat seccomp profile changes as sufficient to bypass host kernel/AppArmor policy.
- Microsoft Playwright docs recommend non-root + seccomp for untrusted sites, but explicitly warn their prebuilt image is not recommended for untrusted sites. Do not use that image as production base.
- Need immutable source revision + license + SHA-256 for complete upstream seccomp profile before any workflow change. Current upstream URL is mutable main branch; not accepted as pinned artifact.
- Forbidden: `--no-sandbox`, privileged, SYS_ADMIN, unconfined seccomp/AppArmor, host networking/IPC, unreviewed setuid helper activation, secrets, external browsing.
- PR #246 OPEN/DRAFT/UNMERGED, head `59ba87e2979bf34dd4f4a20342dc9c1bba6ece9c`, base `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`, 71 commits / 31 files, mergeable=false, 0 reviews.
- PR #247 OPEN/UNMERGED, head `72addb0c12806b60f48e39920d627696cb7e563f`, base canonical, 2 commits / 2 files, mergeable=true, 0 reviews.
- Ruleset 26550182 active; Issue #1 and #5 OPEN. Gemini NOT RUN; Claude server 3 NOT VERIFIED.
- No runtime/workflow changes. Actual time NOT MEASURED. Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.
- Next: pin and review the full seccomp profile, then build a separate fail-closed offline Docker test for container user namespaces and Chromium sandbox activation.

Report: [Pass 280](../reports/2026-12-10-pass280-docker-seccomp-proof-gate.md)
