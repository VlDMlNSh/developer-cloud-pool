# PASS396 checkpoint — Pages preview rollout and recovery qualification

Date: 2026-12-30  
Working docs branch: `docs/pass372-current-runtime-and-persistent-host-audit-2026-12-27`  
Pre-pass docs HEAD: `85afec7c11174045a90165940c879754253a23a0`  
PASS396 report commit: `1f88530de214c842b510754d187af7ecd2ee2760`

## Verified

- Canonical `Основной` HEAD remains `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- PR #288 remains OPEN / DRAFT / UNMERGED at `e6efca9e1c29c6bdb2b27f42e51d21816647d712`; exact-head D1 Proof 52374251112 and Pool Contract 52374251062 are SUCCESS; 0 formal reviews.
- PR #283 remains OPEN / DRAFT / UNMERGED at pre-pass HEAD `85afec7c11174045a90165940c879754253a23a0`; 0 formal reviews.
- Ruleset #26550182 is active for only `refs/heads/Основной`; PR required, no mandatory approving reviews, thread resolution required, no bypass.
- Historical Pages source commit `133a6f27714bbf2eb79fd285ef5b54da58ec6638` and PR #288 HEAD share identical Git blob IDs for all five deployed files (Worker, migration, HTML, JS, CSS).
- The old Git branch ref `preview-pass209` is absent (404), while historical commit/tree remain readable.
- Pages current project readback: latest and only two listed deployments are preview; latest is `7c9a0ba3-4b50-4489-8084-0ad165c130ab`, source `133a6f...`, trigger `ad_hoc`; previous preview deployment `32fba60c-8e2f-4e7d-aea7-b551e85556d7`. Production deployment list is empty.
- Preview has `POOL_DB` binding to EU D1 `c8c0e4c4-5bb6-4b28-968e-510645747bdf`; production D1 binding is absent. Project destination is `web`, production branch `Основной`.
- Cloudflare Pages rollback only targets successful retained production deployments; preview deployments are not valid rollback targets. Current project has no production deployment.
- D1 Time Travel is destructive in-place restore; free-plan restore window is 7 days, paid is 30 days. Billing entitlement is NOT VERIFIED, no restore executed.

## Decisions / non-actions

- Reuse Cloudflare Pages deployment inventory and native production rollback; reuse PASS395 local Workers-runtime fixture.
- Do not use production rollback for preview.
- Do not deploy, migrate, restore D1, change project settings, read secrets, call providers, or dispatch executors.
- PASS395 local compatibility tests remain the only execution proof for the migration bridge; they are not a hosted recovery test.
- Preview redeployment is NOT VERIFIED because the current deployment is ad-hoc, historical branch ref is absent, and a deterministic upload manifest has not been produced.

## Gate status

- Historical source object equivalence: VERIFIED.
- Current Cloudflare deployment/binding inventory: VERIFIED read-only.
- PR #288 exact-head CI: SUCCESS (PASS395 runs; code head unchanged).
- Preview upload package/manifest reproducibility: NOT VERIFIED.
- Preview recovery rehearsal: NOT RUN.
- Hosted D1 migration/restore: NOT RUN.
- Live deployed health and browser/mobile/desktop QA: NOT VERIFIED / NOT RUN.
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.

## Next step

PASS397: build a deterministic Pages Direct Upload manifest/package locally from pinned PR #288 SHA `e6efca9e1c29c6bdb2b27f42e51d21816647d712`; verify hashes and a no-side-effect dry run. No upload/deployment.
