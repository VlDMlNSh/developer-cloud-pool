# Pass 246 — Turnstile security qualification gap (2026-12-08)

## Execution contract

- Contour: A only.
- Canonical target/base: `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Working branch: `docs/pass239-cloudflare-hosted-readiness-2026-12-08`.
- Scope: refresh GitHub refs/CI/reviews; read-only Cloudflare account inventory and billing permission diagnosis; inspect PR #243 final patch and test coverage against Issue #239; update project context.
- Prohibited: secret reads, billing writes, infrastructure writes, deployment, provider inference, agent dispatch, merge, production mutation, Contour B.

## GitHub state

- Default branch: `Основной`; canonical base SHA `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- PR #244 OPEN/DRAFT/UNMERGED, exact HEAD `d4e0e64a17741a81c41cda7e10033bab32162894`. Exact-head pull_request runs: 0; combined statuses: 0; reviews: 0; review threads: 0. Docs CI and independent review NOT VERIFIED.
- PR #243 OPEN/DRAFT/UNMERGED, exact HEAD `a3dfee6c8eeaf334e91780caaf25fbcc6cb782bd`, parent PR #241 HEAD `bc5b79274234cb9e7ff495cb5149519f9a617f5c). Exact-head run `48069928064` Jarvis Cloud Core SUCCESS; reviews: 0; review threads: 0; combined statuses: 0.
- PR #236 implementation HEAD `c58131a5816cda78bb49a8f8dad090f8394464c8`; PR #240 runtime-test HEAD `7522ca20745d35d406827ea600e16083ed96ab68`; PR #241 Worker HTTP-test HEAD `bc5b79274234cb9e7ff495cb5149519f9a617f5c`. These are open draft stacked changes; prior CI evidence is not hosted-runtime qualification.
- Issue #239 remains OPEN.

## Static security/test review of PR #243

Read-only patch inspection covered:
- `src/auth-policy.mjs`: fixed Siteverify URL, POST form body, 5-second timeout, fail-closed handling, exact hostname/action checks.
- `src/server.ts`: POST-only OAuth start, bounded URL-encoded request parsing (4 KiB body / 2,048-char token), trusted Cloudflare client identity, Siteverify before state admission, SHA-256 token fingerprint redemption in AuthStore, then OAuth rate limiting and state creation.
- `AuthStore.consumeTurnstileToken`: expires old fingerprints, rejects duplicate fingerprints, caps retained entries at 50.
- Worker HTTP tests: valid challenge, failed validation, token replay even when Siteverify mock returns success twice, trusted-IP enforcement, per-client throttling, malformed request/method rejection, security headers.
- Unit tests: fixed endpoint, exact action/hostname, invalid response, network/HTTP/JSON failure and malformed token cases.

Qualification gap retained:
1. Worker HTTP tests do not demonstrate distributed multi-identity/global-budget saturation, legitimate-owner denial, and expiry/recovery as required by Issue #239.
2. AuthStore tests on this head cover per-client rate limiting and concurrent Turnstile token replay, but not Turnstile fingerprint-ledger expiry/capacity recovery.
3. Hosted ingress topology, live widget configuration, browser E2E and same-origin authenticated Agent/WebSocket success remain NOT VERIFIED.
4. No independent reviewer has approved PR #243's exact head.

These are missing evidence/tests; this static pass does not claim a demonstrated exploitable bypass.

## Technology / Reuse First

Cloudflare's first-party documentation (current pages) states Siteverify is mandatory, tokens are at most 2,048 characters, expire after 300 seconds and are single-use. Cloudflare also documents eventual consistency for duplicate token redemption during close concurrency. The local Durable Object fingerprint ledger is a useful defense-in-depth measure, but does not establish distributed abuse resistance or trusted ingress.
- https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
- https://developers.cloudflare.com/turnstile/get-started/

Decision:
- REUSE: Cloudflare Turnstile and existing Cloudflare Vitest/workerd integration.
- BUILD: only missing deterministic multi-identity/global-budget and replay-ledger expiry/capacity tests.
- No new dependencies or runtime resources.

## Cloudflare account evidence

Fresh GET-only inventory for account `c3bdc38d5b8dd4a3525add3674f4536a`:
- Worker Scripts: 0.
- Durable Object namespaces: 0.
- D1 databases: 1 (`developer-cloud-pool-preview`).
- Subscription GET: HTTP 403; connector reports accepted scope `billing:read` (or `billing:write`).
- Billing usage GET: HTTP 403; accepted read scope `billing:read`.
- Billing Write was not requested or used.
- Plan/subscription/free-tier entitlement: NOT VERIFIED.

## Validation and metrics

- GitHub PR/CI/review state refreshed; exact-head CI and review records inspected.
- Cloudflare resource inventory succeeded; subscription and usage reads blocked by missing Billing Read.
- Static patch/test review performed. Local source tests/build: NOT RUN.
- Secrets read: 0. Billing writes: 0. Resource writes/deployments: 0. Model requests: 0. Agent dispatches: 0. Merges: 0.
- Factual time: not instrumented; no hours claimed.
- Progress: carry forward 25/100 engineering estimate without recalculation; not a measured KPI. Hosted Worker/DO runtime remains 0 on fresh inventory. No day-over-day delta claimed.

## Disposition

- PR #243 CI: existing exact-head run SUCCESS; independent security review NOT VERIFIED.
- PR #244 docs CI: NOT RUN / NOT VERIFIED on exact head.
- Cloudflare account identity/resource inventory: VERIFIED.
- Free-tier entitlement: NOT VERIFIED.
- Contour A: BLOCKED / NOT ACCEPTED.
- Contour B: BLOCKED.
- No source changes, merge, deployment or production action.

## Next mission

1. Add deterministic multi-identity/global-budget saturation, legitimate-owner denial and expiry/recovery tests.
2. Add Turnstile replay-ledger expiry and capacity-recovery tests.
3. Run exact-head Workers/Node/contract/security CI on the final code SHA.
4. Obtain independent security review on the immutable final SHA.
5. Resolve Billing Read-only authorization; repeat GET-only subscription/usage checks.
6. Only then prepare protected preview deployment gates. No production deployment.
