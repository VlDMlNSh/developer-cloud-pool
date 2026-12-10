# Pass 288 — Browser Run usage evidence gate and runner smoke qualification

Date: 2026-12-10

## Status

- **VERIFIED:** exact-head Agent Browser Runner Smoke for Pass 287 target SHA completed successfully.
- **VERIFIED:** Cloudflare read-only checks confirm the connection can read Workers account settings and the active Browser Run session inventory; the inventory returned 0 active sessions.
- **BLOCKED / NOT VERIFIED:** Cloudflare Workers plan (Free/Paid), Browser Run remaining daily/monthly usage, and aggregate usage metrics. A read-only Billing Read endpoint returned 403 because this Cloudflare connection lacks the Billing Read permission. No supported Browser Run usage-meter endpoint was found in the current Browser Run API surface inspected.
- **Decision:** no Cloudflare Browser Run session, Quick Action, or Crawl is authorized until account plan and current usage are confirmed in the dashboard or through a reconnection with Billing Read. No paid fallback.

## Target, scope, and prohibitions

- Repository: `VlDMlNSh/developer-cloud-pool`.
- Canonical branch `Основной`: `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Working branch: `ops/agent-browser-runner-setup-2026-12-10`.
- Target SHA before this docs-only pass: `4bac18b4ed51a620243e1e73bb7e07e10b4d4cf2`.
- Scope: recheck exact-head smoke, PR/issues/ruleset/controller, read-only Cloudflare settings/session inventory and current usage API permissions; document the evidence gate.
- Prohibited: browser session creation, Quick Actions, Crawl, Worker deployment, billing/account mutation, secret/token-value access, credential rotation, model/provider calls, agent dispatch, merge, production mutation, and Contour B work.

## Cloudflare read-only results

The current Cloudflare connection continues to expose one account, but the actual Workers plan and usage are not established.

1. `GET /accounts/{account_id}/workers/account-settings`: SUCCESS; `default_usage_model=standard`. This value is not a Workers Free/Paid plan indicator.
2. `GET /accounts/{account_id}/browser-rendering/devtools/session?limit=200&offset=0`: SUCCESS; empty session list, **0 active sessions**.
3. `GET /accounts/{account_id}/billing/usage`: HTTP **403 Authentication error**. Cloudflare returned the missing permission explicitly: `billing:read` (Billing Read).
4. The prior `GET /accounts/{account_id}/subscriptions` check returned 403; OpenAPI listed Billing Read or Billing Write. The more precise account billing usage check confirms Billing Read is the minimum needed for the read-only billing usage path. No Billing Write requested.
5. The prior `GET /user/tokens/verify` returned 401 `Invalid API Token`. No token value was inspected. Exact token validity/status remains NOT VERIFIED.
6. The current Browser Run OpenAPI surface includes active-session listing and session detail/recording/CDP operations, but no aggregate browser-time/remaining-quota usage endpoint was identified. Do not infer usage from the active-session list: zero active sessions is not proof of zero usage earlier in the day or billing cycle.
7. Official Browser Run docs say dashboard **Compute → Browser Run** exposes aggregate metrics, including total Quick Actions requests and total browser hours used. The plan selector is on **Workers & Pages → Plans**. This is the authoritative available evidence path for this pass.

## Current published Browser Run limits and billing

Official documentation checked 2026-12-10:

- Workers Free: 10 browser minutes per day; 3 concurrent browser sessions per account; one new browser instance every 20 seconds; default inactivity timeout 60 seconds; Quick Actions are limited to one request every 10 seconds; Crawl is limited to 5 jobs/day and 100 pages/job.
- Workers Paid: published defaults include 10 included browser hours per month; additional browser hours cost $0.09/hour; Browser Sessions concurrency beyond the included average is billed separately ($2 per additional browser in the published pricing table). Browser hours are shared across Quick Actions and Browser Sessions.
- These are public plan terms, **not** proof of this account's plan or remaining quota.

Sources:
- Limits (last updated 2026-11-28): https://developers.cloudflare.com/browser-run/limits/
- Pricing (last updated 2026-11-20): https://developers.cloudflare.com/browser-run/pricing/
- Quick Actions usage monitoring: https://developers.cloudflare.com/browser-run/quick-actions/
- FAQ (last updated 2026-12-08): https://developers.cloudflare.com/browser-run/faq/

Important metering detail: Quick Actions responses include `X-Browser-Ms-Used`; this header is not a substitute for the aggregate account usage view and should not be assumed to meter direct CDP sessions. Do not call Quick Actions as a probe.

## GitHub exact-head smoke result

- Workflow run: [48591942012](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48591942012).
- Event: `push`.
- Exact head SHA: `4bac18b4ed51a620243e1e73bb7e07e10b4d4cf2`.
- Conclusion: **SUCCESS**.
- Job `149313990445`: SUCCESS.
- All listed steps completed successfully:
  - pinned Node.js 22;
  - pinned Agent Browser 0.45.0 and Chromium installation;
  - Google Chrome stable package metadata/signature inspection without installation;
  - Chromium sandbox helper metadata inspection (read-only);
  - read-only runner isolation capability probe;
  - local browser control without external network.
- Interpretation limits:
  - workflow-level SUCCESS confirms the scripted steps completed; it does not prove every isolation primitive is available or that the Cloud Pool has a persistent browser slot.
  - the actual capability matrix values were not extracted from the GitHub step summary in this pass; per-capability availability is **NOT VERIFIED** here.
  - the local browser test did not visit an external site, did not use secrets, and ran on an ephemeral GitHub-hosted VM.
  - this is runner-local smoke evidence only, not an independent security qualification of the public-web workflow, Browser Run, or Cloud Development Pool as a whole.
- Exact-head `pull_request` workflow runs: none returned.
- Combined commit status: no status entries.
- Therefore full exact-head CI remains **NOT VERIFIED** despite this successful smoke job.

## Governance and repository state

- Canonical `Основной` HEAD: `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Working branch HEAD before Pass 288 docs commit: `4bac18b4ed51a620243e1e73bb7e07e10b4d4cf2`.
- PR #246: OPEN / DRAFT / UNMERGED; head `4bac18b4ed51a620243e1e73bb7e07e10b4d4cf2`; base `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`; 101 commits / 52 files; `mergeable=false`; formal reviews 0.
- PR #247: OPEN / UNMERGED; corrective documentation-only PR; mergeable true in the current metadata.
- Issue #239 remains OPEN: OAuth-start abuse/rate limit, browser response-header qualification, and Worker/AuthStore integration tests.
- Active ruleset #26550182: pull request required; review-thread resolution required; deletion and non-fast-forward blocked; required approvals configured as 0; bypass actors empty. Classic branch protection endpoint remains NOT VERIFIED (403).
- Gemini controller `.github/workflows/gemini-batch-dispatch-controller.yml`: direct file lookup returned 404 on the working branch and repository code search returned no match. All agent roles remain **NOT RUN**; no alternate dispatch.
- Claude Code server 3 host/session/allowlist: NOT VERIFIED; not used.

