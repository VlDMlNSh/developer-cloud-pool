# Pass 209 — hosted EU D1 connected to Cloud Pool preview

Date: 2026-12-06
Status: **D1 PREVIEW CONNECTED / PUBLIC READ VERIFIED / CI VERIFIED**. Owner authentication, task admission, executor capacity and Contour A acceptance remain NOT ACCEPTED.

## Target and scope

- Starting canonical HEAD before this pass: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Work branch: `feat/pass207-cloud-observer-preview`.
- Work bounded to one hosted D1 database, one preview-only Pages binding, append-only schema/audit, and a read-only D1 health read.
- Production environment, owner identity, task admission, model/provider execution, dispatch and secrets explicitly out of scope.

## Reuse First

- Inspected Pass 206 PR #234 D1 pairing migration and adapter. Reused the established approach: parameterized D1 statements, persisted state, explicit fail-closed values and SQL-level append-only triggers. Did not transplant Telegram-specific identity state into the runtime database.
- No new runtime dependency was added. Existing Hono/Node test setup was retained.
- Current Cloudflare documentation supports D1 bindings on both Pages Preview and Production, configured independently; this pass binds D1 only to Preview.
- Cloudflare D1 Free documented limits: 10 databases/account; 500 MB/database and 5 GB aggregate storage; 5 million rows read/day and 100,000 rows written/day. D1 Free remains available for prototyping. Exceeding daily row limits causes queries to fail until reset; no paid fallback was used.
- Sources: https://developers.cloudflare.com/pages/functions/bindings/ ; https://developers.cloudflare.com/d1/platform/pricing/ ; https://developers.cloudflare.com/d1/platform/limits/ ; https://developers.cloudflare.com/d1/reference/faq/ ; https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/

## Hosted D1 resource

Created one database through the connected Cloudflare API:
- Name: `developer-cloud-pool-preview`
- UUID: `c8c0e4c4-5bb6-4b28-968e-510645747bdf`
- Jurisdiction: `eu`
- Creation: `2026-12-06T20:14:51.387Z`
- Latest readback: 3 tables, 40,960 bytes.
- D1 API query metadata identified primary serving region `EEUR`, primary read confirmation.

One migration was applied:
`cloudflare/pages/migrations/0001_cloud_pool_preview_runtime_state.sql`

Tables:
1. `pool_schema_migrations` — immutable migration history.
2. `pool_runtime_state` — single row for current preview state; SQL checks enforce nonnegative runners and `dispatch_enabled = 0`.
3. `pool_audit_events` — append-only audit events; UPDATE and DELETE triggers reject mutation.

Initial snapshot:
- stage `preview`
- pool status `not_running`
- active runners `0`
- dispatch `0`
- one schema migration record
- two audit records: initialization and D1 connection
- four immutable-history/audit triggers verified in `sqlite_master`

The runtime state stores only a source SHA and operational status; no personal identity, Telegram account data, provider credential or secret is stored.

## Preview binding and deployment

Cloudflare Pages project: `developer-cloud-pool`, project ID `236595d3-f486-4aff-b485-f1c06dad2ea2`.

- Added binding `POOL_DB` to `deployment_configs.preview.d1_databases`.
- Readback confirms the preview binding targets the D1 UUID above.
- Production config has no D1 binding; readback showed `production.d1_databases = null`.
- Production was not deployed or modified.

Attempted to set `fail_open=false` for Preview only. Cloudflare rejected the patch with error `8000066`: `fail_open` must have the same value in Preview and Production. I did not change the Production setting; both remain `true`. Runtime API remains fail-closed for mutations and dispatch regardless of that project-level deployment setting.

Deployed the new advanced-mode Pages Worker:
- Preview alias: https://preview-pass209.developer-cloud-pool.pages.dev
- Immutable deployment: https://7c9a0ba3.developer-cloud-pool.pages.dev
- Deployment ID: `7c9a0ba3-4b50-4489-8084-0ad165c130ab`
- Short ID: `7c9a0ba3`
- Environment: `preview`
- Deployment stage: `deploy / success`
- Created: `2026-12-06T20:18:17.435482Z`
- Deploy completed: `2026-12-06T20:18:19.383684Z`
- Source commit associated with deployment: `133a6f27714bbf2eb79fd285ef5b54da58ec6638`
- Worker source blob: `73521809ab8bf5e236cd3b8b762d0e40d20e64d8`

