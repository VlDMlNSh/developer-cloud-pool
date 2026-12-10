# Pass 287 — Cloudflare Browser Run entitlement and permissions

Date: 2026-12-10

## Status

**VERIFIED:** Cloudflare connection identity/account discovery (one account returned), read-only Workers account metadata, read-only Browser Run active-session inventory, and published Cloudflare Browser Run plan limits/pricing.

**BLOCKED / NOT VERIFIED:** the connected account's actual Workers plan, Browser Run entitlement, remaining browser minutes, historical usage, and precise token scopes. The account-subscriptions endpoint returned HTTP 403 because the connection was not granted an accepted Billing scope. The token verification endpoint returned HTTP 401 `Invalid API Token`; no token value was inspected. No Browser Run session or Quick Action was created.

**Decision:** do not create Browser Run sessions or call any metered action until the account plan and current consumption are confirmed. Keep Cloudflare Browser Run as the preferred managed-browser candidate, not as an accepted execution route yet.

## Target and scope

- Cloud Pool repository: `VlDMlNSh/developer-cloud-pool`.
- Canonical branch `Основной`: `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Working branch: `ops/agent-browser-runner-setup-2026-12-10`.
- Target SHA before this docs-only pass: `0b74856365d253ed629f0b9ff08434e8b874b97b`.
- Scope: read-only account discovery, Workers metadata, Browser Run active-session inventory, plan documentation review, GitHub governance/CI refresh, and documentation.
- Prohibited/omitted: browser session creation, Quick Actions, Crawl, Worker deployment, billing mutation, secret/token-value access, credential rotation, model/provider dispatch, merge, production changes, and Contour B work.

## Cloudflare account and scope observations

All data below refers to the connected account discovered through the Cloudflare app connection; account identifiers and personal identity details are intentionally not copied into this report.

1. `whoami` returned a connected Cloudflare identity. `GET /accounts` returned exactly one account.
2. `GET /accounts/{account_id}/workers/account-settings` succeeded and returned `default_usage_model=standard`. This field is not evidence of Workers Free versus Workers Paid.
3. `GET /accounts/{account_id}/workers/subdomain` succeeded.
4. `GET /accounts/{account_id}/browser-rendering/devtools/session?limit=200&offset=0` succeeded and returned an empty array: **0 active browser sessions** at the time of the check. This endpoint lists active sessions only; it is not a daily usage ledger.
5. `GET /accounts/{account_id}/subscriptions` returned HTTP **403 Authentication error**. The Cloudflare OpenAPI definition lists `Billing Read` or `Billing Write` as accepted scopes. The minimum acceptable read permission is **Billing Read**; no Billing Write grant is requested.
6. `GET /user/tokens/verify` returned HTTP **401 Invalid API Token**. This connection therefore cannot be used to assert API-token validity/status via that endpoint. No token values were read, copied, or disclosed.
7. The Browser Run session-list OpenAPI operation accepts Browser Run Metadata Read, Browser Run Read, Browser Run Write, and certain internal engine scopes. The successful GET proves the session-list operation is readable through the current connection; it does **not** identify the exact granted scope. Browser Run Write/create capability was deliberately not tested because creating a session could consume paid/limited usage.
8. The inspected public API surface provides an active-session listing but did not expose a usable historical Browser Run minute/remaining-quota endpoint for this connection. Cloudflare's current docs direct operators to the dashboard's Compute → Browser Run page to monitor usage.

## Published plan limits (not an account entitlement assertion)

Official documentation reviewed on 2026-12-10:

- Workers Free: 10 minutes of Browser Run time per day; 3 concurrent browsers per account for Browser Sessions; one new browser instance every 20 seconds; default browser timeout 60 seconds.
- Quick Actions on Workers Free: one request every 10 seconds.
- Free-plan `/crawl` add-on limits: 5 crawl jobs per day, up to 100 pages per crawl.
- Workers Paid: 10 included browser hours per month; additional browser hours at $0.09/hour; Browser Sessions concurrency is billed separately beyond the included average (published pricing lists $2 per additional browser).
- Browser hours are shared across Quick Actions and Browser Sessions.

Sources:
- Limits (last updated 2026-11-28): https://developers.cloudflare.com/browser-run/limits/
- Pricing (last updated 2026-11-20): https://developers.cloudflare.com/browser-run/pricing/
- FAQ (last updated 2026-12-08): https://developers.cloudflare.com/browser-run/faq/

The connected account's actual plan is **NOT VERIFIED**. Do not assume Free. Do not test entitlement by creating a session; do not rely on HTTP failure or success from a browser creation endpoint as a billing check.

## Reuse First / route decision

- REUSE: Cloudflare Browser Run as the managed browser execution candidate; official product exposes CDP for external runtimes and Puppeteer/Playwright for Worker-side automation.
- HOLD: no CDP PoC until Free entitlement, remaining quota, and minimum access scopes are established.
- CONTINUE: Agent Browser's public web workflow on ephemeral GitHub-hosted runners remains separate and bounded; it is not unrestricted browsing or a persistent browser service.
- NOT QUALIFIED: Obscura local runtime remains blocked by the earlier OS-sandbox/egress boundary issue; it is not a substitute for a host isolation boundary.
- Cost control: no paid fallback, no accidental upgrade, no session creation, no metered Quick Actions, no Workers deployment.

## GitHub repository state and governance

- Canonical branch `Основной` HEAD: `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Working branch HEAD before this docs-only pass: `0b74856365d253ed629f0b9ff08434e8b874b97b`.
- PR #246: OPEN / DRAFT / UNMERGED; head `0b74856365d253ed629f0b9ff08434e8b874b97b`; base `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`; 100 commits / 50 changed files; `mergeable=false`; formal reviews 0.
- PR #247: OPEN / UNMERGED; corrective documentation-only removal PR, base canonical.
- Active ruleset #26550182 protects `Основной`: pull request required, review-thread resolution required, deletion and non-fast-forward prohibited, required approval count configured as 0, no bypass actors. Classic branch-protection API returned 403 / NOT VERIFIED.
- Open Issue #239 remains the OAuth-start abuse, browser response-header, and Worker/AuthStore integration test blocker.
- Exact-head push Agent Browser Runner Smoke run **48574356625** for SHA `0b74856365d253ed629f0b9ff08434e8b874b97b`: **SUCCESS**; job **149250914959**, all listed steps SUCCESS. Exact-head pull_request runs: none returned. Combined commit status has no status checks. This verifies only this smoke workflow, not full CI or browser isolation qualification.
- Gemini controller workflow `.github/workflows/gemini-batch-dispatch-controller.yml` still not found by repository code search; all agent roles NOT RUN. Claude Code server 3 NOT VERIFIED.

