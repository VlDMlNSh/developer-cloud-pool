# Pass 289 — Cloudflare Billing Read gate and exact-head smoke verification

Date: 2026-12-10

## Result

- Status: **BLOCKED / NOT VERIFIED** for Cloudflare plan and Browser Run consumption.
- Contour A: **BLOCKED / NOT ACCEPTED**. Contour B remains **BLOCKED**.
- No Browser Run session, Quick Action, Crawl, Worker deployment, billing mutation, secret read, or production action was performed.

## Target and scope

- Working branch: `ops/agent-browser-runner-setup-2026-12-10`
- Target SHA before this documentation pass: `8251d396aa30770180b2e79f3396734a479e9fce`
- Canonical branch `Основной`: `c0ab6a2e610901e3f070c59e895897416416c9a1`
- Scope: verify the previous exact-head smoke run, current PR/ruleset state, Cloudflare connector scopes and read-only billing endpoints. No runtime changes.

## Evidence

### GitHub

- Working branch ref resolves to `8251d396aa30770180b2e79f3396734a479e9fce`.
- Agent Browser Runner Smoke run [48594194882](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48594194882) on the exact SHA completed **SUCCESS**.
- Job `Install and verify Agent Browser on ephemeral GitHub runner`: SUCCESS. All reported steps succeeded: pinned Node.js 22; pinned Agent Browser/Chromium install; read-only Chrome package metadata and Chromium sandbox-helper metadata inspection; read-only runner isolation capability probe; local browser control without external network.
- This is a runner smoke, not full CI or independent security qualification. The capability probe's detailed matrix was not extracted; no inference that all isolation controls are present.
- PR #246: OPEN / DRAFT / UNMERGED; head `8251d396aa30770180b2e79f3396734a479e9fce`; base `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`; 102 commits / 54 files; mergeable=false; formal reviews 0.
- Exact-head PR-event and workflow_dispatch runs: none returned. Combined status not revalidated in this pass; full CI remains **NOT VERIFIED**.
- PR #247: OPEN / UNMERGED, mergeable=true. Issue #239 remains OPEN.
- Ruleset #26550182 is active on `Основной`; PR required, thread resolution required, 0 required approvals configured, no bypass actors. Classic branch protection remains NOT VERIFIED.

### Cloudflare

- Cloudflare connector identity is authenticated and exposes one account.
- Connector's recorded scopes include account read and Browser Rendering read/write, but **do not include Billing Read** (`billing:read`) or Billing Write.
- Workers account settings GET: SUCCESS; `default_usage_model=standard`. This is not evidence of Free/Paid plan.
- Workers subdomain GET: SUCCESS. Not relevant to plan or consumption.
- Account billing usage GET: **403**, reconnect required with `billing:read` / Billing Read.
- Account subscriptions GET: **403**, accepts Billing Read or Billing Write; minimum required is Billing Read.
- User token verification GET: **401 Invalid API Token**. No token value was read.
- Browser session inventory request did not yield a normalized result in this pass; no inference about active-session count is made here. No session was created.
- Consequently Workers Free/Paid plan, Browser Run used minutes/hours, and remaining quota are all **NOT VERIFIED**.
- Public plan limits are not a substitute for account entitlement or current usage.

## Reuse / safety decision

No new dependency or browser runtime was introduced. Continue with pinned Agent Browser on the ephemeral GitHub runner for its already demonstrated bounded smoke only. Do not create Cloudflare Browser Run sessions until Free entitlement and available quota are evidenced. Do not use a paid fallback.

## Tests and metrics

- Exact-head runner smoke: **SUCCESS**, run 48594194882, job successful.
- Full CI: **NOT VERIFIED** (no PR-event run; combined status not established for this pass).
- Cloudflare billing/subscription reads: **BLOCKED** by missing Billing Read.
- Code/runtime tests: NOT RUN (documentation/evidence pass only).
- Actual engineering time: NOT MEASURED. Completion percentage: NOT REPORTED. Browser Run usage incurred by this pass: 0 (no session/API operation to launch one).

## Blockers and next step

1. Cloudflare connector must be reauthorized with **Billing Read** only; do not grant Billing Write. Then repeat GET account subscriptions and GET account billing usage. If the connector cannot be reauthorized, owner must provide only a screenshot/value of Workers & Pages → Plans and Compute → Browser Run usage; never share API tokens.
2. After plan and quota are verified as Workers Free with sufficient remaining daily quota, run one bounded, no-secret CDP compatibility PoC and close it immediately.
3. Continue PR #246 review, exact-head CI and Issue #239 remediation. No merge until all governance and independent-review gates pass.

Canonical MediaHub OS map (reference only; no Contour B work): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md


## Pass 290 verification addendum — 2026-12-10

- The final Pass 289 context SHA `a45341db692eb39c3addf42fcc5cd411c61203bf` has exact-head Agent Browser Runner Smoke run [48595336311](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48595336311): **SUCCESS**. Job and all reported steps succeeded: Node.js 22, pinned Agent Browser/Chromium install, read-only Chrome and sandbox-helper metadata checks, read-only runner isolation probe, local browser control without external network.
- This remains a runner smoke only. It does not establish full CI, OS isolation qualification, or independent security review; the detailed capability matrix was not extracted.
- Current PR #246 head was `a45341db692eb39c3addf42fcc5cd411c61203bf`, OPEN/DRAFT/UNMERGED, mergeable=false, 105 commits / 56 files, formal reviews 0. PR-event runs absent. Issue #239 remains OPEN. Ruleset #26550182 remains active with PR + thread-resolution requirements, 0 required approvals and no bypass actors.
- Cloudflare permission check confirms the connection still has no Billing Read or Billing Write scopes. Browser Rendering read scope is present. GET account billing usage and subscriptions remain blocked by missing Billing Read. Workers plan, Browser Run consumption and remaining quota remain NOT VERIFIED.
- No reauthorization/consent-window action is exposed by the available Plugin Management or Cloudflare connector tools in this session. The assistant cannot open a provider OAuth window through the available tool surface; this is a connection-control limitation, not a missing user-provided secret. Do not grant Billing Write or share tokens.
- Browser session inventory call did not return a normalized result; do not infer session count or usage from it. No Browser Run session, Quick Action, Crawl, deployment, billing mutation or paid fallback was used.
