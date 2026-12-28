# PASS393 — reconcile the existing Pages preview and hosted D1 against the current admission proof

Date: 2026-12-28

## Status

**VERIFIED — existing preview runtime and hosted D1 were read and reconciled. NOT QUALIFIED — hosted admission schema, free-plan entitlement and live executor remain unqualified.** This pass continues the existing Cloudflare Pages + EU D1 solution; it does not propose a new account, service, database, or infrastructure provider.

## Frozen refs

- Cloud Pool canonical branch `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- D1/controller PR #288: `37d6b6d3b37557265c54d83ce4caacf8d2c896f9`, OPEN / DRAFT / UNMERGED.
- Documentation branch: `docs/pass372-current-runtime-and-persistent-host-audit-2026-12-27`, pre-pass HEAD `7cc8fb479c8d2db3a97720a205183059b502f85e`.
- MediaHub PR #767: OPEN / DRAFT / UNMERGED; unchanged.
- Issue #96: OPEN; no new owner comment/event.

## Existing solution verified

- Existing Cloudflare Pages project: `developer-cloud-pool`, production branch `Основной`, static asset directory `web`.
- Existing preview deployment: `https://preview-pass209.developer-cloud-pool.pages.dev`, deployment `7c9a0ba3-4b50-4489-8084-0ad165c130ab`, successful on 2026-12-06 from `preview-pass209` at SHA `133a6f27714bbf2eb79fd285ef5b54da58ec6638`.
- Existing preview binding `POOL_DB` points to D1 `developer-cloud-pool-preview`, database ID `c8c0e4c4-5bb6-4b28-968e-510645747bdf`, EU jurisdiction.
- Production Pages configuration has no D1 binding. No production configuration was changed.
- Live preview homepage fetch succeeded. Live `GET /api/v1/health` returned `service_status=ok`, `database_status=connected`, `pool_status=not_running`, `active_runners=0`, `owner_authentication=false`, `provider_execution=false`, `dispatch_enabled=false`. Its source SHA remains the old preview commit `133a6f2...`.
- Direct D1 read-only inspection found exactly three tables: `pool_schema_migrations`, `pool_runtime_state`, `pool_audit_events`. One hosted migration row (version 1), one runtime row (preview/not_running/zero runners/dispatch disabled), and two audit events. No rows were modified.
- Existing Pages preview README records that the D1 free-tier entitlement was previously NOT VERIFIED because Billing:Read permission was unavailable. The current connected API can enumerate the existing account and D1, but does not expose a verified subscription entitlement through the read-only path used in this pass. Plan entitlement therefore remains NOT VERIFIED; no paid upgrade/fallback was attempted.

## Critical schema boundary discovered

The hosted preview database is the small PASS209 observer schema, not the 20-migration admission ledger.

- Hosted migration history contains only version 1 named `001_cloud_pool_preview_runtime_state`.
- The PR #288 isolated proof has a separate migration sequence 0001–0020. Its migration 0001 creates `pool_approval_ledger`; it does not create or adopt the existing preview runtime schema.
- The proof package README explicitly says the package is local-only, synthetic, not mounted in the product Worker, and has not performed hosted D1 migration/write.
- Both lineages use a migration history table named `pool_schema_migrations`; blindly applying the proof migration sequence to the preview database would create a version/name collision and risks corrupting migration accounting. **Do not apply the 20 proof migrations directly to the preview DB.**
- Existing preview Worker is read-only: only a parameterized health SELECT; mutating API methods return 405; no owner authentication, task admission, provider or dispatch routes.
- Runtime snapshot `source_sha=133a6f2...` is not the current canonical SHA. It describes the deployed preview build, not the latest source.

## Reuse First

Continue using the existing Cloudflare Pages project, existing preview deployment, existing EU D1 database and official D1/Workers tooling. No new framework, account, database, provider, or package was added. The correct next implementation is a forward-only, explicitly namespaced hosted-schema upgrade plan plus a non-destructive compatibility/backup/rollback proof; it must preserve the observer tables and migration ledger. A separate migration namespace or a deliberate bridge migration must be designed and tested before any hosted write.

## Governance / CI

- Active ruleset #26550182 applies to `refs/heads/Основной`; PR required, review-thread resolution required, zero required approving reviews, no bypass actors.
- PR #288 remains OPEN / DRAFT / UNMERGED, formal reviews 0. Exact-head CI remains PASS392 evidence: D1 Proof run 52367005838 SUCCESS (11/11 files, 164/164 tests); Pool Contract Validation run 52367005889 SUCCESS. These are PR-head/local synthetic tests, not hosted migration evidence.
- Canonical branch still does not contain `.github/workflows/next-event-controller.yml`; Issue #96 controller is staged, not active.
- No secrets read, no D1 writes/migrations, no deployment, no production mutation, no provider calls, no task dispatch.
- Gemini tasks: NOT RUN. Independent review remains deferred per owner comment #6974279341; do not describe CI as independent review.

## Metrics

- Existing Pages project: 1 verified.
- Existing preview deployments inspected: 2; latest is preview-pass209.
- Existing D1 databases in connected account: 1 observed; preview DB inspected read-only.
- D1 tables: 3; migration rows: 1; runtime rows: 1; audit events: 2.
- Live homepage: reachable.
- Live health: connected/read-only.
- D1 reads/writes: multiple read-only queries / 0 writes.
- CI: 2 exact-head checks previously SUCCESS; no new code CI launched.
- New dependencies/resources: 0.
- Actual engineering elapsed time: not instrumented; estimate: not assigned.

## Next bounded step

Design and test a forward-only hosted upgrade that does not collide with PASS209 migration version 1 and preserves existing observer tables, then implement an isolated local upgrade fixture seeded from the exact hosted schema. Only after backup/restore, idempotency, schema-diff, and rollback behavior are verified should any preview D1 write be considered. Do not deploy the admission proof, enable auth/dispatch, or use providers in that step.

Contour A: NOT ACCEPTED. Contour B: BLOCKED.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
