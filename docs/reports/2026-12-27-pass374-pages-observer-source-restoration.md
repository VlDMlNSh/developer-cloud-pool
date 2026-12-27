# PASS374 — restore Pages observer source to the current canonical line

Date: 2026-12-27  
Target canonical SHA: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`  
Working branch: `feat/pass374-restore-pages-observer-source-2026-12-27`  
Scope: restore the previously deployed read-only Pages observer source and add deterministic contract tests. No deployment or runtime mutation.

## Reconstructed evidence

- Canonical branch `Основной` still points to `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Existing Cloudflare Pages project `developer-cloud-pool` has production branch `Основной`, but its latest successful deployment is preview deployment `7c9a0ba3-4b50-4489-8084-0ad165c130ab`, branch `preview-pass209`, source commit `133a6f27714bbf2eb79fd285ef5b54da58ec6638`, created 2026-12-06. The project has no canonical production deployment.
- Preview deployment alias: https://preview-pass209.developer-cloud-pool.pages.dev
- Preview has D1 binding `POOL_DB` to EU database `developer-cloud-pool-preview`. Production has no D1 binding.
- Read-only D1 query of `sqlite_master` verified `pool_runtime_state`, `pool_schema_migrations`, `pool_audit_events`, indexes and append-only triggers. The list API's `num_tables: 0` metadata was inconsistent with direct SQL and is not accepted as schema evidence.
- D1 primary readback: stage `preview`, pool_status `not_running`, active_runners `0`, dispatch_enabled `0`, source_sha `133a6f27714bbf2eb79fd285ef5b54da58ec6638`. Two initialization/connection audit events exist. No rows were changed.
- Current canonical tree had only Pages README and preview binding descriptor; the deployed Worker/UI/migration source was absent. Compare from deployment commit to canonical is diverged (57 commits ahead / 33 behind), so the deployed runtime source was not assumed to be canonical.

## Reuse First

- REUSE: existing Cloudflare Pages Advanced Mode Worker, Pages preview project and EU D1 database. No new hosting or database product.
- REUSE: Node.js built-in `node:test` for deterministic Worker contract tests; no new dependencies.
- BUILD: source-restoration and regression tests only, because the exact deployed observer implementation already exists in repository history.
- No new third-party dependencies, paid services or provider routes.

## Change set

Restore from the exact deployed source commit `133a6f27714bbf2eb79fd285ef5b54da58ec6638`:
- `cloudflare/pages/_worker.js`
- `web/index.html`, `web/app.js`, `web/styles.css`
- `cloudflare/pages/migrations/0001_cloud_pool_preview_runtime_state.sql`

Add:
- root `package.json` with module mode and a Node built-in test command;
- `tests/pages-observer.test.mjs` covering D1 read, missing/unavailable D1, fail-closed dispatch, method rejection, unknown routes, static assets, CSP and HEAD;
- `.github/workflows/cloud-pool-pages-preview-smoke.yml` to run source tests and check the existing preview alias `preview-pass209`. The external check is explicitly a baseline check of the existing deployment, not proof that this PR has been deployed.

## Safety boundary

No D1 writes or migrations were executed. No Pages deployment, production config change, GitHub dispatch, model/provider request, secret read, executor task, or persistent host operation occurred. Task admission and dispatch remain disabled.

## Validation

- Initial test run 52149479072 failed 1/8 because the test mock over-escaped the literal SQL placeholder. The failure was isolated to the test assertion; no Worker code changed.
- Corrected test commit: `7e96b2c0d5a971fb45b678a470e90c47268bf221`; final test expansion commit: `2080d5f79ffc21a4ccf0a7232f9bc1f00e101588`.
- Pages Preview run 52149776224 / job 161257742954: SUCCESS; 9/9 tests passed including checked-in responsive assets; live public preview root, CSS, JS and health endpoint passed; POST health returned 405 with `Allow: GET, HEAD`. Earlier run 52149529028 / job 161256948030 also passed 8/8 before the additional static-asset test.
- Pool Contract run 52149528985 / job 161256948200: SUCCESS; all workflow YAML parsed and pool security contract passed; `POOL_DISPATCH_ENABLED=false`.
- SentinelX browser lifecycle job was SKIPPED; this PR does not qualify an executor.
- D1 evidence is read-only and returned `changed_db=false`, `rows_written=0`.

## Status

- Existing preview infrastructure and D1 schema: VERIFIED by API readback.
- Deployed UI/Worker source provenance: VERIFIED at historical deployment commit `133a6f27714bbf2eb79fd285ef5b54da58ec6638`.
- Source restoration candidate: VERIFIED on current canonical base by PR merge-result CI; not yet merged or deployed.
- Source tests and public-preview HTTP smoke: VERIFIED at final code head `2080d5f79ffc21a4ccf0a7232f9bc1f00e101588` by merge-result CI; visual browser/device testing remains NOT VERIFIED.
- Persistent executor: BLOCKED (SentinelX has zero connected hosts; one free slot available).
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.

Review/gates: PR #286 is mergeable and remains Draft. Formal reviews: 0; inline review comments: 0; issue comments: 0. Active ruleset #26550182 requires a PR and resolved review threads, with 0 approvals required; bypass is disabled. Internal source/security review found no material blocker in the restored read-only surface, but independent review and visual mobile/desktop QA remain NOT RUN.

Actual engineering time not measured. Defects introduced: 0 known; one test assertion defect was corrected before the passing run. Remaining critical path: deploy the restored source to a dedicated preview without production binding, perform rendered mobile/desktop QA, then implement owner authentication and durable admission before any execution path.
