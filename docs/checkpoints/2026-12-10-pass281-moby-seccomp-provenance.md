# Pass 281 checkpoint — Moby seccomp provenance pin

- Starting/target SHA: `ef06ebd2fdd14d4d3bb46fc90115b7b35d503bcf`; branch `ops/agent-browser-runner-setup-2026-12-10`; canonical `Основной` `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Exact-head CI: Public Web Browse [48509917620](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48509917620), job 149025268118 — SUCCESS; Runner Smoke [48509917634](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48509917634), job 149025268092 — SUCCESS.
- Smoke interpretation: local browser control PASS; separate-UID and isolated-netns Chromium launch UNAVAILABLE (`No usable sandbox!`). User namespaces unavailable, bubblewrap absent, cgroup v2 delegation unavailable. Green diagnostic workflow is not sandbox acceptance.
- Reuse First pin: `moby/profiles/seccomp/default.json` at signed/verified commit `9ee3204f0d0cfa19ca2c6a7b0fcf5a2b353954ae` (2026-11-10); Git blob `9c0fcd1c2ab524e1044af172b003b8b5563388f5`; 18,182 bytes; SHA-256 `3320527d4568265ac97a077609b1bfd4cfd0d789eeb9239b7e094b1526675406`. License at same revision: Apache-2.0; LICENSE blob `d645695673349e3947e8e5ae42332d0ac3164cd7`.
- Baseline policy defaults to `SCMP_ACT_ERRNO`; 62 syscall rules. `setns`/`unshare` are allowed only in the CAP_SYS_ADMIN rule; clone rules are constrained. Do not blindly add Playwright's older unconditional clone/setns/unshare block.
- No Docker/seccomp proof run and no workflow/runtime/security-policy change. Pass is documentation/provenance only.
- PR #246 OPEN/DRAFT/UNMERGED at `ef06ebd2fdd14d4d3bb46fc90115b7b35d503bcf`, 73 commits / 33 files, mergeable=false, 0 reviews/threads. PR #247 OPEN/UNMERGED, 2 files, mergeable=true, 0 reviews/threads. Ruleset 26550182 active; approvals configured 0; thread resolution required; no bypass. Classic Branch Protection API reports protected=false.
- Issues #1 and #5 OPEN. Gemini NOT RUN (canonical controller absent); Claude server 3 NOT VERIFIED.
- Actual time NOT MEASURED; no completion percentage. Browser Worker NOT QUALIFIED; Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.
- Next: security-review the smallest namespace syscall extension; offline-only Docker test with no network, non-root, all capabilities dropped, no-new-privileges, read-only FS and resource bounds. Prove user namespace then sandboxed Chromium on local fixture. Stop on host AppArmor/kernel denial; no policy weakening or sandbox bypass.

Report: [Pass 281](../reports/2026-12-10-pass281-moby-seccomp-provenance.md)
