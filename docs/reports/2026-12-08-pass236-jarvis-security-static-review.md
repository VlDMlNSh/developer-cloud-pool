# Pass 236 — Jarvis auth/session static security review

Date: 2026-12-08  
Review type: author-side static review of exact code; **NOT INDEPENDENT**  
Decision: **NOT QUALIFIED** — one material OAuth availability finding remains open.

## Frozen target and repository state

- Canonical Cloud Pool branch `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd` (unchanged).
- PR #236 auth/core: OPEN / DRAFT / UNMERGED, HEAD `c58131a5816cda78bb49a8f8dad090f8394464c8`.
- PR #240 runtime harness: OPEN / DRAFT / UNMERGED, HEAD `7522ca20745d35d406827ea600e16083ed96ab68`, based on PR #236.
- PR #241 Worker HTTP tests: OPEN / DRAFT / UNMERGED, HEAD `bc5b79274234cb9e7ff495cb5149519f9a617f5c`, based on PR #240.
- Exact-head CI for PR #241: [run 48004811736](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48004811736), job 147268369891, SUCCESS. This is prior CI evidence, not a new test execution in Pass 236.
- PR #241 formal review records: 0. No independent reviewer was available in this pass.
- Active ruleset #26550182 protects only `refs/heads/Основной`; pull request required, review-thread resolution required, but configured approval count is 0. The project's independent-review gate therefore remains stricter than the repository's configured minimum.

## Scope inspected

Exact PR #241 stack, including:
- `cloudflare/jarvis-core/src/server.ts` — blob `5b7814368e0e317794d7d4e1d304806f2539b53c`
- `cloudflare/jarvis-core/src/auth-policy.mjs` — blob `c2e0f25b8381ef35657552af3665d1e450d34da3`
- `cloudflare/jarvis-core/src/security-headers.mjs` — blob `5e83f6d52a2f93b92fa957e5c040a9b15d9046c4`
- `cloudflare/jarvis-core/runtime-tests/worker-http.test.ts` — blob `f48ac6534432a08855f271bc40465bbf4cf9bf9b`
- `cloudflare/jarvis-core/runtime-tests/auth-store.test.ts` — blob `49929b96291d3121e1c86d273d536d2bd96be092`
- `cloudflare/jarvis-core/vitest.runtime.config.ts` — blob `88f14dfb5bc2d3077037ab8672b01c00d0932cbb`
- `cloudflare/jarvis-core/wrangler.jsonc` — blob `db3d44345e58fdbd55fa4e06d139b750471c9690`

No source or test files were modified in this pass.

## Findings

### F-01 — Distributed OAuth-start lockout remains possible

Severity: **MEDIUM (availability)**  
Status: **OPEN — blocks security qualification**

The Durable Object accepts at most 50 OAuth-start events in the rolling 10-minute window (`OAUTH_START_GLOBAL_LIMIT = 50`) and at most 10 per client hash. The OAuth-state store independently caps outstanding states at 50. This limits storage, but it does not prevent a distributed caller from exhausting the shared budget.

Reproducible reasoning from the current policy:
1. Five distinct edge client IPs each make 10 requests within the active window.
2. Each source stays within its per-client limit; the first 50 requests can pass the global check and create up to 50 outstanding state rows.
3. A legitimate owner request from a sixth IP is denied by the global limit (429) until the oldest event ages out; state capacity is also exhausted at the same boundary.
4. The owner can therefore be prevented from starting login for up to the remainder of the 10-minute window by a small distributed request burst.

The policy unit tests deliberately confirm that 50 events from different client hashes trip the global limit, but there is no mitigation against reaching that limit. The current per-client control addresses a single-source burst only; it does not close the distributed-denial scenario already described in Issue #239.

Required follow-up:
- Add a bot/challenge or independently enforced edge-abuse control before allocating OAuth state, while retaining a bounded Durable Object as the final resource guard.
- Add a deterministic test that saturates the global budget using multiple client identities, proves the owner impact, and verifies recovery after the rolling window.
- Verify that any proposed edge control is active on the actual Jarvis ingress; configuration presence alone is insufficient.

### F-02 — Client-IP trust is conditional on Cloudflare-only ingress

Severity: **INFORMATIONAL / deployment gate**  
Status: **NOT VERIFIED in hosted topology**

