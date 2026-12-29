# PASS396 — Pages preview rollout and recovery qualification

Date: 2026-12-30  
Status: **VERIFIED** for read-only source/deployment inventory and recovery semantics; **NOT VERIFIED** for live preview redeployment, browser QA, or D1 restore.  
Scope: one bounded, documentation-led qualification pass. No code change, hosted migration, deployment, production mutation, secret read, provider call, or executor dispatch.

## 1. Immutable targets and repository state

- Canonical branch: `Основной` at `a831f4a76c66ef12474f8ab4a7ea899d751de4fd` (read directly from `refs/heads/Основной`).
- Runtime/source PR #288: OPEN / DRAFT / UNMERGED; head `e6efca9e1c29c6bdb2b27f42e51d21816647d712`; base canonical `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`; formal reviews: 0.
- Documentation PR #283: OPEN / DRAFT / UNMERGED; pre-pass head `85afec7c11174045a90165940c879754253a23a0`; base canonical; formal reviews: 0.
- Ruleset #26550182 is active for exactly `refs/heads/Основной`: pull request required, deletion and non-fast-forward prohibited, review-thread resolution required, zero mandatory approving reviews, no bypass actors. This is branch governance evidence, not independent qualification or permission to merge.
- PR #288 exact-head Actions: D1 Proof run [52374251112](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52374251112) SUCCESS (167/167 tests, 12/12 files); Pool Contract run [52374251062](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52374251062) SUCCESS. These are PASS395 test results on the unchanged code head, not new PASS396 test execution.
- PR #283 had no workflow runs returned for its pre-pass head. Documentation changes still require a fresh exact-head readback.

## 2. Source reproducibility — VERIFIED

The existing Pages deployment metadata points to historical commit `133a6f27714bbf2eb79fd285ef5b54da58ec6638`, whose Git tree is `9b520f9139d76c8432d80da6d9c9f6aa66f12447`.

The exact Git blob IDs for all five deployed source files match byte-for-byte between that historical tree and PR #288 HEAD `e6efca9e1c29c6bdb2b27f42e51d21816647d712`:

| Path | Blob SHA |
|---|---|
| `cloudflare/pages/_worker.js` | `73521809ab8bf5e236cd3b8b762d0e40d20e64d8` |
| `cloudflare/pages/migrations/0001_cloud_pool_preview_runtime_state.sql` | `a5c0431bdc6281eb1322c635a855e8f6cfa982ce` |
| `web/index.html` | `9d6bcbc32d271db1ac31877eac9bca37db214c67` |
| `web/app.js` | `0134bd9f5593499830dfc4f8f2f6a144111dee3d` |
| `web/styles.css` | `1d30a87e4cd6e59a8a526a623f56ee18f7ba5abc` |

This establishes that PR #288 restores the exact source objects associated with the deployed PASS209 commit. It does **not** establish a deterministic Pages upload package or a repeatable deployment.

The old Git ref `refs/heads/preview-pass209` currently returns 404, although the historical commit remains readable. Cloudflare's deployment trigger is recorded as `ad_hoc`, not a Git-triggered build. Therefore, a branch-based redeploy path is not yet demonstrated.

## 3. Live Cloudflare inventory — READ ONLY

Pages project `developer-cloud-pool`:

- Project ID: `236595d3-f486-4aff-b485-f1c06dad2ea2`.
- Production branch: `Основной`.
- Build configuration: root `/`, destination `web`, empty build command.
- Preview deployment latest: `7c9a0ba3-4b50-4489-8084-0ad165c130ab`, successful; created 2026-12-06T20:18:17Z; source metadata branch `preview-pass209`, commit `133a6f27714bbf2eb79fd285ef5b54da58ec6638`, trigger `ad_hoc`; alias `https://preview-pass209.developer-cloud-pool.pages.dev`.
- Previous preview deployment: `32fba60c-8e2f-4e7d-aea7-b551e85556d7`, successful; metadata commit `56228e7108ae6e0d37dda9742091495c4bfe5a63`, branch `preview-pass208`.
- Preview deployment listing returned exactly two deployments. Production deployment listing returned zero.
- Preview D1 binding: `POOL_DB` -> `c8c0e4c4-5bb6-4b28-968e-510645747bdf`.
- Production D1 binding: absent.
- D1 database metadata: `developer-cloud-pool-preview`, EU jurisdiction, storage version `production`, three tables, 40,960-byte reported file size.
- No setting or resource was changed in this pass. Production and preview bindings were read only.

## 4. Rollback and retention semantics — VERIFIED

Cloudflare's current Pages rollback contract is production-only:

- A Pages rollback target must be a successful, retained **production** deployment.
- Preview deployments are explicitly not valid Pages rollback targets.
- Cloudflare's Pages API rollback operation is described as rolling production to a prior successful deployment. The retry operation is not a rollback.
- The project currently has zero production deployments, so there is no production deployment that can be used as a known-good rollback target.
- Cloudflare's 2026-11-19 retention update says deployments older than 30 days are deleted except the 100 most recent and current production deployment. The current project listing contains only two preview deployments; both appear within the 100-most-recent exception now. A preview alias must not be treated as permanent storage or as a durable source backup.

