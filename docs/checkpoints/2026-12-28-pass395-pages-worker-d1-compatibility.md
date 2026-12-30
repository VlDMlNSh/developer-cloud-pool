# PASS395 checkpoint — Pages Worker / D1 schema compatibility

Date: 2026-12-28  
Phase: Cloud Development Pool / Contour A  
Status: VERIFIED — local compatibility contract and exact-code-SHA CI; live rollout NOT VERIFIED

## Frozen refs

- Canonical `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`
- PASS395 start / PR #288 source SHA: `5bccec12ec7f818ba2e44c66a1eafcdd95a519e1`
- PASS395 tested code SHA: `66d7cca5177f04947e500db78567fcd0d6fdc59d`
- PR #288 source branch: `integration/pass386-d1-proof-rebase-canonical-2026-12-27`

## Cloudflare state — read-only

- Pages project `developer-cloud-pool`, project ID `236595d3-f486-4aff-b485-f1c06dad2ea2`.
- Current preview deployment ID `7c9a0ba3-4b50-4489-8084-0ad165c130ab`, source commit `133a6f27714bbf2eb79fd285ef5b54da58ec6638`, alias `https://preview-pass209.developer-cloud-pool.pages.dev`, deploy stage SUCCESS on 2026-12-06.
- Preview Worker `pages-worker--26019794-preview`, version `a324eb9e-34e1-41b6-aeba-43f34b3da003` at 100%; compatibility date 2026-12-06.
- Preview binding `POOL_DB` -> existing EU D1 `c8c0e4c4-5bb6-4b28-968e-510645747bdf`.
- Production D1 binding absent; production unchanged.
- Worker settings readback confirmed Pages metadata and D1 binding. Secret values not requested/read. Worker logs/traces disabled.
- Existing Pages project build destination is `web`. The current canonical/PR tree did not contain the deployed Worker/UI source, despite the Pages deployment being tied to historical source commit 133a6.

## Changes

Restored exact historical source files from commit `133a6f27714bbf2eb79fd285ef5b54da58ec6638`:
- `cloudflare/pages/_worker.js`
- `cloudflare/pages/migrations/0001_cloud_pool_preview_runtime_state.sql`
- `web/index.html`
- `web/app.js`
- `web/styles.css`

Added a local Workers-runtime test invoking the restored observer Worker before and after the namespaced 20-migration upgrade. It verifies health contract, D1 connectivity, preview state, dispatch/provider/owner-auth false flags, unchanged audit count, HEAD semantics, POST 405, unknown API 404 and UI CSP/read-only banner. The package check syntax-checks the restored Worker and UI JavaScript. No dependencies added.

## Exact-head CI

- D1 Proof [52374064987](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52374064987): SUCCESS on code SHA `66d7cca5177f04947e500db78567fcd0d6fdc59d`; 12/12 files; 167/167 tests; new Pages compatibility fixture 3/3 tests; Node 24.9.0; `npm ci`; `npm run check`; zizmor passed.
- Pool Contract [52374065035](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52374065035): SUCCESS; dispatch-disabled assertion, YAML parsing and pool security contract validation passed; optional SentinelX-only browser job skipped.

## Qualification boundaries

- Restored source provenance: VERIFIED against historical commit/blob SHAs.
- Local old/new schema Worker compatibility: VERIFIED.
- Preview deployment metadata and D1 binding: VERIFIED read-only.
- Actual deployed preview Worker health after hosted schema upgrade: NOT VERIFIED (no hosted upgrade).
- Mobile/desktop real-browser rendering: NOT RUN.
- External live HTTP health probe: NOT VERIFIED (hostname inaccessible to the available web retrieval path).
- Restore rehearsal: NOT RUN; restore is destructive.
- Worker logs/traces: disabled.
- Hosted D1 writes / Pages deploys / production mutations / provider calls / dispatch / secret reads: 0.

## Blockers

- Preview deployment remains the old 2026-12-06 artifact; this pass did not redeploy.
- Restored Pages source is on PR #288 only and is not merged.
- Hosted migration remains BLOCKED pending fresh Time Travel bookmark, recovery qualification, exact rollout gates and explicit authorization.
- PR #288 remains OPEN / DRAFT / UNMERGED; formal reviews 0.
- Contour A NOT ACCEPTED; Contour B BLOCKED.

## Next step

PASS396: qualify the preview rollout plan without applying hosted migrations; prove source reproducibility from the PR branch, define a non-destructive recovery rehearsal strategy, and verify exact deployment gates. Keep production and hosted D1 unchanged; keep PR #288 draft/unmerged.

Report: https://github.com/VlDMlNSh/developer-cloud-pool/blob/integration/pass386-d1-proof-rebase-canonical-2026-12-27/docs/reports/2026-12-28-pass395-pages-worker-d1-compatibility.md
Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
