# PASS 323 — D1 migration-domain reconciliation

Date: 2026-12-12

## Scope
Read-only reconciliation of hosted preview D1 against the isolated local D1 proof; documentation corrections only. No hosted writes, migrations, database creation, Worker deployment, secrets, provider calls, dispatch or production changes.

## Refs
- Canonical default branch `Основной`: `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`.
- PR #257: OPEN / DRAFT / UNMERGED, head `ac090028793ea2bbf603d6f381ab07894dfc5699`.
- PR #258 at pass start: `b5e36fe6c04fccae05c6339f75ca4ea7ef5f2b30`; working branch `feat/pool-console-minimal-worker-2026-12-12`, stacked on PR #257.
- Documentation commits during pass: proof README `30189a0ceb6fc98d040ff7b2b2a23144ae74cdaf`; console README `caec621989e358dd4f378a34202f932a00eabf75`; Context Window updated afterward (resulting commit SHA is captured in GitHub commit history).

## Findings
- `proofs/d1-ledger/README.md` explicitly calls the proof local-only and states it is not mounted in product Worker, hosted D1 or production workflows.
- Proof Wrangler config contains zero UUID placeholders for both D1 bindings. Its local Vitest manifest validates 20 ordered migrations.
- Hosted `developer-cloud-pool-preview` migration ledger: one row, version 1 named `001_cloud_pool_preview_runtime_state`. Schema catalog: `pool_audit_events`, `pool_runtime_state`, `pool_schema_migrations`, plus managed `_cf_KV`.
- The version namespaces are independent. Proof migration 0001 creates `pool_approval_ledger`; it does not upgrade the hosted runtime-state schema.
- Console Worker `/api/status` counts schema catalog tables only; this does not establish schema compatibility. Console Wrangler D1 ID is zero UUID placeholder. Deployment blocked.

## Changes
- Fixed proof README's ordinary suite description to say migrations 0001–0020.
- Added explicit hosted preview vs local proof database boundary, prohibitions, and deployment gates to console README.
- Appended Pass 323 findings to GITHUB-CONTEXT-WINDOW.

## Reuse First
Continue using Cloudflare Workers/D1 and dependency-free Node.js `node:test` harness for the bounded Worker shell. No dependency added.

## Validation / governance
- Prior Worker exact-head CI run `49004266476`: COMPLETED / SUCCESS at pre-doc SHA `b5e36fe6c04fccae05c6339f75ca4ea7ef5f2b30`.
- New documentation SHA CI: pending exact-head readback.
- PR #257/#258 formal reviews: 0 at last read; both draft and unmerged; PR #258 stacked on #257.
- Cloudflare Workers Free entitlement and billing quota: NOT VERIFIED (Billing Read unavailable). No database creation/deployment authorized.
- No Gemini controller dispatch; no agent run IDs.

## Status
- D1 migration-domain reconciliation: VERIFIED.
- Hosted schema compatibility with local proof: NOT APPLICABLE as a direct migration; no direct migration permitted.
- Dedicated preview D1 provisioning: BLOCKED pending free entitlement/quota and owner authorization.
- Worker deployment: NOT RUN.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: DEFERRED.

## Metrics
- Actual engineering time: not measured.
- Test pass rate / performance delta: not measured for documentation-only changes.
- Defects: stale README migration range corrected.
- Risk: no isolated hosted D1 yet; no authenticated console.

## Next mission
Verify exact-head CI for the new documentation commit, then establish a verified free-tier/quota route and prepare a dedicated non-production D1 bootstrap/rollback plan without modifying the existing preview database.

Canonical MediaHub map (Contour B deferred): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