## Results and metrics

- Cloudflare API reads attempted: accounts, Workers account settings, Workers subdomain, active Browser Run sessions, account subscriptions, token verification.
- Successful read-only calls: account discovery, Workers account settings, Workers subdomain, Browser Run active session list (0 sessions).
- Blocked reads: account subscriptions (403, Billing scope), token verification (401 Invalid API Token).
- Cloudflare writes/mutations: 0.
- Browser sessions created: 0.
- Browser time consumed by this pass: 0.
- Secrets/token values read: 0.
- Code/runtime/workflow changes: 0.
- Tests run in this pass: none; GitHub exact-head smoke run above is an existing repository check, not a new runtime test in this pass.
- Actual engineering time: NOT MEASURED.
- Completion percentage: NOT REPORTED.
- Defects introduced: none known; no code changed.
- Critical path: confirm account plan and usage; then authorize a quota-capped no-secret CDP PoC; independently validate authentication, session lifecycle, egress, and session separation.

## Owner action required

Open the Cloudflare dashboard for the connected account:
https://dash.cloudflare.com/

1. Check **Workers & Pages → Plans** and record whether the account is Workers Free or Workers Paid.
2. Open **Compute → Browser Run** and record current usage/remaining browser time for the current UTC day and any active/running tasks.

Do not create a test browser session or change plans. No API key or token value is needed. Alternatively, a future API-based plan check requires reconnecting the Cloudflare app with **Billing Read only**; do not grant Billing Write.

## Next step

Pass 288: after the plan/usage evidence is available, make a decision:
- If Workers Free is confirmed and quota is available: prepare an explicitly capped no-secret CDP PoC with one ephemeral session, immediate close, and a strict budget below the daily allowance.
- If Workers Paid is active or plan remains ambiguous: do not call Browser Run; stop pending owner direction/plan confirmation.
- In either case, keep Obscura uninstalled and do not bypass the local sandbox blocker.

Contour A remains BLOCKED / NOT ACCEPTED. Contour B remains BLOCKED.

Canonical MediaHub OS map (reference only; no Contour B work): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