The application rate limiter trusts only `CF-Connecting-IP` and correctly refuses to fall back to `X-Forwarded-For` or `X-Real-IP`. Cloudflare documentation describes this header as an edge-added client-IP header sent on Cloudflare-edge-to-origin traffic. That trust is valid only while every public ingress path is controlled by Cloudflare and no alternate origin or internal route lets an untrusted caller inject the header. The current static review cannot establish the deployed ingress topology because the Jarvis Worker/OAuth route is not qualified as a hosted runtime.

Deployment gate: verify the exact public hostname, Worker routes, preview/origin exposure and any service-binding ingress; document that the client cannot bypass the Cloudflare edge trust boundary.

### F-03 — Positive Agent route and browser transport remain unverified

Severity: **FUNCTIONAL / security-test gap**  
Status: **NOT RUN / NOT VERIFIED**

The HTTP suite verifies rejection of a cross-origin authenticated `/agents/chat` request before the Agent router. It does not exercise a successful same-origin authenticated Agent request or a real WebSocket upgrade/stream lifecycle. This is a deliberate no-inference boundary in the current tests, but it means route integration, transport CSP compatibility, session revocation during a live connection and browser behavior remain unqualified.

Required follow-up: use a local stub/fake Agent transport (no provider call) to test same-origin session-authorized routing and WebSocket upgrade/close behavior; then separately perform browser E2E against the built asset graph.

## Positive controls observed in source

- One fixed OAuth provider (GitHub); no multi-issuer routing was observed.
- Authorization Code flow uses transaction-specific PKCE S256 and a host-only Secure/HttpOnly/SameSite=Lax state cookie.
- Callback state is compared with the cookie and consumed once from the Durable Object before token exchange.
- Redirect URI is fixed from the configured HTTPS origin; no query-controlled redirect target was found.
- Scope is restricted to `read:user`; profile identity is checked against the configured numeric owner ID.
- Session cookies are opaque, the stored session key is a SHA-256 hash, expiry/revocation is checked, and logout requires exact Origin.
- Authenticated Agent routing requires a valid owner session and exact HTTPS Origin.
- Response security headers include CSP with `frame-ancestors 'none'`, HSTS for the configured HTTPS origin, `nosniff`, frame protection, Referrer-Policy and a restrictive Permissions-Policy.
- Worker runtime tests use synthetic OAuth values, local workerd, SQLite Durable Objects and `remoteBindings: false`; they do not load live secrets or invoke GitHub/AI.

These are source observations, not proof of deployed security or successful OAuth.

## Standards and reuse review

No new dependency/component was introduced. The review compared the implementation with IETF [RFC 9700 — Best Current Practice for OAuth 2.0 Security](https://www.rfc-editor.org/rfc/rfc9700.html), particularly exact redirect URI handling, state/CSRF binding and transaction-specific PKCE S256. The single fixed GitHub issuer avoids the multi-authorization-server mix-up scenario described by the RFC, subject to future architecture not introducing another issuer. Cloudflare's [HTTP headers reference](https://developers.cloudflare.com/fundamentals/reference/http-headers/) documents the `CF-Connecting-IP` edge trust assumption.

## Verification boundary

- Static source review: COMPLETED by the current engineering session; **not independent**.
- Exact-head CI: prior evidence remains SUCCESS on `bc5b79274234cb9e7ff495cb5149519f9a617f5c`.
- New tests executed in Pass 236: **0**.
- Live OAuth / GitHub token exchange: NOT RUN.
- Hosted Worker/DO persistence, recovery, ingress topology and quotas: NOT VERIFIED.
- Successful Agent route / real browser E2E: NOT RUN.
- Independent security/provenance reviewer: NOT RUN.
- Gemini and Claude dispatch: NOT RUN.
- Secrets read: 0. Deployments/merges/production mutations: 0.

## Disposition and next step

Keep PRs #236, #240 and #241 OPEN / DRAFT. Do not merge or deploy. Keep Issue #239 OPEN and add F-01/F-02/F-03 to its acceptance gate. The next engineering pass should design and implement a distributed-abuse mitigation plus deterministic multi-identity tests on a new stacked branch, then run exact-head CI. After remediation, request a genuinely independent final-SHA security review; only then proceed to hosted ingress and browser qualification.

**Contour A: NOT ACCEPTED. Contour B: BLOCKED.**
