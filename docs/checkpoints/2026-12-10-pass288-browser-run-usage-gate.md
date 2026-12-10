# Pass 288 checkpoint — Browser Run usage evidence gate

Date: 2026-12-10

- Status: exact-head runner smoke **SUCCESS**; Cloudflare Free entitlement and remaining usage **NOT VERIFIED / BLOCKED**.
- Canonical `Основной`: `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Working branch `ops/agent-browser-runner-setup-2026-12-10`; Pass 288 target before docs-only commit `4bac18b4ed51a620243e1e73bb7e07e10b4d4cf2`.
- GitHub exact-head smoke run [48591942012](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48591942012), job `149313990445`: SUCCESS. The job installs pinned Agent Browser 0.45.0/Chromium, inspects Chrome package metadata and sandbox helper read-only, runs a read-only isolation capability probe, and verifies local browser control without external network. Capability matrix details not extracted; do not infer all isolation features passed.
- This smoke is not full CI: exact-head PR-event runs absent and combined status empty.
- Cloudflare: Workers account settings GET SUCCESS (`default_usage_model=standard`, not plan evidence); Browser Run active-session inventory GET SUCCESS with 0 active sessions; billing usage GET 403 explicitly requests `billing:read` (Billing Read). No plan or usage remaining value was observed. No sessions, Quick Actions, or Crawl invoked.
- Official docs: Workers Free 10 minutes/day, 3 concurrent Browser Sessions, one new session per 20 seconds, 60-second inactivity timeout; Quick Actions one request every 10 seconds; Crawl 5/day and 100 pages/job. Paid plan has 10 included browser hours/month, then $0.09/hour, and separate concurrent-browser charge. Actual account plan is unknown.
- PR #246 OPEN/DRAFT/UNMERGED; head `4bac18b4ed51a620243e1e73bb7e07e10b4d4cf2`; base `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`; 101 commits / 52 files; mergeable=false; formal reviews 0. PR #247 OPEN/UNMERGED. Issue #239 OPEN.
- Active ruleset #26550182, no bypass actors, 0 approvals configured, thread-resolution required. Classic branch protection API 403 / NOT VERIFIED.
- Controller exact file lookup 404 on working branch; code search no result. All agent roles NOT RUN. No alternate dispatch.
- Pass 288 docs-only; no code/runtime/workflow changes, no mutation, no production, no secret reads. Actual time NOT MEASURED; completion % NOT REPORTED.
- Report: [Pass 288 Browser Run usage evidence gate](../reports/2026-12-10-pass288-browser-run-usage-gate.md).
- Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.
- Next: Pass 289. Require actual plan and usage evidence from Cloudflare dashboard, or reconnect only with Billing Read. Only then consider one-session bounded CDP PoC. Continue PR #246 independent review and Issue #239 remediation.
- Canonical MediaHub OS map (reference only): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