## Reuse First / route decision

- REUSE: Cloudflare Browser Run remains the managed-browser candidate because it supports CDP for external runtimes and has documented plan limits and dashboard usage visibility.
- HOLD: do not run CDP PoC until the owner's dashboard evidence confirms Workers Free and available usage, or other explicit no-cost entitlement evidence.
- REUSE: ephemeral GitHub-hosted runner remains a working, separate, bounded local browser smoke environment; it is not a persistent pool slot and not unrestricted internet access.
- DEFER: Obscura remains uninstalled and unqualified while OS-level isolation/egress proof is not available.
- Build decision: do not add another browser runtime or billing mechanism; close the evidence gap first.

## Results and metrics

- Cloudflare read-only calls in this pass: Workers account settings SUCCESS; active Browser Run session inventory SUCCESS (0); Billing usage BLOCKED (403 Billing Read).
- Browser sessions created: 0.
- Quick Actions/Crawl calls: 0.
- Browser time consumed by this pass: 0.
- Secrets/token values read: 0.
- Cloudflare mutations/deployments: 0.
- GitHub tests: existing exact-head smoke run 48591942012 SUCCESS; no new workflow dispatched by this pass.
- Code/runtime/workflow changes: 0.
- Actual engineering time: NOT MEASURED.
- Completion percentage: NOT REPORTED.
- Defects introduced: none known; this was a read-only and documentation pass.
- Critical path: obtain actual plan and usage from dashboard; then execute a quota-capped no-secret CDP compatibility test only if zero-cost quota is evidenced; complete PR #246 independent reviews and security/governance gates.

## Owner action required

Open https://dash.cloudflare.com/ for the connected Cloudflare account.

1. Go to **Workers & Pages → Plans**. Record whether the account is Workers Free or Workers Paid.
2. Go to **Compute → Browser Run**. Record current browser-hour usage/remaining usage and the current UTC-day usage/remaining allowance.
3. Do not create a test session, run Quick Actions/Crawl, or change plans.

Alternative: reconnect the Cloudflare app with **Billing Read** only, then a read-only account billing usage check can be attempted. Do not grant Billing Write. Do not share any token value.

## Next step

Pass 289:
- If Workers Free is confirmed and remaining daily quota is visible: design/execute a single-session, no-secret CDP PoC with a hard runtime cap, explicit close in `finally`, and post-close session inventory check. Reserve sufficient daily quota for other account activity; do not exceed available free allowance.
- If Workers Paid or plan/usage remains ambiguous: keep Browser Run BLOCKED and do not call any metered endpoint.
- In parallel, continue Contour A qualification through PR #246 review/CI and Issue #239 blockers. Do not merge without independent review and complete governance gates.

Contour A remains BLOCKED / NOT ACCEPTED. Contour B remains BLOCKED.

Canonical MediaHub OS map (reference only; no Contour B work): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
