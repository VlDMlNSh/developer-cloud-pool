# Cloud Pool Console — first executable slice

This is a separate Worker application. It deliberately does not modify the inert
local D1 proof entrypoint under `proofs/d1-ledger`.

## Implemented

- `GET /`: responsive, static browser console.
- `GET /health`: process health.
- `GET /api/status`: read-only D1 connectivity/schema-count probe.
- Security headers (`CSP`, `HSTS`, `Permissions-Policy`, `nosniff`, `Referrer-Policy`, frame denial), no-store caching, method allowlist, fail-closed D1 errors.
- No task submission, provider calls, secrets, task payload reads, D1 writes,
  migrations, executor dispatch, or execution authorization.

The D1 query reads only the SQLite schema catalog. It is not a production ledger
qualification and does not prove that the hosted D1 database contains the required
pool schema.

The response-header contract is applied to HTML, JSON success responses, and route/method errors; regression tests assert the complete policy on each response class. HSTS is emitted with a one-year max-age and does not enable `includeSubDomains`.

## Local validation

From this directory, with Node.js 20 or newer:

```sh
npm test
npm run check
```

No runtime or development dependencies are required. The implementation uses the
Cloudflare Workers Request/Response and D1 binding APIs directly; adding Hono for
three fixed routes would add a dependency without providing a needed capability.

## Deployment gate

`wrangler.jsonc` intentionally contains a zero UUID placeholder. Do not deploy it
as-is. Before deployment, provision a dedicated non-production D1 database,
obtain explicit owner approval for the Cloudflare resource and quota, replace the
placeholder with that database ID, and configure the Worker binding. Do not point
this console at production or run the D1 proof migrations against a hosted database.

The console remains read-only and `dispatchEnabled=false`. Enabling task admission
requires a separately reviewed adapter that consumes the qualified D1 admission
receipt and approved controller; this Worker does not implement that authority.


## Hosted preview database boundary (verified 2026-12-12)

The existing Cloudflare database named `developer-cloud-pool-preview` is a legacy preview/runtime-state database, not the isolated proof schema. Read-only inspection found the tables `pool_audit_events`, `pool_runtime_state`, and `pool_schema_migrations` (plus Cloudflare-managed `_cf_KV`). Its migration ledger contains version `1`, named `001_cloud_pool_preview_runtime_state`.

This version number is local to that database's own migration history. It is not equivalent to migration `0001` in `proofs/d1-ledger`. The latter is a local-only, synthetic D1 proof with its own 20-file migration manifest and independent upgrade fixture. Migration `0001` creates `pool_approval_ledger`; it does not describe or upgrade the hosted preview runtime-state schema. The proof README and Wrangler config explicitly isolate it from hosted resources.

Therefore:

- Do not apply `proofs/d1-ledger/migrations` to `developer-cloud-pool-preview`.
- Do not treat the hosted migration version and proof migration count as comparable schema versions.
- Keep the console's D1 UUID placeholder unchanged until a dedicated, non-production database is separately provisioned and its free-tier entitlement, owner authorization, schema bootstrap, rollback and quota are verified.
- The current Worker is still a static/read-only shell. Its schema-count endpoint does not validate ledger compatibility or authorize any task operation.

No hosted database writes, migration, database creation or Worker deployment occurred during this inspection.


## Owner authentication candidate (Pass 333)

- GitHub OAuth Code + PKCE, requesting only `read:user`, with strict immutable numeric owner-ID allowlisting.
- Server-side SQLite Durable Object stores single-use OAuth state, hashed Turnstile replay fingerprints, rate-limit events, and hashed session-token records. The browser receives only an opaque `__Host-pool_console_session` cookie (Secure, HttpOnly, SameSite=Lax, Path=/; 8-hour maximum).
- Turnstile Siteverify is server-side, fixed to Cloudflare's endpoint, and validates configured hostname and action. The local DO atomically admits state/PKCE, token replay fingerprint and rate-limit event.
- Invalid/missing Origin logout returns 403 with no Set-Cookie and no session mutation. Same-origin logout revokes server-side state and expires the cookie.
- `/api/status` requires a valid owner session. The D1 query remains read-only. Task admission, D1 writes/migrations, executor dispatch, shell, provider/model calls and production changes remain disabled.
- Required future configuration names: `PUBLIC_ORIGIN`, `GITHUB_OAUTH_CLIENT_ID`, `GITHUB_OAUTH_CLIENT_SECRET`, `GITHUB_ALLOWED_USER_ID`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`. No values are in source and no values were read or configured during the implementation.
- Current evidence is synthetic/local-runtime only; live OAuth, real Turnstile, hosted DO persistence, device/browser E2E and deployment remain NOT VERIFIED / NOT RUN.
