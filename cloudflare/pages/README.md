# Cloud Pool Pages preview runtime

This directory contains the deployed Cloudflare Pages advanced-mode Worker and its preview-only D1 migration.

## Deployed preview

- Preview URL: https://preview-pass209.developer-cloud-pool.pages.dev
- Pages project: developer-cloud-pool
- Preview branch: preview-pass209
- Preview binding: POOL_DB
- D1 database: developer-cloud-pool-preview
- Database jurisdiction: eu
- Production binding: intentionally absent

The binding is configured through the Cloudflare Pages project API under `deployment_configs.preview.d1_databases.POOL_DB`. The production configuration was read back after the update and has no D1 binding. A failed attempt to set `fail_open=false` for preview alone was rejected because Cloudflare requires `fail_open` to match across production and preview. No production config was changed to satisfy that constraint.

## Runtime behavior

`_worker.js` serves the already-reviewed Web UI and its health endpoint. On `GET /api/v1/health`, it performs one parameterized read against `pool_runtime_state` through the D1 binding. It never writes to D1.

The endpoint reports one of:
- `connected`: bound D1 and expected runtime row were read successfully
- `not_configured`: no D1 binding was supplied
- `schema_unavailable`: binding exists but the expected row is absent
- `unavailable`: the D1 query failed

Storage errors are not reflected into response bodies. When the storage binding exists but cannot be read, service status is `degraded`, runners remain zero, and all execution/dispatch flags remain false.

Mutating API methods return 405. Unknown API paths return 404. There are no task-admission, owner-authentication, credential or provider routes.

## Migration

Apply `migrations/0001_cloud_pool_preview_runtime_state.sql` once to the preview database. It creates:
- `pool_schema_migrations` — immutable migration history
- `pool_runtime_state` — current preview runtime snapshot with SQL check that dispatch is always false
- `pool_audit_events` — append-only audit events with no UPDATE/DELETE triggers

The initial snapshot has stage `preview`, pool status `not_running`, zero runners and dispatch disabled. The audit log records initialization and the first D1 connection.

The hosted migration was applied on 2026-12-06. Verified through Cloudflare D1 API readback: one migration row, one runtime row, two audit events and four append-only triggers.

## Cost and data boundary

The database is in EU jurisdiction. D1 Free plan documented limits include 10 databases/account, 500 MB/database, 5 GB aggregate storage, 5 million rows read/day and 100,000 rows written/day. D1 Free plan remains available for prototyping; over-limit queries are rejected until reset. This preview performs one indexed row read per health request and no request-time writes.

The connected Cloudflare account's subscription entitlement remains NOT VERIFIED because Billing:Read permission is unavailable. No paid upgrade or paid fallback was made. Do not scale traffic until the account plan/usage has been confirmed. No secrets, Telegram identities or owner data are stored in this preview database.


## Source-of-truth reconciliation — 2026-12-27

The currently deployed preview is backed by source commit `133a6f27714bbf2eb79fd285ef5b54da58ec6638`. The current canonical branch did not contain the deployed observer source. PASS374 restores the Pages Worker, UI assets, migration, test harness and preview smoke workflows into a reviewable branch.

- Pages Worker source: `cloudflare/pages/_worker.js`
- UI source: `web/index.html`, `web/styles.css`, `web/app.js`
- Testable Worker implementation: `src/index.js`
- Runtime migration: `migrations/0001_cloud_pool_preview_runtime_state.sql`
- Direct deployment remains preview-only. Production binding remains intentionally absent.
- The API is read-only. Owner authentication, task admission, executor dispatch and provider execution are not implemented.