The deployed Worker performs one parameterized read against `pool_runtime_state` for `GET /api/v1/health`. It never writes to D1. A D1 error is reduced to a generic `database_status`; database exception details are not returned. Mutating API methods return 405; unknown API routes return 404.

## Public runtime evidence

Read-only fetch of Preview verified:
- HTML dashboard retrieved.
- CSS retrieved.
- JS client retrieved and polls the health API.
- `/api/v1/health` returned:
  - `service_status: ok`
  - `stage: preview`
  - `configured_database: true`
  - `database_status: connected`
  - `pool_status: not_running`
  - `active_runners: 0`
  - `source_sha: 133a6f27714bbf2eb79fd285ef5b54da58ec6638`
  - `owner_authentication: false`
  - `provider_execution: false`
  - `dispatch_enabled: false`
  - task admission and executor dispatch capabilities false.

After initial deployment, updated only the preview state row's source SHA and appended the `cloud_pool.preview.d1_connected` event. D1 readback and the public health endpoint both return the final source SHA.

## Test evidence

TDD RED:
- Added three tests before the D1 implementation in commit `afd6ca8eec736faf5444d29119e6184926a4d689`.
- Observer Validation run #47696538505 failed exactly the three new D1 tests as expected (missing database status, no configured binding read and no generic failure handling); the existing mutation-denial and unknown-route tests passed 2/2.

GREEN:
- Observer Validation run #47696745087 / job #146231353231: COMPLETED / SUCCESS.
  - Node 24.22.3
  - `npm ci --ignore-scripts --no-audit --no-fund`: PASS
  - `npm run check`: PASS, including deployed Pages Worker source syntax
  - `npm test`: 5/5 PASS
  - `npm run validate:ui`: PASS
- Pages Preview Smoke run #47696915103 and latest current-head run #47697099817: SUCCESS. They fetched the live preview and asserted the connected D1 / fail-closed health contract.
- Pool Contract Validation #47696915186 and latest current-head run #47697099824: SUCCESS.
- Observer Validation latest current-head run #47697099862: SUCCESS.
- Latest tested PR head at that time: `bc4ae2e1764baa97b4a03c19f67d403d366c4732`.

## Governance deviation — direct default-branch documentation commits

Two documentation-only commits were accidentally created directly on `Основной` because two GitHub file-create calls omitted the explicit feature-branch parameter:
- `1f90ea95b60bf0dc7b56140f6bd1726b3a06294b` — adds `cloudflare/pages/project-preview-bindings.json`.
- `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd` — adds `cloudflare/pages/README.md`.

These commits contain only non-secret deployment metadata and documentation; they did not change runtime source, secrets, deployments or production. The same files were then copied into this feature branch using an explicit branch parameter so the PR contains the reviewable versions.

