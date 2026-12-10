# Pass 218 checkpoint — GitHub OAuth owner-authentication runtime

Date: 2026-12-07  
Status: IMPLEMENTED / CI VERIFIED on code SHA `d1486b9195e82a3c66d0099edfd57a8819f5e519`; NOT CONFIGURED / NOT LIVE-TESTED / NOT DEPLOYED / NOT QUALIFIED.

- Immutable target SHA before changes: 2de6affc1534c5429c989d91603b8e0a836b2dbe.
- Canonical Основной base SHA: 8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd.
- Working branch: docs/pass214-cloud-pool-runtime-secrets-audit-2026-12-07; PR #236 remains OPEN/DRAFT/UNMERGED.
- Added GitHub OAuth Authorization Code + PKCE S256 using vendored MIT oauth4webapi 3.8.9, exact read:user scope and immutable numeric owner ID allowlist.
- Added AuthStore SQLite Durable Object for one-use state (10-minute expiry) and revocable sessions (8-hour expiry). Only token hash and owner identity persist; all RPC calls are awaited and each request re-validates session owner ID against the active allowlist.
- Protected SPA assets with Worker-first routing; protect /agents/* with live session and exact Origin. Added CSRF-checked logout button and route.
- Added policy, runtime-contract and synthetic OAuth tests.
- Environment configuration is required but NOT SET: PUBLIC_ORIGIN, GITHUB_OAUTH_CLIENT_ID, GITHUB_OAUTH_CLIENT_SECRET, GITHUB_ALLOWED_USER_ID. No secret/config values were read or created.
- Cloudflare Access remains disabled and not selected. No payment onboarding.
- Exact-code-head Jarvis CI: run `47769797853` / job `146463276695` SUCCESS; 17/17 tests, zero dependency vulnerabilities, Oxlint and TypeScript pass, Worker/client production builds pass. Pool Contract Validation: run `47769797815` / job `146463276258` SUCCESS; dispatch remains false. Live OAuth, hosted DO persistence, browser/device E2E and independent review: NOT RUN.
- Workers Free eligibility, Worker-first asset request costs, DO quotas and Workers AI quota/model route: NOT VERIFIED.
- No model calls, deployment, dispatch, merge, production mutation, Gemini run or Claude run. Intermediate CI failures were fixed before final code-head pass; the final successful code SHA is recorded above.
- Contour A NOT ACCEPTED; Contour B BLOCKED.

Report: ../reports/2026-12-07-pass218-owner-github-oauth-auth-runtime.md

Next: independent security/architecture review; then owner OAuth configuration in protected environment, free-tier/DO quota verification, live login and mobile/desktop authenticated E2E. No merge/deploy before gates.
