# Pass 274 checkpoint — Chromium sandbox helper inspection (2026-12-10)

- Target code HEAD: `25014bfecce516e45794cf94766a901550772364`; branch: `ops/agent-browser-runner-setup-2026-12-10`.
- Canonical `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- PR #246 OPEN / DRAFT / UNMERGED; 52 commits / 21 files; 0 reviews / 0 review threads.
- Exact-head CI 3/3 SUCCESS:
  - Pool Contract Validation PR [48498457087].
  - Agent Browser Runner Smoke PR [48498457118].
  - Agent Browser Runner Smoke push [48498450013].
- Agent Browser 0.45.0 installed Chrome for Testing 160.0.8195.19 at `~/.agent-browser/browsers/chrome-160.0.8195.19/chrome`.
- Chrome binary SHA-256: `eee6647fcd39aee31cbc3e343fc9bf36193baf72d7d984bd6cbf4d131711fcf9`.
- No adjacent `chrome-sandbox`; no helper anywhere in the Agent Browser browser cache. No helper metadata available.
- Chromium in restricted separate-UID/network namespace still emits `No usable sandbox!`; no `--no-sandbox` bypass.
- Initial metadata shell step had a backtick-quoting defect; corrected with printf; final exact-head CI validated corrected step.
- No package/helper mutation, firewall/route/sysctl/cgroup change, secrets, provider calls, dispatch, merge, deployment, production or billing action.
- Next: Pass 275 compare official signed Google Chrome stable Debian package on disposable runner; verify provenance and sandbox helper metadata before any possible use.
- Report: [Pass 274 report](../reports/2026-12-10-pass274-chromium-sandbox-helper-inspection.md)
- Context Window: [GITHUB-CONTEXT-WINDOW.md](../context/GITHUB-CONTEXT-WINDOW.md)
- Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.
- Canonical MediaHub OS map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
