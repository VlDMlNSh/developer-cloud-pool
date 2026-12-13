# PASS 325 — D1 metadata discrepancy and billing-scope recheck

Date: 2026-12-12

## Scope
Read-only recheck of Cloudflare D1 schema inventory, Workers deployment inventory, Billing Read access, and current GitHub PR/CI/governance. Update the unified Context Window and this checkpoint only. No infrastructure or runtime changes.

## GitHub state
- Canonical Cloud Pool branch `Основной`: `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`.
- Working branch before pass: `b6695b818774b7a22848da2cff76e61263563fd0`.
- PR #257: OPEN/DRAFT/UNMERGED, head `ac090028793ea2bbf603d6f381ab07894dfc5699`, base canonical, 0 formal reviews.
- PR #258: OPEN/DRAFT/UNMERGED, head `b6695b818774b7a22848da2cff76e61263563fd0`, base integration branch / PR #257, 0 formal reviews.
- Exact-head workflow run 49004947034: Pool Console Validation COMPLETED/SUCCESS; check-run worker-tests COMPLETED/SUCCESS.
- Active ruleset 26550182 selects canonical branch; PR and review-thread resolution required; approving review count configured as 0. Independent security review remains a separate project gate.

## Cloudflare evidence
- D1 list endpoint returns existing `developer-cloud-pool-preview` and `num_tables: 0`.
- Fresh D1 Studio read-only catalog query returns three user tables: `pool_audit_events`, `pool_runtime_state`, `pool_schema_migrations`. Treat direct sqlite_master query as the observed inventory; the list metadata count is inconsistent and must not be interpreted as empty DB.
- Workers Scripts API returns empty list; no deployed Worker observed.
- Wrangler binding remains zero UUID. Do not deploy with placeholder.
- Subscriptions endpoint returns HTTP 403, explicitly requiring `billing:read` (or billing:write; do not grant write). Billable usage info endpoint advertised no scope in OpenAPI but live GET also returned HTTP 403 Authentication error; it is not an alternate route.
- Actual account plan, Workers Free entitlement and quota remain NOT VERIFIED.

## Reuse First
No new dependencies or platform. Continue Workers + D1 and dependency-free Node `node:test`. The metadata discrepancy requires an operational note, not a runtime workaround.

## Changes and validation
- Updated only `docs/context/GITHUB-CONTEXT-WINDOW.md` on PR #258 branch with Pass 325 evidence.
- No source code, tests, SQL, schema, binding, secret, or cloud resource changed.
- No new test run for this documentation-only commit. Existing exact-head CI for pre-pass target SHA passed (run 49004947034).

## Status / metrics
- D1 schema catalog read: VERIFIED (3 user tables).
- D1 list API table count: inconsistent (0 vs SQL catalog 3), documented.
- Worker deployment: NOT RUN; no deployed script observed.
- Account Free plan/quota: NOT VERIFIED.
- Gemini/Claude agent runs: NOT RUN.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: DEFERRED.
- Actual engineering time: not measured. Performance delta: not measured. No credible remaining-hour estimate.

## Owner action
Reconnect Cloudflare with Billing Read only. Do not grant Billing Write and do not share secrets or tokens in chat.

## Next mission
After Billing Read becomes available, verify the account subscription/usage and free-tier limits. Then plan a separately approved isolated preview database and Worker deployment with quota, auth and rollback gates. Do not touch the existing preview DB.

Canonical MediaHub map (Contour B deferred): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
