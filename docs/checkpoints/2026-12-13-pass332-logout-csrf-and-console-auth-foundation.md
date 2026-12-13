# Pass 332 — logout CSRF remediation and current-Console auth foundation

Date: 2026-12-13

Status: VERIFIED for legacy OAuth logout remediation on its old merge-result and for the current Console fail-closed logout boundary at candidate runtime-test scope. Full owner authentication remains NOT IMPLEMENTED. Contour A remains NOT ACCEPTED; Contour B remains BLOCKED.

## Frozen inputs and branch lineage

- Canonical Contour A default: `Основной` @ `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`.
- Current D1 integration PR #257: `47eda9f01909f8dbb522b84df4ecc9c6b894c9de`.
- Current Console PR #261: `e925322d0b00bf9cabfbf8a5fb44a2d15d5b6014`, based on PR #257; OPEN/DRAFT/UNMERGED.
- Current Console auth foundation branch: `feat/pool-console-owner-auth-pass332-2026-12-13`; PR #262, based on PR #261. Candidate implementation/test SHA before documentation: `c656408f3d825ec0e6517446ff545553357fcb8e`.
- Legacy OAuth PR #252 remains based on PR #248 @ `c0d5c67b0041b7cdc57d1208968ee70da046e310`, not canonical. It is not a valid integration base.

## Scope

1. Correct the Pass 331 logout CSRF cookie side effect in the legacy OAuth implementation and add real Workers runtime coverage.
2. Establish the first Workers runtime test harness and fail-closed logout Origin boundary on a clean current Console branch based on PR #261.
3. Keep all authentication and task execution incomplete/fail-closed; no deployment, secret use or task dispatch.

## Reuse First

- Reused pinned `@cloudflare/vitest-plugin 1.4.7` and Vitest 4.1.12 with lockfile and no additional runtime dependencies.
- Reused native Workers Request/Response APIs and existing Node test suite.
- Runtime harness uses synthetic-only values and local bindings; no remote bindings, .dev.vars, or secrets.
- The pinned workerd binary supports compatibility dates through 2026-10-26. Test-only Miniflare date is pinned to 2026-10-26; production Wrangler compatibility date remains 2026-12-12. This distinction must be kept explicit.

## Legacy OAuth remediation (PR #252)

- Changed `cloudflare/jarvis-core/src/server.ts`: invalid or missing Origin now returns `403 CSRF_ORIGIN_REJECTED` with no Set-Cookie.
- Added `runtime-tests/logout-origin.test.ts`: cross-origin request returns 403, emits no cookie mutation and leaves the server-side session active; same-origin request revokes the session and expires the cookie.
- Updated existing `runtime-tests/worker-http.test.ts` to assert that rejected cross-origin logout has no Set-Cookie.
- Final PR #252 head: `6c5979bbc46843e45e5af10297006abb1212d0ea`.
- CI run `49069923608`, job `150940855557`: SUCCESS on merge-result `eee5bc6...` against old base PR #248. Runtime suites 28/28, contract tests 42/42, production and full dependency audit each report 0 vulnerabilities, lint/typecheck and production build passed.
- This is verified old-lineage merge-result CI, not current canonical integration or independent security review. Do not merge the stacked legacy PR.

## Current Console foundation (PR #262)

- Added local Cloudflare Workers Vitest runtime harness and pinned lockfile; no remote bindings or secret reads.
- Runtime-only compatibility date aligned to pinned workerd (2026-10-26); production Wrangler date unchanged.
- Added `POST /auth/logout` fail-closed boundary to current Console Worker:
  - non-POST => 405;
  - invalid/missing Origin or invalid configured HTTPS origin => 403 without Set-Cookie;
  - same-origin => 503 AUTHENTICATION_NOT_CONFIGURED because durable sessions/revocation are not yet implemented.
- Added Workers runtime regressions for cross-origin and missing-Origin logout; both prove no Set-Cookie.
- Initial workerd runtime harness failure due unsupported 2026-12-12 date was corrected in the test-only Miniflare config.
- Initial red regression on the unimplemented route returned 405 rather than expected 403; implementation now returns 403 for invalid/missing Origin.
- Successful exact candidate push run `49070284022`, job `150942018448`, checked out exact SHA `c656408f3d825ec0e6517446ff545553357fcb8e`: existing Console suite 8/8; new Workers runtime suite 2/2; syntax validation PASS. The documentation-updated head `cb70bc809c86c6161b6b12a81cee10ab8c54f8c0` was then validated by exact-head push run `49070462512`, job `150942586236`, SUCCESS, and PR merge-result run `49070466784`, job `150942599780`, SUCCESS on merge-result `7f437fd...` against PR #261 head `e925322d0b00bf9cabfbf8a5fb44a2d15d5b6014`. Both logs checked out the expected immutable revisions and reported Console 8/8, Workers runtime 2/2, syntax PASS.
- Draft PR #262: https://github.com/VlDMlNSh/developer-cloud-pool/pull/262
- PR #262 is stacked on PR #261; PR #261 is stacked on PR #257. No merge or deploy.

## Explicit non-implementation / remaining blockers

- GitHub OAuth authorization-code + PKCE, Turnstile verification, one-use state admission, Durable Object AuthStore, opaque session issue/lookup/revocation, authenticated Console/API and browser E2E are NOT IMPLEMENTED in current Console.
- The current Console same-origin logout returns 503 AUTHENTICATION_NOT_CONFIGURED by design; no session cookie is issued or revoked.
- D1 status endpoint remains read-only. No task intake, D1 mutation/migration, executor dispatch, model routing, arbitrary workflow, shell or provider call.
- Current-base OAuth CI beyond the initial logout boundary: NOT RUN.
- Independent security review: NOT RUN. PR #252 is author-side only; PR #262 has no independent review.
- Current canonical branch is still unchanged; all candidate PRs are unmerged.
- No secrets, real OAuth credentials, Turnstile tokens, hosted D1 data or billing details were read. No Cloudflare deployment/resource mutation or paid fallback.

## Metrics and disposition

- Legacy OAuth logout remediation: code changed; merge-result CI PASS.
- Current Console foundation: one Worker route boundary plus two runtime regression tests; candidate CI PASS at SHA `c656408...`.
- Current Console full authentication: NOT IMPLEMENTED.
- Tests: legacy OAuth runtime 28/28, contract 42/42; Console runtime 2/2 and Node suite 8/8.
- Actual engineering time: NOT MEASURED.
- Status: narrow CSRF boundary VERIFIED; overall owner-auth foundation IN PROGRESS; Contour A IN PROGRESS / NOT ACCEPTED; Contour B BLOCKED.

Next concrete pass: implement current Console AuthStore and GitHub OAuth/PKCE + Turnstile admission in this clean branch, protect the read-only status endpoint server-side, add full Workers runtime tests for callback/session/expiry/replay/CSRF, then exact-head and merge-result validation. Keep task intake and dispatch disabled until independent security and governance gates pass.