Official references:
- [Pages Rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/)
- [Pages Preview Deployments](https://developers.cloudflare.com/pages/configuration/preview-deployments/)
- [Workers and Pages 30-day retention change (2026-11-19)](https://developers.cloudflare.com/changelog/post/2026-11-19-workers-pages-version-retention/)

**Decision:** do not call the Pages production rollback endpoint for this preview. It is the wrong environment and no production deployment exists. Preview recovery needs a new, controlled preview deployment from a pinned, reproducible artifact. The current `ad_hoc` trigger, missing old branch ref, and lack of an immutable upload-manifest rehearsal mean that path is **NOT VERIFIED**.

## 5. D1 data recovery is a separate operation

A Pages code rollback does not constitute a D1 data restore. The preview Worker reads the D1 observer row; it does not own the database lifecycle.

Cloudflare D1 Time Travel restores the database in place and is explicitly destructive. Current documentation lists a 7-day restore window on Workers Free and 30 days on Workers Paid. The project's billing entitlement is not verified, so no restore-window assumption is allowed. A Time Travel restore was not attempted.

Official reference: [D1 Time Travel and backups](https://developers.cloudflare.com/d1/reference/time-travel/).

**Decision:** keep hosted D1 untouched. PASS395's local Workers-runtime fixture remains the non-destructive rehearsal surface: run the restored observer against a frozen PASS209 fixture before and after the namespaced admission migrations and assert unchanged runtime state and audit count. This rehearses schema compatibility only; it is not a production backup/restore test.

## 6. Reuse First

- **REUSE:** Cloudflare Pages native deployment inventory and native production rollback semantics; no reason to introduce another deployment controller.
- **REUSE:** existing PASS395 Workers-runtime compatibility fixture and the current D1 local migration harness.
- **REUSE:** native D1 Time Travel only as a documented future recovery primitive after an isolated destructive rehearsal and plan eligibility proof; do not invoke now.
- **BUILD:** a small deterministic preview-upload rehearsal is still needed because the current Pages project metadata shows an ad-hoc deployment and no verified Git branch build/ref for the historical preview.
- No third-party dependency or package was added. No new platform or paid fallback was selected.

## 7. Required gates before any preview rollout

1. Pin an immutable source SHA and prove the exact five source files plus the full Pages upload manifest are reproducible from that SHA. Record artifact hashes; reject dirty or ambiguous builds.
2. Keep the target explicitly `preview`. Read back project ID, production branch, destination directory, compatibility date, and `POOL_DB` binding immediately before and after deployment. Confirm that production D1 remains absent.
3. Run exact-head D1 Proof and Pool Contract workflows; review their commit SHAs and job conclusions, not merely workflow names or stale status contexts.
4. Before touching hosted D1, capture schema/data evidence and qualify an independent recovery route. Do not run migration or Time Travel restore as part of deployment.
5. After a separately authorized preview deployment, verify health endpoint, expected read-only state, POST=405, unknown API=404, D1 runtime/audit invariance, and mobile/desktop browser rendering. Keep owner auth, provider execution, and dispatch false.
6. Because Pages cannot roll back a preview deployment, prepare and verify a second pinned preview artifact that can be deployed as a new preview deployment. Do not use the production rollback API as a substitute.
7. For D1 recovery, maintain a separate, explicitly authorized plan. Database restoration is destructive and must never be conflated with code rollback.

Current gate result:
- Historical source blobs reproducible in PR #288: **VERIFIED**.
- Exact PR #288 CI from PASS395: **SUCCESS**, still applicable to unchanged code HEAD.
- Current Pages config/deployment inventory: **VERIFIED read-only**.
- New preview artifact/manifest reproducibility: **NOT VERIFIED**.
- Preview redeploy and preview recovery rehearsal: **NOT RUN**.
- Live health after a new deployment; phone/desktop visual QA: **NOT VERIFIED / NOT RUN**.
- Hosted migration, D1 restore/restore rehearsal, production deploy/rollback: **NOT RUN**.
- Authentication, executor dispatch, provider calls: **NOT RUN**, remain disabled.

## 8. PASS396 outcome

PASS396 is a read-only infrastructure and source-provenance qualification plus documentation. It reduces ambiguity around rollback: Pages production rollback cannot recover the current preview; D1 restoration is independent and destructive. No hosted state was changed.

Contour A: **NOT ACCEPTED**.  
Contour B: **BLOCKED** until Contour A is formally ACCEPTED.

Next bounded step: PASS397 — generate and locally verify a deterministic Pages Direct Upload package/manifest from the pinned PR #288 source SHA, without uploading or deploying it. Include a reproducible manifest hash and a dry-run assertion that no production target or D1 mutation is requested.

Time accounting: actual duration not measured; estimated duration not recorded. No hours are claimed.
