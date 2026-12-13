# Pass 333 — owner OAuth and durable session layer for Pool Console

Date: 2026-12-13

Status: VERIFIED at exact-head automated-test scope. Full live authentication, deployment and Contour A qualification remain NOT VERIFIED / NOT ACCEPTED.

## Immutable inputs

- Canonical Contour A base: `Основной` @ `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`.
- Console integration base: PR #261 @ `e925322d0b00bf9cabfbf8a5fb44a2d15d5b6014`, based on PR #257 head `47eda9f01909f8dbb522b84df4ecc9c6b894c9de`.
- Pass 332 prerequisite: PR #262 head `07fdb8539c60e3094e6569af9bee0aebd4a4dd24`, based on PR #261; OPEN / DRAFT / UNMERGED.
- Pass 333 working branch: `feat/pool-console-oauth-session-pass333-2026-12-13`; final code/test HEAD `447b68798c31c31afd2b141ca79aa51ce4561421`.
- Pass 333 first implementation commit: `139e2713348b46f0d44b601cf21d1056f2d538eb`; Worker integration commit: `46c896224f3ae4eea79827a434d6ed377d983dfc`; final tested code HEAD: `447b68798c31c31afd2b141ca79aa51ce4561421`.

## Scope and implementation

A bounded vertical slice to complete the owner-authentication foundation on a clean current Console lineage. No merge, deployment, secret read, hosted D1 write/migration, live provider call, billing operation or dispatch.

- Added shared `src/auth-policy.mjs`: exact HTTPS Origin checks, opaque host-cookie handling, numeric immutable owner-ID validation, exact `read:user` scope, trusted Cloudflare client-IP parsing, bounded per-client/global admission policy, GitHub authorization URL with PKCE S256, SHA-256 helpers and fixed-endpoint Turnstile Siteverify validation.
- Added SQLite-backed Durable Object `OwnerAuthStore` bound as `OWNER_AUTH`, migration `v1`. Its state contains single-use OAuth state + PKCE verifier, SHA-256 Turnstile replay fingerprints, HMAC-pseudonymized client rate events, and hashed session-token records. SQLite `transactionSync` makes admission and state consumption atomic. Active sessions are capped at 10 and expire after at most eight hours.
- Vendored `oauth4webapi 3.8.9` with its MIT license. It has no new runtime dependency. The protocol library handles Authorization Code + PKCE validation and token exchange.
- Split Wrangler entry point from `worker-core.mjs` so Node route tests can import the Worker without loading the `cloudflare:workers` module.
- Implemented owner login with Turnstile, POST-only OAuth initiation, exact same-origin admission, GitHub callback/state validation, `read:user` scope checks, GitHub profile lookup and exact configured numeric owner ID check. The OAuth access token is not persisted; the browser receives only the opaque `__Host-pool_console_session` cookie.
- Protected `/api/status` behind a valid owner session. Its D1 query remains read-only. Public `/health` continues to report `dispatchEnabled=false`. No task submission, provider routing, workflow dispatch, arbitrary shell or external side effects were introduced.
- Corrected the Pass 331 logout CSRF side effect: missing or invalid Origin returns 403 without `Set-Cookie` and without server-side revocation. Same-origin logout revokes the stored session and expires the cookie.
- Turnstile Siteverify uses the fixed endpoint `https://challenges.cloudflare.com/turnstile/v0/siteverify`, bounded token input, expected hostname/action and local one-use replay fingerprint. OAuth state, PKCE verifier, Turnstile fingerprint and rate event are admitted in one D.O. SQLite transaction.
- No secret values or live OAuth/Turnstile credentials were read or configured. Tests use synthetic values and mocked Turnstile Siteverify and GitHub token/profile responses only.

## Reuse First

Decision: REUSE / ADAPT.

- REUSE the existing Cloudflare Workers + SQLite Durable Objects API and Cloudflare Vitest runtime harness already pinned by the D1 proof.
- REUSE vendored official `oauth4webapi 3.8.9`, MIT, from the older Jarvis candidate; do not transplant its old AIChat/Workers AI UI or branch ancestry.
- REUSE the existing Pool Console Worker/D1 read-only route, Node built-in test runner and pinned `@cloudflare/vitest-plugin 1.4.7` / Vitest `4.1.12`.
- No new third-party dependencies, managed services, databases, Redis or paid resource.

## Exact-head CI

GitHub Actions Pool Console Validation exact-head and merge-result runs:

