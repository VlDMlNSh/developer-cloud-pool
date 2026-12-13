# PASS356 checkpoint — Chrome sandbox fix

- Date: 2026-12-13
- Current default branch `Основной`: `cfd948133ed52717de0ad82404dba6a405f7961f`.
- Previous runtime #15: [49120482984](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49120482984) used SHA `7cc54f21918acdfd6f21b2cccaef9ac614645340`, before PR #275's XDG correction merged at `6beda1903ee9246f5928667afd0d686e09c21412`. It did not test the XDG fix.
- Confirmed root cause from GitHub-hosted Ubuntu 24.04 smoke: Chrome stderr `No usable sandbox!`; AppArmor blocked unprivileged user namespaces. Crashpad warnings were secondary.
- Final fix: root-owned, read-only Chrome copy under `/opt/sentinelx-browser`; path-scoped AppArmor profile grants `userns` to that exact Chrome executable; Agent Browser uses `AGENT_BROWSER_EXECUTABLE_PATH`. Chrome internal sandbox remains enabled. No `--no-sandbox`, no global AppArmor sysctl change, no SUID helper, no SentinelX sudo grant.
- Smoke evidence: PR #276 run [49122907982](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49122907982), exact head `441c22a0e209988a83deec31e49e93e228c58005`: doctor 8 pass / 1 warn / 0 fail; launch 2.76s; open/snapshot/URL/close PASS; cleanup PASS.
- PR #276 merged: `6b20143896bd7d81f215cccc8131fdcd11185101`; post-merge validation [49123404988](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49123404988): SUCCESS.
- PR #277 merged: `cfd948133ed52717de0ad82404dba6a405f7961f); exact-head CI [49123428432](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49123428432) and [49123428476](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49123428476): SUCCESS; post-merge validation [49123543866](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49123543866): SUCCESS.
- Governance: active ruleset `26550182` on `refs/heads/Основной`, PR required, resolved review threads, 0 approvals, no bypass. PRs #276/#277 had 0 reviews and 0 review threads. Classic branch protection API 403: NOT VERIFIED.
- No secret read/write, no fresh enrollment code, no runtime dispatch, no physical host activation, no paid fallback. Gemini/Claude: NOT RUN.
- Chrome 159.0.8154.59 was observed; Agent Browser 0.45.0 is pinned, but Chrome version is still installer-resolved, not explicitly pinned.
- Status: sandbox root cause VERIFIED; GitHub-hosted browser lifecycle VERIFIED; production workflow patch MERGED and CI VERIFIED; actual SentinelX runtime after final merge NOT RUN / NOT VERIFIED; Contour A NOT ACCEPTED; Contour B BLOCKED.
- Next: owner creates a fresh one-time SentinelX enrollment code, replaces existing Actions secret `SENTINELX_ENROLL_CODE` without sharing it, then dispatches once on `Основной`. Inspect browser lifecycle, remote-control access, capabilities, and teardown. No repeated run until the first result is analyzed.
- Report: [PASS356](../reports/2026-12-13-pass356-chrome-sandbox-root-cause-and-apparmor-fix.md)
- Workflow: https://github.com/VlDMlNSh/developer-cloud-pool/actions/workflows/sentinelx-ephemeral-runner-dispatch.yml
- Canonical MediaHub map (reference only; Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
