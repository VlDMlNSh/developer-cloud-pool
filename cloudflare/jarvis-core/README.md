# Jarvis Cloud Core — first vertical slice

This adapts the official MIT-licensed Cloudflare Agents Starter and uses the current Agents SDK chat runtime and createAI provider. Upstream source reviewed at commit 389de4b3d7988f1b9da00c9a5ee0fa41ba8fc749; the upstream MIT notice is retained in LICENSE.

## Included

- React chat UI responsive down to mobile widths.
- Cloudflare Agents SDK AIChatAgent on a Durable Object with SQLite-backed message persistence.
- AI Chat 0.12 durable recovery defaults enabled and history is bounded to 80 persisted messages.
- Workers AI model route candidate: @cf/zai-org/glm-4.7-flash, via the current Agents SDK createAI provider.
- No MCP registration, shell, filesystem, arbitrary network tools, task admission, GitHub workflow dispatch or external side effects.
- Chat-only system contract: the model must not claim to have executed work.

## Status and deployment boundary

**Authentication code implemented in draft PR #236; NOT CONFIGURED, NOT LIVE-TESTED, NOT DEPLOYED and NOT QUALIFIED.** The Worker fails closed unless the GitHub OAuth configuration is present and the owner numeric ID matches the exact allowlist. Cloudflare Access is disabled and is not part of this design. Public deployment remains prohibited until owner configuration, live OAuth verification, independent security review and protected-preview approval are complete.

Dependency versions are aligned with Agents 0.35.0, AI Chat 0.12.4 and AI SDK 7. The previous starter lock audit found 26 advisories; the refreshed 313-package lock now reports zero vulnerabilities. Workers AI account entitlement, model availability, free quota and successful live inference are NOT VERIFIED. Wrangler uses the upstream remote AI binding pattern; running a chat request can consume account quota. Do not send model requests until free entitlement and quota are confirmed. There is no paid fallback.

## Owner authentication contract

- GitHub OAuth Authorization Code flow with PKCE S256, single-use server-side state (10-minute expiry), and exact immutable numeric GitHub user ID allowlisting.
- OAuth requests only `read:user`; callback checks both the token scope and `X-OAuth-Scopes` and rejects broader/inherited scopes. No repository scope is requested.
- OAuth client secret and access token stay server-side. The access token is used only for the GitHub profile lookup and is not persisted by Jarvis.
- Sessions use an opaque 256-bit `__Host-jarvis_session` cookie (`Secure`, `HttpOnly`, `SameSite=Lax`, `Path=/`, no `Domain`) with an 8-hour maximum lifetime. Only the SHA-256 token hash and owner identity are stored in the `AuthStore` Durable Object. Logout revokes the server-side session and checks exact `Origin`.
- `AUTH_STORE` is an additive SQLite Durable Object migration. Static assets run through the Worker first; `/agents/*` requires a live session and exact same-origin `Origin`.
- Required bindings/variables: `PUBLIC_ORIGIN`, `GITHUB_OAUTH_CLIENT_ID`, `GITHUB_OAUTH_CLIENT_SECRET` (secret), and `GITHUB_ALLOWED_USER_ID` (canonical numeric owner ID). The OAuth App callback must be exactly PUBLIC_ORIGIN + `/auth/github/callback`. Values are not included in source or logs.
- No account configuration or credentials have been created/read. Missing configuration produces `AUTHENTICATION_NOT_CONFIGURED`; do not deploy until all gates pass.

## OAuth-start abuse controls (code CI-verified; hosted behavior not yet qualified)

- The public Worker login-start route accepts client identity only from Cloudflare's `CF-Connecting-IP` edge header. Missing, malformed or multi-valued identity fails closed with `503 CLIENT_IDENTITY_UNAVAILABLE`; it does not fall back to `X-Forwarded-For`, `X-Real-IP` or caller-provided proxy headers.
- The existing single-owner `AuthStore` Durable Object enforces a rolling 10-minute limit of 10 starts per canonical client IP and 50 starts globally. Excess requests receive HTTP 429 with `Retry-After`.
- Only an HMAC-SHA-256 pseudonymous client identifier and timestamp are stored in the existing DO SQLite state. The raw client IP is not persisted or logged. The HMAC key is generated locally by the DO and held in its storage; event rows expire after the rolling window, with a DO alarm for cleanup.
- This identity contract applies to direct incoming Cloudflare-routed public requests. Do not route same-zone Worker subrequests into the login-start handler as if they were direct visitor requests; Cloudflare documents special `CF-Connecting-IP` behavior for same-zone Worker subrequests.
- This code path has exact-head CI coverage only. Hosted DO concurrency, restart/alarm cleanup and live edge-header behavior are NOT RUN / NOT VERIFIED. Do not treat this as a completed independent security review or as protection against volumetric edge denial-of-service.

## Local validation

Requires Node.js 22.12+ (Vite 8) and npm.

    npm ci
    npm run types
    npm test
    npm run check
    npm run build
    npm run dev

Exact-head PR CI at code SHA `d1486b9195e82a3c66d0099edfd57a8819f5e519` (run `47769797853`) passed 17/17 tests, both npm audits with 0 vulnerabilities, Oxlint, TypeScript and Worker/client production builds. Tests use synthetic GitHub endpoints only and do not prove live OAuth interoperability, owner configuration, hosted Durable Object persistence, or protected routing. Local development does not prove Cloudflare deployment or a live model route. The generated env.d.ts is ignored; npm run types creates it.

## Next gates

1. Verify account Workers AI free entitlement and selected model availability without reading any secrets.
2. Configure and live-test the GitHub OAuth App and owner allowlist in a protected environment; require independent security review before preview.
3. Build and deploy only to a protected preview after CI and explicit preview authorization.
4. Test phone/desktop, reconnect and persisted conversation behavior with evidence.
5. Keep privileged task execution outside this chat runtime.


## Turnstile owner-login gate (implementation in draft PR; runtime NOT configured)

- Unauthenticated root requests receive a minimal owner sign-in form containing the managed Turnstile widget. OAuth initiation is POST-only; the previous GET start route is rejected.
- The Worker validates each submitted token through the fixed Cloudflare Siteverify endpoint before allocating OAuth state or consuming the OAuth-start admission budget. It fails closed on missing configuration/token, non-2xx/network/JSON failure, unsuccessful validation, hostname mismatch, or action mismatch.
- Siteverify uses the exact hostname from `PUBLIC_ORIGIN` and the fixed action `oauth_start`. The visitor IP is not sent to Siteverify; the existing HMAC-pseudonymous per-client/global admission limiter runs only after successful challenge verification.
- AuthStore stores only a SHA-256 fingerprint of each successfully validated Turnstile token, with a five-minute expiry and a 50-row bound. This local atomic redemption check closes the near-simultaneous duplicate-validation window that Cloudflare documents for globally convergent token reuse detection.
- CSP explicitly allows only `https://challenges.cloudflare.com` for the widget's script, frame and network requests; application scripts/styles and form actions remain same-origin.
- Required additional configuration: `TURNSTILE_SITE_KEY` (public binding) and `TURNSTILE_SECRET_KEY` (Worker secret). No widget, key or secret was created/read/bound in this pass. A configured hostname/widget and protected preview are still configuration gates.
- CI tests use a synthetic sitekey/secret and mocked Siteverify responses only. No live Siteverify call, hosted Worker, deployment, or production mutation is claimed.
- Cloudflare documents tokens as maximum 2,048 characters and valid for 300 seconds; server-side Siteverify is mandatory. Token reuse detection is eventually consistent for closely spaced requests, hence the additional local hashed-token ledger. Source: https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