This is nevertheless a PR-only governance violation and is recorded as a process defect. Fresh GitHub readback:
- Canonical `Основной` moved from `34e8c055d20874966382a9de1b0c4ed341a667d2` to `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- `GET /branches/Основной` reports `protected=false` and `protection.enabled=false`.
- Ruleset #26550182 still reports enforcement `active`, pull-request rule and `current_user_can_bypass=never`.
- These facts are inconsistent: direct commits were accepted while the ruleset says PR required. Effective enforcement is therefore NOT VERIFIED. Do not merge any PR or dispatch agents until owner confirms/enables effective protection.
- PR #235 remains OPEN/DRAFT/UNMERGED. Its API snapshot still reports the old base SHA while canonical advanced; comparison to the current canonical is divergent (feature 36 commits ahead / 2 behind). No merge is performed. Base reconciliation is a required gate.

No further default-branch writes were performed after detecting this. All subsequent GitHub writes in this pass explicitly specify `feat/pass207-cloud-observer-preview`.

## Current service boundary

| Capability | State |
|---|---|
| Public Web UI | DEPLOYED |
| Live Pages API | DEPLOYED |
| Hosted EU D1 read | CONNECTED |
| Append-only audit history | INITIALIZED |
| Owner authentication/session | NOT CONFIGURED |
| Task admission/queue | DISABLED |
| Executor capacity | 0 |
| Gemini four-agent controller | NOT FOUND on canonical |
| Gemini dispatch | NOT RUN |
| Provider/model routing | NOT CONFIGURED |
| Production deployment | NOT RUN |
| Contour A | NOT ACCEPTED |
| Contour B | BLOCKED |

## Free-tier and billing boundary

- D1 is supported by the Workers Free plan. Published free limits are 5 million rows read/day, 100,000 rows written/day, 10 databases/account, 500 MB/database and 5 GB aggregate storage.
- The current service performs one indexed row read per health request and no request-time writes.
- Actual account subscription entitlement remains NOT VERIFIED; Cloudflare Billing:Read permission is unavailable. The project Pages usage model field reports `standard`, which is not sufficient to infer the account subscription plan.
- No paid upgrade, paid fallback, secret reads, provider calls, Gemini dispatch or production deployment occurred.

## Metrics

- Hosted D1 databases created: 1.
- Tables: 3.
- Database size: 40,960 bytes.
- Migration records: 1.
- Audit events: 2.
- Verified immutability triggers: 4.
- Public D1 connection: PASS.
- Tests: 5/5 PASS.
- Exact latest PR CI: 3/3 SUCCESS.
- Active runners: 0.
- Agent dispatch/provider calls: 0.
- Secrets read: 0.
- Actual elapsed time: NOT MEASURED.

## Next pass

Pass 210: implement an owner-only authentication boundary for the live Preview using a free supported identity provider, then wire an authenticated, non-dispatching task draft/admission receipt into this hosted D1 database. Reuse existing owner-session seams and D1 admission/fencing proofs; do not open public writes before authentication and replay protection are qualified. In parallel, qualify Cloud Pool's four-agent controller only after the canonical workflow, branch governance, secret-name metadata and durable admission gates are verified. No Gemini provider call before all gates.

## Required owner action

The repository branch protection discrepancy cannot be repaired through the available GitHub connector actions. In GitHub, inspect repository Settings → Rules → Rulesets / Branches and ensure the default branch `Основной` is actually protected against direct pushes, with PR required and no bypass. Expected evidence: a direct-write policy is enforced and `GET /branches/Основной` no longer reports protection disabled (or an equivalent ruleset enforcement readback confirms direct updates are rejected).

Canonical MediaHub map (Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md


## Final exact-head and governance readback — 2026-12-06

- Final PR #235 head: `3788c13a4dccf6bdfee179f52e98e38eeb01efda`.
- Exact-head Cloud Pool Observer Validation #47697324875 / job #146233196342: COMPLETED / SUCCESS; npm ci, syntax check, 5/5 tests and UI validator PASS.
- Exact-head Pool Contract Validation #47697324868 / job #146233168992: COMPLETED / SUCCESS.
- Exact-head Cloud Pool Pages Preview Smoke #47697324851 / job #146233178985: COMPLETED / SUCCESS; checked preview-pass209 public HTML, CSS, JS and D1-connected health contract with dispatch/task admission disabled.
- PR #235 remains OPEN / DRAFT / UNMERGED; reviews 0, inline comments 0. No merge performed.
- Current canonical SHA: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`. Current compare canonical...PR head: DIVERGED, feature branch 39 commits ahead / 2 behind, merge base remains `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Canonical branch API reports `protected=false` and `protection.enabled=false`; ruleset #26550182 reports enforcement active and bypass never. Because direct documentation commits were accepted despite that ruleset readback, effective governance remains NOT VERIFIED. No further default-branch writes, merges or dispatches.
- All GitHub file writes after detection used explicit feature branch `feat/pass207-cloud-observer-preview`.
