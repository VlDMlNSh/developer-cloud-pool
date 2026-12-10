# Pass 287 checkpoint — Cloudflare Browser Run entitlement

Date: 2026-12-10

- Status: Cloudflare account connection and read-only resource inventory **VERIFIED**; Workers plan, Browser Run entitlement/remaining quota and precise token scopes **NOT VERIFIED**.
- Cloud Pool canonical `Основной`: `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Working branch `ops/agent-browser-runner-setup-2026-12-10`; target before docs-only pass: `0b74856365d253ed629f0b9ff08434e8b874b97b`.
- Cloudflare identity returned; `GET /accounts` returned one account (identifiers omitted).
- `GET /accounts/{account_id}/workers/account-settings` SUCCESS, `default_usage_model=standard` (not a Free/Paid plan indicator).
- `GET /accounts/{account_id}/workers/subdomain` SUCCESS.
- Browser Run active sessions GET SUCCESS; empty list, 0 active sessions.
- Account subscriptions GET returned 403; accepted scopes are Billing Read or Billing Write. Billing Read is the minimum needed for a read-only subscription check. No Billing Write requested.
- `GET /user/tokens/verify` returned 401 Invalid API Token; no token values read. Exact token validity/status cannot be asserted.
- Workers Free published limits: 10 browser minutes/day, 3 concurrent browsers, one launch every 20 seconds, 60-second default timeout; Quick Actions 1 request/10 seconds; crawl 5/day, 100 pages/job. Official docs: limits last updated 2026-11-28; pricing last updated 2026-11-20. Actual account plan unknown.
- No browser session, Quick Action, Crawl, Worker deployment, billing mutation, or paid fallback invoked.
- GitHub exact-head push smoke run `48574356625` on `0b74856365d253ed629f0b9ff08434e8b874b97b`: SUCCESS, job `149250914959`; PR-event runs absent; combined status empty. This is not full CI.
- PR #246 OPEN/DRAFT/UNMERGED; 100 commits / 50 files; mergeable=false; formal reviews 0. PR #247 OPEN/UNMERGED. Active ruleset #26550182; 0 approvals configured, review-thread resolution required, no bypass actors; classic branch protection 403 / NOT VERIFIED.
- Issue #239 OPEN. Gemini controller still not found; four agent roles NOT RUN.
- Pass 287 changes: docs only; no code/runtime changes, tests, secrets, agent dispatch, merge or deployment. Actual time NOT MEASURED; completion % NOT REPORTED.
- Report: [Pass 287 Cloudflare entitlement and scope check](../reports/2026-12-10-pass287-cloudflare-entitlement.md).
- Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.
- Next: Pass 288, use owner's dashboard plan and usage evidence to decide whether a tiny quota-capped no-secret CDP PoC is safe. No browser session until confirmed.
- Canonical MediaHub OS map (reference only): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
