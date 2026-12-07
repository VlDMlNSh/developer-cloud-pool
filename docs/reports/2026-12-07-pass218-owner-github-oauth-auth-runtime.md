# Pass 218 — GitHub OAuth owner-authentication runtime

Date: 2026-12-07  
Status: IMPLEMENTED / CI VERIFIED on code SHA `d1486b9195e82a3c66d0099edfd57a8819f5e519` / NOT CONFIGURED / NOT LIVE-TESTED / NOT DEPLOYED / NOT QUALIFIED.

## Immutable baseline and scope

- Repository: VlDMlNSh/developer-cloud-pool
- Working branch: docs/pass214-cloud-pool-runtime-secrets-audit-2026-12-07
- Target SHA before changes: 2de6affc1534c5429c989d91603b8e0a836b2dbe
- Canonical base branch Основной: 8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd
- PR: #236, OPEN / DRAFT / UNMERGED.
- Scope: implement a fail-closed, owner-only GitHub OAuth gate in Jarvis Cloud Core; add negative policy tests and synthetic OAuth protocol test; protect SPA assets and Agent routes; add persistent session/revocation storage.
- Excluded: reading or setting credentials, configuring GitHub OAuth App, enabling Cloudflare Access, model/provider calls, deployment, task dispatch, merge, production mutation, Gemini or Claude dispatch, Contour B.

## Reuse First

| Candidate | Evidence | Decision |
|---|---|---|
| Cloudflare Agents SDK / Durable Objects SQLite | Existing first chat slice uses AIChatAgent; Durable Objects provide per-object serialized coordination and persistent SQLite state | REUSE for chat and single-owner auth/session store |
| panva/oauth4webapi | MIT, zero runtime dependencies, Workerd/Cloudflare Workers supported; upstream v3.8.9 package manifest blob 8e15037613147842f88779f92a6668cafb994ae6, built entry Git blob 73db3349285a33d229c5e49a3dc170d9e7ff0384; package metadata identifies v3.8.9 and MIT | VENDOR unmodified built ESM with upstream MIT license; avoids an unlocked npm dependency and keeps the existing npm lock/audit surface unchanged |
| Prior synthetic compatibility proof | PR #30 tested GitHub Code + PKCE and client_secret_post using mocked fetches | ADAPT as the runtime protocol test pattern; current code adds a vendored v3.8.9 test |
| Cloudflare Access | Current account API says Access is not enabled; Issue #22 records the no-card onboarding constraint | REJECT; keep GitHub OAuth path |

## Implementation

