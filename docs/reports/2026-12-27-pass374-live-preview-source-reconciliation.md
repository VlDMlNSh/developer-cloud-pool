# PASS374 — live preview source-of-truth reconciliation

Date: 2026-12-27  
Canonical target: `Основной` @ `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`  
Deployed preview source: `133a6f27714bbf2eb79fd285ef5b54da58ec6638`  
Working branch: `reconcile/pass374-live-preview-source-of-truth`  
Scope: restore the deployed, read-only Pages observer source to a reviewable canonical-base branch; strengthen live-preview smoke coverage. Preview only.

## Live infrastructure evidence

Cloudflare Pages project `developer-cloud-pool` read back successfully.

- Latest deployment ID: `7c9a0ba3-4b50-4489-8084-0ad165c130ab`.
- Environment: preview; deployment stage: success.
- Source branch/commit: `preview-pass209` / `133a6f27714bbf2eb79fd285ef5b54da58ec6638`.
- Preview alias: https://preview-pass209.developer-cloud-pool.pages.dev
- EU D1 database: `developer-cloud-pool-preview`, UUID `c8c0e4c4-5bb6-4b28-968e-510645747bdf`.

Read-only D1 queries verified:
- Migration 1: `001_cloud_pool_preview_runtime_state`.
- Runtime row: stage `preview`, pool_status `not_running`, active_runners `0`, dispatch_enabled `0`, source_sha `133a6f27714bbf2eb79fd285ef5b54da58ec6638`.
- Audit events: 2.
- Tables: `pool_runtime_state`, `pool_audit_events`, `pool_schema_migrations` (plus Cloudflare internal `_cf_KV`).
- Four append-only triggers: update/delete guards for audit events and migration history.

The D1 database-list API returned `num_tables=0`, which conflicts with direct `sqlite_master` query results. Treat the list metadata as stale; direct read-only SQL is the stronger evidence.

## Source drift

The canonical target `a831f4a76c66ef12474f8ab4a7ea899d751de4fd` did not contain the source code backing the deployed Pages preview. The exact deployed source commit `133a6f2...` did contain the observer Worker, UI, migration, tests, package lock, Wrangler config and public smoke workflows.

The root README also still described the retired label-driven DSH dispatch flow and instructed setting `POOL_DISPATCH_ENABLED=true`. That instruction is unsafe and invalid: the current canonical Pool Supervisor is heartbeat-only and the legacy DSH worker is retired/fail-closed.

## Changes proposed

- Restore Pages Worker source at `cloudflare/pages/_worker.js`.
- Restore responsive UI at `web/index.html`, `web/styles.css`, `web/app.js`.
- Restore Hono Worker test source at `src/index.js`, D1 migration, package metadata/lockfile and Wrangler config.
- Restore Node test and UI validation workflows.
- Add direct tests for the actual Pages Worker: live-state contract, D1 failure redaction, mutation rejection, unknown API rejection, UI shell and security headers.
- Update public preview smoke from PASS208 to PASS209 and require a connected D1 binding, durable state timestamp, 40-character source SHA, and dispatch false.
- Correct README and Pages runtime documentation. Explicitly prohibit re-enabling legacy DSH label dispatch.

## Reuse First

- Cloudflare Pages/Workers/D1: REUSE existing deployed stack.
- Hono 4.13.16: REUSE; MIT; already pinned in the deployed source.
- Wrangler 4.158.0: REUSE; MIT/Apache-2.0; already pinned.
- Node built-in test runner: REUSE; no extra runtime dependency.
- No new third-party runtime components.

## Safety boundary

- No D1 writes or migrations applied.
- No Pages deployment or production configuration changes.
- No task admission, runner dispatch, provider/model call, secret read, or credential mutation.
- No change to production bindings. Preview remains read-only and dispatch remains false.

## Verification status

Code/test head: `fcac030a3f4579675360a062790c3d1ccdd8e076`.

- Cloudflare deployment and D1 state readback: VERIFIED.
- Observer Validation run [52149497795](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52149497795), job `161256849178`: SUCCESS; `npm ci`, `npm run check`, 11/11 Node tests, and `npm run validate:ui` all passed.
- Pool Contract Validation run [52149497802](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52149497802), job `161256849299`: SUCCESS; workflow YAML, pinned Actions, fail-closed retired worker/supervisor contracts passed.
- Public Pages Preview Smoke run [52149497851](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52149497851), job `161256849283`: SUCCESS against PASS209; HTML/CSS/JS fetched and health contract confirmed D1 connected, durable timestamp/source SHA present, and dispatch disabled.
- Initial observer run [52149431320](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52149431320) failed 10/11 because the Pages Worker returned 404 rather than 405 for mutation methods on unknown API paths. Fixed in `fcac030a...`; rerun passed 11/11.
- Independent review: NOT RUN under the existing sequencing decision to defer it until the pool is operational.
- Defects remaining from this pass: 0 known. Existing Node deprecation warnings from pinned GitHub Actions remain informational; no action version bump included.

## Decision and next step

This pass restores source-of-truth and adds live preview verification; it does not activate task execution. Next: finish the Context Window/checkpoint update, create the Draft PR, inspect exact-head CI and public smoke. Then proceed to owner authentication and a qualified D1-backed task admission route. Do not revive legacy DSH dispatch.

Contour A: NOT ACCEPTED. Contour B: BLOCKED.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
