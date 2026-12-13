# Pass 331 — OAuth lineage reconciliation and logout CSRF review

Date: 2026-12-13

Status: VERIFIED for repository-state reconciliation and the static security finding. OAuth integration into the current Console remains NOT IMPLEMENTED. Contour A remains NOT ACCEPTED; Contour B remains BLOCKED.

## Immutable inputs

- Canonical Contour A base: `Основной` @ `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`.
- OAuth stack candidate: PR #252 @ `56c6cb0368d06abeb89b3f7eb2cb484c538295ef`.
- OAuth stack base: PR #248 @ `c0d5c67b0041b7cdc57d1208968ee70da046e310`.
- Clean current-base Console integration: PR #261 @ `231c3d724f3c7cdd59f6a8b1f43927afb46234e0`, based on PR #257 @ `47eda9f01909f8dbb522b84df4ecc9c6b894c9de`.
- Current canonical head is still `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`; the #261 branch is an unmerged integration candidate, not canonical production code.

## Scope

One bounded source-lineage and OAuth security-review pass:
1. Re-read canonical repo metadata, active ruleset, Context Window, relevant PR metadata, changed-file inventories, workflow evidence and Issue #239.
2. Compared the full OAuth PR #252 head to current canonical.
3. Inspected the latest OAuth session/logout implementation and its runtime test coverage.
4. Recorded a concrete source-level CSRF side-effect finding in PR #252 and Issue #239.

No application/runtime code was changed. No branch was force-pushed, merged or deployed. No secrets, live OAuth credentials, Turnstile tokens, provider calls, hosted D1 writes or dispatch were used.

## Reuse First and lineage decision

- REUSE candidate: vendored `oauth4webapi 3.8.9`, MIT licensed, zero runtime dependencies, and explicitly used by the old Jarvis OAuth code for Authorization Code + PKCE validation and token exchange.
- REUSE candidate: existing Cloudflare Durable Objects / SQLite storage semantics, existing Node built-in test runner and current Console Worker surface.
- DO NOT transplant the old Jarvis chat runtime wholesale. The OAuth stack includes a separate AIChatAgent, Workers AI model route, chat UI, lockfile and deployment configuration that are not required to add owner authentication to the Pool Console. Workers AI free entitlement/quota remains NOT VERIFIED.
- PR #236 → #240 → #241 → #243 → #248 → #252 is a stacked ancestry, not a clean current-base implementation. Comparing PR #252 head to canonical returns DIVERGED: 167 commits ahead, 8 behind, merge base `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`, 48 changed files. Direct merge/rebase of the whole stack is rejected as unsafe. Reconstruct only the minimal reviewed auth/session component onto the current Console base in a new bounded candidate.

## Existing OAuth implementation and CI evidence

PR #252 contains:
- owner GitHub OAuth Code + PKCE S256, exact immutable numeric owner-ID check and `read:user` scope checks;
- opaque `__Host-jarvis_session` cookie with Secure, HttpOnly, SameSite=Lax, Path=/ and 8-hour expiry;
- Durable Object SQLite state/session storage, one-use state consumption, session expiry/revocation/capacity;
- Turnstile POST-only challenge, server-side Siteverify fixed to expected hostname/action, hashed replay ledger and atomic admission of Turnstile fingerprint + OAuth state + PKCE verifier + rate event;
- CSP allowance for the Turnstile widget and Worker runtime tests.

