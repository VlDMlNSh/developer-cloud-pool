# Pool Console Owner Authentication — Implementation Plan

> **For agentic workers:** implement this plan task-by-task with the existing repository workflow. The implementation is intentionally one bounded vertical slice.

**Goal:** Add owner-only GitHub OAuth authentication to the current Pool Console, with server-side sessions, a Turnstile gate, and no task mutation or executor authority.

**Architecture:** Keep the existing Cloudflare Worker and D1 status query. Add a SQLite-backed Durable Object for one-time OAuth state, hashed sessions, Turnstile replay fingerprints, and atomic start-rate admission. Use the already vetted MIT-licensed `oauth4webapi 3.8.9` for OAuth Code + PKCE; the Worker never sends tokens or secrets to the browser. Serve a minimal Turnstile sign-in form until the exact numeric owner GitHub ID is authenticated.

**Tech Stack:** Cloudflare Workers, SQLite-backed Durable Objects, `oauth4webapi 3.8.9` vendored ESM, `@cloudflare/vitest-plugin 1.4.7`, Vitest 4.1.12, existing Node `node:test` suite.

**Spec:** Pass 331 decision and Issue #239; current Pool Console worker on PR #261 SHA `e925322d0b00bf9cabfbf8a5fb44a2d15d5b6014`.

## Global Constraints

- Working base: PR #261 head `e925322d0b00bf9cabfbf8a5fb44a2d15d5b6014`, based on PR #257 head `47eda9f01909f8dbb522b84df4ecc9c6b894c9de`; do not merge or rebase the old OAuth stack.
- Canonical default SHA is `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`; this branch is a stacked, unmerged integration candidate.
- OAuth requests only `read:user`; accept only the configured immutable numeric GitHub owner ID. Store only SHA-256 session-token hashes and owner identity.
- Session cookie: `__Host-pool_console_session`, Secure, HttpOnly, SameSite=Lax, Path=/; 8-hour maximum session lifetime. OAuth state cookie expires after 10 minutes.
- Turnstile Siteverify is server-side, fixed to the official endpoint, configured HTTPS hostname, action `oauth_start`, five-minute token lifetime, and local one-use fingerprint ledger.
- Cross-origin logout must return 403 without any `Set-Cookie` header and without revoking the session.
- The D1 endpoint remains read-only. No task intake, D1 writes/migrations, dispatch, arbitrary workflows, shell, provider calls, or AI binding.
- No credentials are read or added to source. Runtime tests use synthetic values and mocked Siteverify/GitHub responses. No Cloudflare deployment or hosted resource changes.

## Review Focus

- Cross-origin or missing-Origin logout: 403, no cookie mutation, existing session remains active.
- Same-origin logout: revoke server-side session and expire cookie.
- Turnstile failure, replay, missing client IP, wrong action/hostname: fail closed before OAuth state admission.
- OAuth callback state mismatch, expired/replayed state, broad scope, wrong numeric owner ID: reject without creating a session.
- Session expiry/revocation/capacity and isolate eviction: persisted SQLite state, not process memory.
- Missing OAuth/Turnstile configuration: fail closed, never fall back to unauthenticated console access.

---

### Task 1: Workers runtime test harness and first failing CSRF regression

**Files:**
- Modify: `cloudflare/pool-console/package.json`
- Create: `cloudflare/pool-console/package-lock.json`
- Create: `cloudflare/pool-console/vitest.runtime.config.ts`
- Create: `cloudflare/pool-console/runtime-tests/owner-auth.test.ts`
- Modify: `.github/workflows/pool-console-validation.yml`

**Implementation:** Reuse the exact pinned `@cloudflare/vitest-plugin 1.4.7` / Vitest 4.1.12 lock from the already-tested D1 proof. Add a Workers runtime test asserting invalid-Origin logout is 403 and emits no Set-Cookie. Run the test before the implementation and verify the expected red result.

### Task 2: Durable auth state and shared security policies

**Files:**
- Create: `cloudflare/pool-console/src/auth-policy.mjs`
- Create: `cloudflare/pool-console/src/owner-auth-store.mjs`
- Create: `cloudflare/pool-console/vendor/oauth4webapi-3.8.9.mjs`
- Create: `cloudflare/pool-console/vendor/LICENSE.oauth4webapi.txt`
- Modify: `cloudflare/pool-console/wrangler.jsonc`

**Interfaces:**
- `OwnerAuthStore.admitOAuthStartAttempt(clientIp, tokenHash, stateHash, verifier, tokenExpiresAt, stateExpiresAt, now)`
- `OwnerAuthStore.consumeOAuthState(stateHash, now)`
- `OwnerAuthStore.createSession(tokenHash, ownerId, ownerLogin, issuedAt, expiresAt)`
- `OwnerAuthStore.getSession(tokenHash, now)`
- `OwnerAuthStore.revokeSession(tokenHash, now)`

**Validation:** SQLite-backed DO, one global owner auth object, atomic admission, per-client 10/10-minute rate limit, global/state/replay caps of 50, hashed IP pseudonyms, hashed session tokens, bounded expiry and exact one-time state consumption.

### Task 3: Worker authentication and protected read-only Console

**Files:**
- Modify: `cloudflare/pool-console/src/worker.mjs`
- Modify: `cloudflare/pool-console/test/worker.test.mjs`
- Modify: `cloudflare/pool-console/runtime-tests/owner-auth.test.ts`

**Routes:** public `GET /health`; unauthenticated `GET /` renders Turnstile login; `POST /auth/github/start` verifies exact Origin and Turnstile before atomic admission; `GET /auth/github/callback` exchanges code, validates exact owner identity/scope and creates a hashed session; `POST /auth/logout` requires exact Origin; `GET /api/status` is owner-session protected and remains D1 read-only.

**Security:** no-store and CSP/security headers on all response classes; no secrets/tokens in HTML, JSON, or logs; no cookie clear on rejected CSRF requests.

### Task 4: Exact-head, merge-result and evidence update

Run `npm run check`, `npm test`, and `npm run test:runtime` on exact push SHA and PR merge-result. Confirm the full Console suite, Workers runtime tests, lockfile, workflow path coverage, and final Git diff. Update the Pass 332 checkpoint and GitHub Context Window. Keep PR Draft pending independent security review. Do not merge or deploy.

