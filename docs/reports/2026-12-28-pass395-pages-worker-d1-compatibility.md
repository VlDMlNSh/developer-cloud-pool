# PASS395 — Pages Worker / D1 schema compatibility

Date: 2026-12-28  
Status: VERIFIED — local compatibility contract and exact-head CI; live rollout NOT VERIFIED  
Target source SHA at pass start: `5bccec12ec7f818ba2e44c66a1eafcdd95a519e1`  
Canonical base: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`  
Implementation PR: #288

## Scope and safety boundary

Restore the exact Pages source attached to the existing preview deployment into the PR source branch, then exercise the existing read-only observer Worker against the PASS209 observer schema both before and after the namespaced 20-migration admission-ledger upgrade.

No hosted D1 writes, D1 migration, restore, Cloudflare deployment, production mutation, secret reads, provider calls, or executor dispatch are part of PASS395.

## Reuse First

- Reuse the exact Pages advanced-mode Worker source and UI assets from the existing deployed source commit `133a6f27714bbf2eb79fd285ef5b54da58ec6638`; do not rewrite the observer or introduce another runtime.
- Reuse the pinned Cloudflare Workers Vitest/Miniflare D1 test harness already in `proofs/d1-ledger`.
- Reuse the existing PASS209 fixture and custom D1 migration bookkeeping table `pool_admission_schema_migrations`.
- No new dependencies.

## Deployment and source evidence

Read-only Cloudflare API inspection:

- Pages project: `developer-cloud-pool`; Pages project ID `236595d3-f486-4aff-b485-f1c06dad2ea2`.
- Existing preview deployment: `7c9a0ba3-4b50-4489-8084-0ad165c130ab`; URL alias `https://preview-pass209.developer-cloud-pool.pages.dev`; deploy stage success on 2026-12-06.
- Deployment trigger: ad-hoc API upload, branch `preview-pass209`, source commit `133a6f27714bbf2eb79fd285ef5b54da58ec6638`.
- Preview D1 binding: `POOL_DB` -> existing EU D1 `c8c0e4c4-5bb6-4b28-968e-510645747bdf`.
- Production D1 binding: absent in the Pages project configuration; production was not changed.
- Preview Worker script: `pages-worker--26019794-preview`; current deployment version `a324eb9e-34e1-41b6-aeba-43f34b3da003` at 100%; compatibility date `2026-12-06`.
- Worker settings readback confirmed Pages metadata and the D1 binding. Secret values were not requested or read.
- Worker architecture discovery had partial binding enumeration due a read failure; the direct script-settings GET independently confirmed the D1 binding. Worker logs/traces are disabled.
- The Pages project still declares `web` as its destination directory. The current canonical tree and PR #288 source tree did not contain `web/` or `cloudflare/pages/_worker.js`, although the deployed artifact referred to historical source commit 133a6. This was a source reproducibility gap.

## Changes

Restored exact files from commit `133a6f27714bbf2eb79fd285ef5b54da58ec6638` into the PR #288 source branch:

- `cloudflare/pages/_worker.js` — source blob `73521809ab8bf5e236cd3b8b762d0e40d20e64d8`.
- `cloudflare/pages/migrations/0001_cloud_pool_preview_runtime_state.sql` — source blob `a5c0431bdc6281eb1322c635a855e8f6cfa982ce`.
- `web/index.html` — source blob `9d6bcbc32d271db1ac31877eac9bca37db214c67`.
- `web/app.js` — source blob `0134bd9f5593499830dfc4f8f2f6a144111dee3d`.
- `web/styles.css` — source blob `1d30a87e4cd6e59a8a526a623f56ee18f7ba5abc`.

Added a compatibility test to `proofs/d1-ledger/test/hosted-pass209-bridge.test.ts` that imports the restored Worker and invokes it against the local PASS209 fixture:

1. Before admission migrations: health returns 200, D1 connected, preview state intact, zero runners, owner auth/provider execution/dispatch false.
2. Apply all 20 admission migrations with separate bookkeeping table `pool_admission_schema_migrations`.
3. After upgrade: same observer state and health contract; source SHA and state timestamp unchanged; audit row count unchanged.
4. HEAD health returns 200 with no response body.
5. POST health returns 405 with `Allow: GET, HEAD`; unknown API route returns 404.
6. UI response includes read-only banner and frame-ancestors CSP.
7. Existing tests continue to validate migration history, schema, data, triggers and idempotence.

Updated the D1 proof package check to syntax-check the restored Pages Worker and UI JavaScript.

## Verification

Code/test SHA: `66d7cca5177f04947e500db78567fcd0d6fdc59d`.

- D1 Proof [52374064987](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52374064987): SUCCESS; 12/12 test files; 167/167 tests; new Pages compatibility fixture 3/3 tests; pinned Node 24.9.0; `npm ci`; `npm run check`; zizmor audit passed.
- Pool Contract Validation [52374065035](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52374065035): SUCCESS; dispatch-disabled assertion, workflow YAML parsing and pool security contract validation passed. Optional SentinelX-only browser job skipped.
- No new dependencies.
- Hosted D1 writes: 0.
- Cloudflare Pages deployments: 0.
- Production changes: 0.
- Provider calls / dispatches: 0.
- Secret values read: 0.
- External live HTTP health probe: NOT VERIFIED in this pass (the web retrieval endpoint could not access the Pages hostname). Deployment metadata and source bindings were verified through Cloudflare API.

## Qualification boundaries

- Restored source provenance: VERIFIED against the exact historical commit and file blob SHAs.
- Local old/new schema Worker compatibility: VERIFIED by exact-code-SHA CI.
- Existing preview deployment metadata and D1 binding: VERIFIED read-only.
- Actual deployed preview Worker health after a hosted schema upgrade: NOT VERIFIED; no hosted upgrade was performed.
- Mobile/desktop browser rendering in a real browser: NOT RUN.
- Worker logs/traces: unavailable/disabled.
- D1 restore rehearsal: NOT RUN; restore is destructive.
- Production D1 binding: absent; production unchanged.
- Provider routing, real executor, quota enforcement and dispatch: NOT RUN / NOT QUALIFIED.

## Risks and blockers

1. The existing preview is still the 2026-12-06 deployment; this pass did not redeploy.
2. The Pages source was absent from the current canonical source tree; restored files are currently on PR #288 only and are not merged.
3. Worker logs/traces are disabled and architecture resource enumeration is partial; direct script-settings readback confirms the D1 binding but not request-level traffic.
4. Hosted schema upgrade remains blocked until a fresh Time Travel bookmark, recovery/restore qualification, Worker compatibility rollout plan, security/governance gates and explicit authorization are satisfied.
5. Contour A remains NOT ACCEPTED; Contour B remains BLOCKED.

## Next step

PASS396 should qualify the Pages preview rollout plan without applying hosted migrations: prove source reproducibility from the PR branch, establish a non-destructive recovery rehearsal strategy, and define the exact deployment gate. Keep production and hosted D1 unchanged; keep PR #288 draft/unmerged.