Historical PR #252 merge-result workflow:
- Run `48792481781`, job `150008919388`: SUCCESS.
- It checked out merge-result `393ae97da2a47c0deb3df87426c01da56f9fa541` (PR #252 head merged into old base PR #248 @ `c0d5c67b0041b7cdc57d1208968ee70da046e310`), not the current canonical base.
- Workers runtime tests: 2 files / 26 tests passed.
- Contract tests: 42 passed.
- Production and complete dependency audits: 0 advisories.
- Oxlint, TypeScript, Wrangler binding generation and Worker/client production builds: SUCCESS.
- This is verified historical CI for that old merge-result only. It is not current-base CI, browser E2E, hosted DO verification, live OAuth, or independent security review.

## Pass 331 security finding

The latest PR #252 `cloudflare/jarvis-core/src/server.ts` logout path rejects a request whose Origin is missing or does not exactly match `PUBLIC_ORIGIN`, but constructs its 403 response with `clearSecureCookie(SESSION_COOKIE)`. Thus the rejected CSRF request still emits a session-cookie deletion instruction. A cross-site top-level form POST may therefore cause a forced-logout / availability side effect even though the request was denied. The server-side cookie mutation is verified from source; browser-level reproduction has NOT RUN and is explicitly still required.

Finding recorded:
- PR #252 discussion: https://github.com/VlDMlNSh/developer-cloud-pool/pull/252#issuecomment-7666274395
- Issue #239 discussion: https://github.com/VlDMlNSh/developer-cloud-pool/issues/239#issuecomment-7666277643

Required remediation:
1. On missing/invalid Origin, return 403 without any session-cookie mutation.
2. Only after exact-Origin validation, revoke the server-side session and expire the cookie.
3. Add a Workers runtime integration regression: cross-origin POST => 403, no Set-Cookie, session remains active; same-origin POST => session revoked and cookie expired.
4. Re-run exact-head and merge-result tests on a clean current-base candidate.
5. Obtain independent security review on the exact final SHA. This review is author-side only; the connector rejected a formal REQUEST_CHANGES review because the connected identity is the PR author.

Issue #239 remains OPEN. This finding does not assert an authentication bypass.

## Current governance / blockers

- PR #252 and all ancestors #236/#240/#241/#243/#248 remain OPEN / DRAFT / UNMERGED; PR #236 still reports mergeable=false.
- PR #236 has one COMMENTED review, not an approval. PR #240/#241/#243/#248/#252 have zero formal reviews.
- PR #255 and #257 remain OPEN / DRAFT / UNMERGED on canonical base. PR #261 remains OPEN / DRAFT / UNMERGED on PR #257 base; it is the current Console integration candidate.
- Active ruleset #26550182 is verified: applies to `refs/heads/Основной`, requires PR and review-thread resolution, blocks deletion and non-fast-forward, but requires 0 approving reviews and has no bypass actors.
- Branch-protection endpoint remains NOT VERIFIED (403 from the connected integration).
- Current Console remains a static graphite shell with public health and a read-only D1 schema-count endpoint. Owner OAuth/session is NOT IMPLEMENTED there; no task API, task mutation, execution dispatch or production deployment exists.
- Workers Free entitlement/billing and hosted D1 schema/authorization gates remain as previously recorded; no billing writes, resource provisioning or deployment are permitted.

## Reuse-first next step

Create one clean candidate based on the current Console integration ref (PR #261 current head after this checkpoint), not on the old OAuth branch ancestry. Port only the minimal AuthStore/session/OAuth + Turnstile gate into `cloudflare/pool-console`, retain the no-task-mutation/no-dispatch boundary, fix the rejected-Origin cookie side effect before integration, and add real Workers runtime coverage. Keep the existing D1 Console API read-only and protect it server-side. Do not copy the AI chat UI or activate Workers AI.

## Metrics and disposition

- OAuth stack comparison: DIVERGED, 167 ahead / 8 behind current canonical.
- Historical #252 merge-result CI: 26/26 Workers runtime tests; 42/42 contract tests; audits 0; build/type/lint PASS.
- Current-base OAuth CI: NOT RUN.
- Pass 331 application code changes: 0.
- Pass 331 tests executed: 0 (source review and CI evidence inspection only).
- Independent review: NOT RUN.
- Actual engineering time: NOT MEASURED.
- Status: lineage/security finding VERIFIED; current-base auth integration BLOCKED pending clean reconstruction and regression coverage; Contour A IN PROGRESS / NOT ACCEPTED; Contour B BLOCKED.

Next concrete pass: implement the logout-CSRF correction and begin the minimal owner-auth integration on a clean current-Console branch, with a Worker-runtime test proving invalid-Origin requests have no cookie side effects.

Canonical MediaHub map (Contour B remains deferred): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
