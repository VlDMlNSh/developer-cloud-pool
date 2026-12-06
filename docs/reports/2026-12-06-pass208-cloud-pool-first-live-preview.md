# Pass 208 — first live Cloud Pool preview deployed

Date: 2026-12-06
Status: PREVIEW DEPLOYED / PUBLIC SMOKE VERIFIED. Production and Contour A acceptance remain NOT ACCEPTED.

## Result

A real Cloudflare Pages project and public preview deployment now exist. This is the first live, externally reachable Cloud Pool component in the current canonical development line.

- Public preview: https://preview-pass208.developer-cloud-pool.pages.dev
- Immutable deployment URL: https://32fba60c.developer-cloud-pool.pages.dev
- Pages project: developer-cloud-pool
- Project ID: 236595d3-f486-4aff-b485-f1c06dad2ea2
- Project subdomain: developer-cloud-pool.pages.dev
- Production branch: Основной
- Deployment ID: 32fba60c-8e2f-4e7d-aea7-b551e85556d7
- Short ID: 32fba60c
- Environment: preview
- Latest deployment stage: deploy / success
- Created: 2026-12-06T20:07:42.31094Z
- Deploy stage ended: 2026-12-06T20:07:43.880871Z

Production branch remains untouched. No custom domain or production deployment was created.

## Deployment path

1. The earlier attempt to create a Git-integrated Pages project failed with Cloudflare error 8000011 (internal Pages Git installation issue).
2. Created the Pages project using the connected Cloudflare API with no Git source integration, as a Direct Upload project. This succeeded.
3. The repository did not contain CLOUDFLARE_API_TOKEN in Actions secrets. A temporary deploy workflow verified presence without reading the value and stopped before running Wrangler. That secret-dependent workflow was removed; it did not deploy or mutate anything.
4. Used the Cloudflare Pages deployment endpoint with the existing Pages:Write connection and a no-secret direct deployment payload. Uploaded a Pages advanced-mode _worker.js module embedding the already reviewed HTML/CSS/JS read-only observer. No credential value was extracted, displayed, or committed.

The deployed module serves:
- / and /index.html — current Russian observer UI.
- /styles.css — responsive dashboard stylesheet.
- /app.js — UI health polling client.
- /api/v1/health — JSON health contract.
- Unknown API paths return 404; non-GET/HEAD API methods return 405.
- Security headers are set in the module source.

The deployment was associated with source commit 56228e7108ae6e0d37dda9742091495c4bfe5a63. These UI source files were unchanged on the later PR head used for smoke validation.

## Public verification evidence

### Cloudflare API readback
Read the Pages project and deployment after upload. The project exists and deployment reports:
- environment: preview
- latest_stage.name: deploy
- latest_stage.status: success
- alias: https://preview-pass208.developer-cloud-pool.pages.dev

### Public URL retrieval
A read-only fetch retrieved all four public resources with no errors:
- /: title Developer Cloud Pool · Observer, dashboard heading and roadmap.
- /api/v1/health: JSON service status ok, stage preview, pool not_running, 0 active runners, no D1, no owner auth, provider execution false and dispatch disabled.
- /styles.css: stylesheet returned.
- /app.js: polling client returned.

### GitHub Actions exact PR head
PR #235 head at this validation: 668daac951c165b71d3bed3f86ba3d16c3131f26.

- Cloud Pool Pages Preview Smoke run #47695762016 / job #146228246861: COMPLETED / SUCCESS. It fetched the public UI, CSS, JS and health JSON; checked dashboard text, mobile stylesheet marker and fail-closed health flags.
- Cloud Pool Observer Validation run #47695762035 / job #146228247004: COMPLETED / SUCCESS. npm ci, syntax checks, 3/3 tests and UI validator passed.
- Pool Contract Validation run #47695762011 / job #146228247185: COMPLETED / SUCCESS. Workflow syntax and security invariants passed.

## Free-tier and billing boundary

Cloudflare Pages Functions pricing documentation (last updated 2026-12-03) states:
- Static asset requests are free and unlimited when they do not invoke Functions.
- Pages Function requests count toward Workers request quotas.
- Workers Free allows 100,000 combined Worker/Pages Function requests per day; Free requests reset daily.

Official references:
- https://developers.cloudflare.com/pages/functions/pricing/
- https://developers.cloudflare.com/workers/platform/limits/
- https://developers.cloudflare.com/pages/platform/limits/

Important deployment detail: this initial advanced-mode _worker.js currently serves the HTML, CSS, JS and health API itself. Therefore all four request paths invoke the Pages Function and count against the Workers request quota, rather than taking the static-asset-free path. This is acceptable as a small preview only; splitting the static assets from the API is a next optimisation.

The account subscription endpoint remains NOT VERIFIED because this Cloudflare connection lacks Billing:Read (billing:read). No Billing:Write scope was requested, no paid upgrade was made, and no paid fallback was used. The existence of a Workers usage-model field standard is not proof of a paid subscription. The account's specific Free/paid entitlement must still be confirmed before scaling request volume or adding more Functions.

## Current live service boundary

This is a real public preview UI and health function, not yet an operational agent pool.

| Capability | Live state |
|---|---|
| Public Web UI on phone/desktop | DEPLOYED / publicly retrievable |
| API health endpoint | DEPLOYED / publicly retrievable |
| Hosted durable database | NOT CONFIGURED |
| Owner authentication/session | NOT CONFIGURED |
| Task admission/queue | DISABLED |
| Executor capacity | 0 |
| Gemini four-agent controller | NOT FOUND on canonical |
| Gemini dispatch | NOT RUN |
| Provider/model routing | NOT CONFIGURED |
| Production deployment | NOT RUN |
| Contour A acceptance | NOT ACCEPTED |
| Contour B | BLOCKED |

## GitHub state

- Canonical branch Основной remains at 34e8c055d20874966382a9de1b0c4ed341a667d2.
- PR #235 remains OPEN / DRAFT / UNMERGED, based on the canonical SHA above.
- Feature branch: feat/pass207-cloud-observer-preview.
- PR head when deployment and public smoke were validated: 668daac951c165b71d3bed3f86ba3d16c3131f26.
- The failed secret-dependent deploy workflow was removed.
- A public no-secret Pages preview smoke workflow now verifies the deployed endpoint on PR updates.
- No reviews/merges/production changes were performed.

## Metrics

- Pages projects created: 1.
- Preview deployments: 1.
- Public resources verified: 4/4.
- Exact-head CI workflows at smoke head: 3/3 SUCCESS.
- Tests: 3/3 PASS.
- D1 databases: 0.
- Active runners: 0.
- Agent dispatch/provider calls: 0.
- Secrets read: 0.
- Paid upgrades/fallbacks: 0.
- Actual engineering time: NOT MEASURED.

## Next bounded step

Pass 209: separate static asset delivery from the Pages Function so static traffic can use Cloudflare's unlimited free static path, then add hosted D1 with a minimal append-only audit/task-state schema and an owner-authentication boundary. Keep dispatch disabled until owner identity, admission, quota and executor gates are qualified. Reuse the existing D1/Telegram proofs as source material; do not make a new disconnected demo ledger.

Four Gemini roles remain the target architecture. The approved Cloud Pool controller workflow is still absent on canonical and PR #107 remains a stale Draft candidate. Pass 209 should next bring the existing controller candidate to the current canonical base and qualify its no-secret admission path, without provider calls.

Canonical MediaHub map (Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