- Final exact-head push run: `49071548315`, job `150946074502`, code HEAD `447b68798c31c31afd2b141ca79aa51ce4561421`: SUCCESS.
- Final PR merge-result run: `49071550814`, job `150946077838`, merge SHA `42eb78c` over PR #262 base `07fdb8539c60e3094e6569af9bee0aebd4a4dd24`: SUCCESS.
- Documentation follow-up validation: push run `49071771266`, job `150946779824`, checked `b524c28ddd7add3a452efe24af83b023aa27d710`: SUCCESS; PR merge-result run `49071774551`, job `150946804257`, checked merge SHA `337729d` over the same PR #262 base: SUCCESS. Both repeated Node 16/16 and Workers runtime 10/10.
- The final exact-head run includes the callback assertion that the exact PKCE verifier stored during OAuth initiation is sent to GitHub's token endpoint; the unauthorized-owner callback test also passes.
- `npm run check`: SUCCESS.
- Node suite: `16/16`, 0 failures.
- Workers runtime / SQLite Durable Object suite: `10/10`, 0 failures.
- Exact lockfile install: SUCCESS.
- No dependency audit ran in this workflow; do not infer a fresh audit from this CI.

The Worker Wrangler `compatibility_date` remains `2026-12-12`. The test-only Miniflare override is `2026-10-26`, because pinned `@cloudflare/vitest-plugin 1.4.7` embeds a workerd version supporting only through that date. This is a known test-runtime lag and means tests are not a full exact compatibility-date replica of the deployed Worker. No deployment took place.

## Qualification limits / remaining blockers

- The successful CI exercises mocked Turnstile Siteverify, OAuth initiation/replay, a full mocked GitHub token exchange/profile callback, exact persisted PKCE verifier sent to the token endpoint, authorized session issuance and hashed-session readback, rejection of an unauthorized numeric owner ID, DO SQLite session persistence/revocation, missing/cross-origin logout, protected route behavior and the existing read-only D1 query using a fake binding.
- A mocked OAuth callback round-trip is covered, including GitHub token exchange, profile scope/owner checks and session issuance. Live GitHub OAuth, live Turnstile, configured OAuth App, configured secrets, deployed Durable Object, browser/iPhone/desktop E2E and real Cloudflare resource entitlement/quota are NOT VERIFIED.
- Browser/device layout QA is NOT RUN. The UI retains the graphite palette and responsive viewport styling.
- Automated security qualification on the exact final SHA is NOT RUN. This is a pending evidence item, not a person-based gate; continue implementation and permitted Preview work while automated checks are prepared.
- The Cloudflare D1 UUID in Wrangler remains all-zero placeholder. No hosted D1 schema/data was accessed or mutated.
- PR #263 is OPEN / DRAFT / UNMERGED, current documentation head `b524c28ddd7add3a452efe24af83b023aa27d710`, final tested code head `447b68798c31c31afd2b141ca79aa51ce4561421`, base PR #262 @ `07fdb8539c60e3094e6569af9bee0aebd4a4dd24`. Exact-head push and merge-result CI are SUCCESS. PR #255/#257/#261/#262 remain separate OPEN/DRAFT candidates; none is merged.
- Branch protection detail remains NOT VERIFIED; active ruleset #26550182 requires PR/thread resolution but zero required approvals. No merge is authorized by the presence of passing CI.
- Contour A is IN PROGRESS / NOT ACCEPTED. Contour B is BLOCKED.

## Metrics and disposition

- Implementation/runtime files: auth policy, OwnerAuthStore, OAuth vendor files, Worker split and route gate; package test scripts, CI and README updated.
- New third-party dependencies: 0.
- Node tests: 16/16 passed.
- Workers runtime tests: 10/10 passed.
- Exact-head Pool Console CI: SUCCESS (`49071548315`).
- PR merge-result Pool Console CI: SUCCESS (`49071550814`).
- Live OAuth / Turnstile / hosted D.O. / browser E2E: NOT RUN.
- Independent security review: NOT RUN.
- Actual engineering time: NOT MEASURED.
- Status: local auth/session foundation VERIFIED at automated-test scope; production authentication and full Contour A NOT ACCEPTED.

Next concrete step: complete automated security qualification on PR #263's exact code SHA; separately resolve the verified free-tier, isolated Preview binding and owner OAuth/Turnstile configuration prerequisites, then qualify live sign-in and browser E2E in a protected Preview. Do not merge or deploy to Production.

Canonical MediaHub map (Contour B remains deferred): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
