# Cloud Pool Console — first executable slice

This is a separate Worker application. It deliberately does not modify the inert
local D1 proof entrypoint under `proofs/d1-ledger`.

## Implemented

- `GET /`: responsive, static browser console.
- `GET /health`: process health.
- `GET /api/status`: read-only D1 connectivity/schema-count probe.
- Security headers, no-store caching, method allowlist, fail-closed D1 errors.
- No task submission, provider calls, secrets, task payload reads, D1 writes,
  migrations, executor dispatch, or execution authorization.

The D1 query reads only the SQLite schema catalog. It is not a production ledger
qualification and does not prove that the hosted D1 database contains the required
pool schema.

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
