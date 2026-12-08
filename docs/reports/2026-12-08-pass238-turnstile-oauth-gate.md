# Pass 238 — Turnstile pre-admission gate

Date: 2026-12-08

## Status

- Implementation: SUCCEEDED on a dedicated working branch.
- Exact-head CI: VERIFIED — Jarvis Cloud Core run 48069928064, job 147489734190, final SHA a3dfee6c8eeaf334e91780caaf25fbcc6cb782bd.
- Independent security review: NOT RUN.
- Hosted Worker/DO, real Turnstile widget, OAuth configuration and browser E2E: NOT VERIFIED.
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.

## Frozen refs

- Cloud Pool canonical branch: Основной.
- Canonical HEAD: 8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd (unchanged).
- Implementation parent/PR #241 head: bc5b79274234cb9e7ff495cb5149519f9a617f5c.
- Working branch: feat/pass238-turnstile-oauth-gate-2026-12-08.
- Final working SHA: a3dfee6c8eeaf334e91780caaf25fbcc6cb782bd.
- Draft PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/243, base feat/pass235-worker-http-integration, OPEN/DRAFT/UNMERGED.
- Security issue: https://github.com/VlDMlNSh/developer-cloud-pool/issues/239, remains OPEN.

## Reuse First

ADAPT Cloudflare Turnstile. The first-party widget and mandatory Siteverify contract provide the challenge and server-side validation without a new runtime dependency. Keep the existing DO HMAC rate limit and add only a small, bounded local SHA-256 replay ledger. Do not build a custom challenge provider.

Official references:
- https://developers.cloudflare.com/turnstile/reference/content-security-policy/
- https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
- https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/widget-configurations/

## Changes

11 files changed in PR #243:

- src/server.ts: managed login form; POST-only OAuth start; bounded form parsing; Siteverify before OAuth-state allocation; fail-closed errors; atomic local replay redemption.
- src/auth-policy.mjs and .d.mts: typed validation helper with a five-second timeout, strict token bounds, exact hostname/action checks and no visitor-IP forwarding.
- src/security-headers.mjs: CSP allowlist for Turnstile scripts/frames/requests; application scripts, styles and form actions remain same-origin.
- runtime-tests/worker-http.test.ts: login form, invalid Siteverify, good Siteverify, token replay, rate limit, legacy GET rejection and malformed request coverage.
- runtime-tests/auth-store.test.ts: concurrent token redemption allows only one successful use.
- tests/turnstile-policy.test.mjs: deterministic Siteverify unit tests for success, hostname/action mismatch, invalid token, network, HTTP and JSON errors.
- Existing runtime bindings, security-header tests, contract tests and README updated.

The Durable Object stores only SHA-256 token fingerprints and expiry timestamps; it does not persist the submitted Turnstile token. The replay ledger expires entries after five minutes and is bounded at 50 entries. The existing per-client/global HMAC IP limiter remains in place and runs only after a challenge validates.

## Verification

Exact-head Actions run 48069928064:
- Dependency installation: SUCCESS.
- Production dependency audit: 0 vulnerabilities.
- Complete runtime-test dependency audit: 0 vulnerabilities.
- Wrangler binding type generation: SUCCESS.
- Workers runtime integration tests: 2 test files passed.
- Node tests: 41 passed.
- Contract tests: SUCCESS.
- Oxlint/typecheck: SUCCESS.
- Production Worker/client build (no deploy): SUCCESS.
- Non-blocking warning: Node DEP0169 deprecation warning from transitive url.parse() use.

Formal PR reviews: 0. Review threads: 0. Independent security review is not satisfied by the author's checks or CI.

## Runtime and security boundaries

Cloudflare inventory was read-only: existing Pages project/preview present; preview D1 has zero tables; standalone Worker scripts 0; Durable Object namespaces 0; zones 0. There is no evidence of a hosted Jarvis Worker/AuthStore runtime.

Required bindings not configured:
- TURNSTILE_SITE_KEY — public widget key.
- TURNSTILE_SECRET_KEY — server-only secret.
- Existing GitHub OAuth environment bindings also remain unconfigured/unverified.

No secret values were read, created or configured. No widget created. No live Siteverify or GitHub OAuth request, deployment, merge, model request, task dispatch, production mutation or paid fallback occurred.

The Siteverify validation uses the expected hostname from PUBLIC_ORIGIN and fixed action oauth_start. The user IP is not sent to Siteverify. Turnstile tokens are time-limited and single-use; Cloudflare documents that server validation is mandatory and that CSP must allow its widget scripts and frames. The local DO replay ledger addresses closely spaced validation race behavior, but the control does not prove resistance to distributed challenge-solving or volumetric denial of service.

## Remaining blockers

1. Independent exact-HEAD security/architecture review of PR #243.
2. Owner-controlled Turnstile widget and hostname configuration, then key binding through a safe secret configuration process.
3. Actual Cloudflare Worker and Durable Object deployment to an explicitly authorized protected preview.
4. Live browser verification on phone and desktop, including valid login, rejected/replayed token, expiry, logout and authenticated Agent/WebSocket transport.
5. Hosted persistence/recovery, ingress identity, quota and no-paid-fallback qualification.

Issue #239 must remain OPEN until its full acceptance criteria and independent review are complete.

## Agents and metrics

- Gemini dispatch: NOT RUN.
- Claude Code: NOT RUN.
- Qualified general-purpose executors: 0 confirmed by this pass.
- Actual engineering time: NOT MEASURED.
- Throughput, queue latency, recovery time, quota use and performance delta: NOT MEASURED.
- No completion percentage claimed.

## Next mission

Get an independent review of PR #243 at exact SHA a3dfee6c8eeaf334e91780caaf25fbcc6cb782bd, address review findings, then verify Turnstile widget configuration and protected preview gates. Do not merge or deploy before all security/governance requirements are satisfied.

Canonical MediaHub map (Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