- Added src/auth-policy.mjs: strict opaque-token shape, duplicate-cookie rejection, HTTPS origin equality, immutable GitHub numeric ID allowlist, exact OAuth scope, session expiry/revocation checks and fixed callback URL builder.
- Added vendored vendor/oauth4webapi-3.8.9.mjs unchanged from upstream; preserved LICENSE.oauth4webapi.txt.
- Added AuthStore Durable Object with SQLite tables for one-use OAuth state and revocable sessions. State records expire after 10 minutes; session records expire after eight hours. Limits: 50 pending states and 10 live sessions.
- Implemented GitHub Authorization Code + PKCE S256; exchange uses ClientSecretPost; profile lookup uses protectedResourceRequest.
- OAuth requests only read:user. Token response scope and GitHub X-OAuth-Scopes must both be exactly read:user; broader inherited grants fail closed.
- The Worker compares GitHub's immutable numeric id against GITHUB_ALLOWED_USER_ID; it does not authorize by username.
- OAuth access token is never persisted. The session is a random 256-bit __Host-jarvis_session cookie; only its SHA-256 hash and owner identity are stored in the DO.
- Worker-first static asset routing enforces auth before SPA assets are returned. /agents/* additionally requires exact HTTPS Origin. /auth/logout is POST-only, checks Origin and revokes the DO session.
- Added the UI Sign out control.
- Required environment keys: PUBLIC_ORIGIN, GITHUB_OAUTH_CLIENT_ID, GITHUB_OAUTH_CLIENT_SECRET (secret), GITHUB_ALLOWED_USER_ID. Callback URI is fixed to PUBLIC_ORIGIN + /auth/github/callback. No value was read, set, or committed.

## Tests and verification

- Added auth-policy negative tests for cookie shape/duplication, security attributes, HTTPS Origin, exact numeric owner IDs, scope restriction, session expiry/revocation and callback URL constraints.
- Added runtime contract tests for Worker-first assets, missing-config fail-closed behavior, awaited state consumption, PKCE integration, token/session storage separation, auth-before-Agent routing, per-request owner allowlist checks, Origin checks and logout revocation. Added `.d.mts` declarations for both `.mjs` modules so TypeScript checks the vendored OAuth API and policy-module import surface.
- Added synthetic oauth4webapi 3.8.9 protocol test with mocked GitHub token/profile responses; no external OAuth request occurs in the test.
- Exact code SHA `d1486b9195e82a3c66d0099edfd57a8819f5e519`: [Jarvis Cloud Core run 47769797853](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47769797853), job `146463276695`, SUCCESS. Steps: npm ci; full and production audit (0 vulnerabilities); Wrangler binding type generation; 17/17 tests; Oxlint (0 warnings/errors); TypeScript; Vite 8.4.1 production builds for Worker and client.
- Same exact code SHA: [Pool Contract Validation run 47769797815](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47769797815), job `146463276258`, SUCCESS. Logs confirm `POOL_DISPATCH_ENABLED: false`, workflow security assertions and `POOL_CONTRACT_VALIDATION=PASS`.
- Intermediate CI was intentionally used to fail closed and correct defects: run `47769002570` exposed two stale contract assertions (15/17 tests); run `47769384339` passed all tests but caught missing type declarations and type narrowing; run `47769636241` caught the incorrect relative path to the vendored OAuth module. These were fixed before the successful exact code SHA above.
- Live OAuth / Cloudflare runtime / Durable Object hosted test: NOT RUN.
- Browser iPhone/desktop E2E: NOT RUN.
- Independent security review: NOT RUN.
- OAuth environment configuration and callback registration: NOT RUN.
- Workers Free entitlement, static request cost, DO quota and AI inference budget: NOT VERIFIED.

## Security notes and residual risks

- No secret values were accessed or exposed.
- No GitHub OAuth app or account resource was created; no Cloudflare Access activation.
- No deployment. Public preview is prohibited until owner configuration, free-tier checks, exact-head CI, independent security review and explicit preview authorization.
- Worker-first assets mean static JS/CSS requests also invoke the Worker and count against Worker request allocation. Verify free quota before deployment.
- The first AuthStore is a single deterministic DO for a single-owner workload. It is not a multi-tenant identity service; scale and backup/restore have not been qualified.
- GitHub OAuth app scopes inherited from previous grants are rejected unless exactly read:user; if an old grant is broader, sign-in fails closed.
- No IP-based login rate limiter was added; DO caps bound pending state/session rows but do not constitute full abuse protection.
- No authorization for tasks, model tools, shell, files, MCP, workflow dispatch or external operations is added.

## Governance and PR disposition

- PR #236 remains OPEN / DRAFT / UNMERGED; current code SHA verified by CI is listed above. No formal independent reviews are recorded.
- Active repository ruleset `26550182` applies to `refs/heads/Основной`: requires pull requests, deletion/non-fast-forward protection and resolved review threads. It sets `required_approving_review_count: 0`; project governance nevertheless requires independent security/architecture review before merge and preview. No merge is permitted in this pass.
- Canonical base remains `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd` at the PR metadata read.

## Disposition

Contour A: NOT ACCEPTED.  
Contour B: BLOCKED.  
Merge/deploy/dispatch: NOT AUTHORIZED / NOT RUN.

Next: obtain independent security/architecture review of OAuth/DO/session boundaries. After approval, configure a dedicated GitHub OAuth App in a protected environment, verify Workers Free/DO request quota without reading secret values, run live OAuth and authenticated mobile/desktop E2E, then evaluate the remaining Contour A gates. Keep PR draft and do not merge/deploy.
