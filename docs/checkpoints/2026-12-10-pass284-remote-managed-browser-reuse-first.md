# Pass 284 checkpoint — Remote managed browser Reuse First

Date: 2026-12-10

- Canonical Cloud Pool `Основной`: `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Working branch: `ops/agent-browser-runner-setup-2026-12-10`.
- Working branch HEAD / target SHA before this docs pass: `9cc61a7e874165f51cdc90e4826d6708dc1521fe`.
- PR #246 OPEN/DRAFT/UNMERGED; base `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`; 86 commits / 44 files; 0 reviews; mergeable=false.
- PR #247 OPEN/UNMERGED; head `72addb0c12806b60f48e39920d627696cb7e563f`; base canonical `c0ab6a2e610901e3f070c59e895897416416c9a1`; 0 reviews.
- Active ruleset #26550182: PR required; review-thread resolution required; 0 approvals configured; no bypass actors.
- Exact-head push smoke run 48547962819 SUCCESS; pull_request runs for this exact SHA: none returned / NOT VERIFIED.
- Pass 283 local Chromium sandbox blocker remains: host user namespace denied with EPERM; do not use --no-sandbox, privileged containers, SYS_ADMIN, or weaken AppArmor/seccomp.
- Reuse First decision: REUSE Agent Browser v0.45.0 (Apache-2.0); ADAPT Cloudflare Browser Run remote CDP as a bounded candidate; DEFER nested VM and gVisor until a distinct requirement is established.
- Agent Browser v0.45.0 tagged docs support remote WSS CDP plus --cdp-headers for authenticated Cloudflare Browser Rendering connections.
- Cloudflare official docs describe remote CDP browser sessions and Workers Free quota of 10 minutes/day, max 3 concurrent sessions, with no Free-plan overage. Actual connected account plan, entitlement, current usage and token permission remain NOT VERIFIED.
- Read-only Cloudflare inventory: one account visible, 0 browser sessions, 0 Worker scripts. No session created, no Worker deployed, no secret read.
- No live CDP compatibility test. No code/runtime/workflow changes. Actual time NOT MEASURED; no completion percentage.
- Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.
- Next: Pass 285, verify Browser Run free entitlement and available permission scope without reading credential values; only then consider a quota-capped no-secret CDP PoC. No paid fallback.

Report: ../reports/2026-12-10-pass284-remote-managed-browser-reuse-first.md
Canonical MediaHub OS map (reference only): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
