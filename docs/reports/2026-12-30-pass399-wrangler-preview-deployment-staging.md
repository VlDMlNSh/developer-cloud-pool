# PASS399 — Wrangler preview deployment staging path

Date: 2026-12-30  
Contour: A — Cloud Development Pool  
Status: **VERIFIED** for staging directory, source parity, deterministic package generation, CI and the documented non-production Wrangler command. **NOT RUN** for Cloudflare deployment. Owner authorization is required before any deployment-creation command.

## Target and scope

- Canonical `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- PR #288 final exact tested HEAD: `bf966bfeb4598bc0f8d23e38560489e0f3c110f4`.
- PR #288 base: canonical `Основной`; OPEN / DRAFT / UNMERGED; 0 formal reviews.
- Docs branch before PASS399: `35ee111eb43383fb0ebb07ad7fe5fe8ab6cf20d3`.
- Scope: adapt the existing deterministic staging artifact to include a Wrangler Pages advanced-mode output directory; test exact Worker byte parity; update the deployment runbook and workflow artifact labels. No deployment.
- No Cloudflare deployment, API mutation, project configuration change, D1 access/write/migration/restore, secret read, provider call or executor dispatch.

## Reuse First and deployment-path decision

Reused the existing Cloudflare Pages project, existing advanced-mode Worker, existing D1 observer binding and pinned GitHub Actions runner. No new dependency, Cloudflare project, Pages mode conversion or external infrastructure was introduced.

Cloudflare's official documentation establishes:
- An existing Git-integrated Pages project can receive manual deployments through `wrangler pages deploy`; dashboard drag-and-drop is not supported for that case.
- Wrangler Pages deploy accepts an output directory plus `--project-name`, `--branch` and `--commit-hash`.
- A non-production branch is the preview deployment route. The project production branch is read back as `Основной`.
- Pages advanced mode expects a module Worker named `_worker.js` in the output directory.
- Pages has no documented dry-run for `wrangler pages deploy`; the command creates a deployment.
- Pages production rollback targets must be successful production deployments; preview deployments are not valid rollback targets.

Decision: use Wrangler as the preferred preview deployment client if/when explicitly authorized. Do not use the low-level multipart deployment API as the first rollout path; the empty manifest acceptance remains NOT VERIFIED and is unnecessary for the Wrangler CLI path. Wrangler does not require changing the existing project's Git/Direct Upload mode. Do not create a new Pages project or change project integration.

Official references:
- https://developers.cloudflare.com/pages/configuration/git-integration/
- https://developers.cloudflare.com/pages/get-started/direct-upload/
- https://developers.cloudflare.com/workers/wrangler/commands/pages/
- https://developers.cloudflare.com/pages/functions/advanced-mode/
- https://developers.cloudflare.com/pages/configuration/rollbacks/

## Code changes

At exact tested source SHA `bf966bfeb4598bc0f8d23e38560489e0f3c110f4`:
- `scripts/build-pages-direct-upload-package.mjs` now additionally creates `wrangler-preview/_worker.js`, a separate output directory containing exactly the advanced-mode Worker and no package metadata or accidental static assets.
- The package plan records the candidate preview branch `pass399-preview-bf966bfeb459`, target project, pinned commit SHA, expected preview environment, command template, lack of deploy dry-run and explicit owner-authorization requirement.
- The manifest file is retained only as an unverified API-path candidate; Wrangler deployment does not use this separate manifest file.
- `scripts/test-pages-direct-upload-package.mjs` now recursively compares both deterministic builds, asserts the Wrangler output directory contains only `_worker.js`, compares its bytes to the pinned Worker, checks the preview branch/commit metadata and authorization boundary, and validates the package checksum inventory.
- `.github/workflows/d1-ledger-proof-validation.yml` labels the artifact as Pages preview staging, not as a deployment. Artifact retention remains one day; the workflow performs no deployment.

## Exact staged command — NOT EXECUTED

After explicit preview deployment authorization, and only after checking the live production branch again, the prepared command is:

```sh
npx wrangler pages deploy "$RUNNER_TEMP/pages-preview-pass399/wrangler-preview" \
  --project-name=developer-cloud-pool \
  --branch=pass399-preview-bf966bfeb459 \
  --commit-hash=bf966bfeb45983fb0ebb07ad7fe5fe8ab6cf20d3
```

The exact branch string above is intentionally distinct from the observed production branch `Основной`. Before execution, verify:
1. The live Pages project is still `developer-cloud-pool`.
2. The current live `production_branch` is still `Основной`; if it differs or cannot be read, STOP.
3. The exact branch argument is not equal to production branch and the deployment result reports `environment=preview`; if it reports production, STOP further work and escalate.
4. The runner receives a Pages-scoped Cloudflare credential only through the already-authorized secret mechanism. Never print, copy or inspect the token value; presence and permission scope must be established metadata-only before deployment.
5. The downloaded artifact SHA-256 and source commit match the final exact-head artifact recorded below.
6. No D1 migration, project settings update, binding update, secret write or production operation is part of this deployment.

The command is a mutating deployment-creation action, not a dry run. It is intentionally not called in PASS399.

## Post-deployment verification procedure (NOT RUN)

If authorized, verify through read-only GET requests:
- Pages deployment inventory identifies the new deployment as `environment=preview`, branch `pass399-preview-bf966bfeb459`, commit `bf966bfeb45983fb0ebb07ad7fe5fe8ab6cf20d3`, successful status and the expected preview URL.
- `GET /api/v1/health`: HTTP 200; `service_status=ok`; `stage=preview`; `pool_status=not_running`; `active_runners=0`; `database_status=connected`; `owner_authentication=false`; `provider_execution=false`; `dispatch_enabled=false`; capabilities `read_only_observer=true`, `task_admission=false`, `executor_dispatch=false`, `credential_access=false`, `production_mutations=false`.
- `HEAD /api/v1/health`: HTTP 200 with no response body.
- `GET /`, `GET /styles.css`, `GET /app.js`: HTTP 200; HTML carries the read-only preview banner and response security headers include the expected CSP and no-store behavior.
- `POST /api/v1/health`: HTTP 405 with `Allow: GET, HEAD`; `GET /api/v1/tasks`: HTTP 404.
- Recheck project configuration and D1 binding metadata after deployment. No D1 schema mutation is permitted; if health reports anything other than connected, stop and investigate without migrating or restoring.

## Recovery limits

- Cloudflare Pages native rollback is production-only. Preview deployments are not valid rollback targets.
- Current read-only inventory has zero production deployments; no production rollback target exists.
- For a failed preview, preserve the failed deployment and its evidence. Recovery requires a new preview deployment from a pinned last-known-good source SHA to the same preview branch (restoring that branch alias) or a separately named recovery preview branch. That recovery action also creates a deployment and requires the same explicit authorization.
- Do not delete deployments to clean up; do not mutate production or D1 to recover preview.
- Retention of preview deployments is not guaranteed as a permanent recovery store; preserve source SHA and artifact evidence in GitHub.

## Exact-head CI and artifact

- Final source HEAD: `bf966bfeb4598bc0f8d23e38560489e0f3c110f4`.
- D1 Proof [52699440310](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52699440310): SUCCESS. `npm run check`; 12/12 files and 167/167 tests; PASS399 deterministic package tests; artifact build and upload all passed; pinned zizmor passed.
- Pool Contract [52699440211](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52699440211): SUCCESS. Workflow syntax/security/dispatch-disabled contracts passed; optional SentinelX-only browser job skipped.
- Artifact ID `18219980684`, name `pages-preview-staging-bf966bfeb45983fb0ebb07ad7fe5fe8ab6cf20d3`, size 12,844 bytes, digest `sha256:78bcd75e0d406f3ce1b75ff8d9dc59f784166a5ca06610e00f8e8ad0392b78a6`, expires `2026-12-31T07:02:10Z`. [Artifact](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52699440310/artifacts/18219980684).
- Worker SHA-256: `791b3e26685f60bdf3e91da1b0b2340f38927e7d8e409a06ee0de5d9f22f8ff0`.
- The artifact upload is not a Cloudflare deployment and is not evidence of live preview health.

## Live Cloudflare read-only baseline

- Project `developer-cloud-pool`, ID `236595d3-f486-4aff-b485-f1c06dad2ea2`.
- Production branch: `Основной`.
- Build command empty; destination directory `web`; root directory `/`.
- Latest deployment remains preview PASS209 ID `7c9a0ba3-4b50-4489-8084-0ad165c130ab`, source commit `133a6f27714bbf2eb79fd285ef5b54da58ec6638`.
- Two preview deployments, zero production deployments.
- Preview D1 `POOL_DB` remains bound to `c8c0e4c4-5bb6-4b28-968e-510645747bdf`; production D1 binding absent.
- No Cloudflare writes or deployment were performed.

## Governance, metrics and status

- PR #288 OPEN / DRAFT / UNMERGED, final HEAD above, formal reviews 0. No merge.
- PR #283 OPEN / DRAFT / UNMERGED; PASS399 report/checkpoint/Context Window are documentation-only. Formal reviews 0; docs-only CI NOT RUN.
- Canonical `Основной` unchanged. Active ruleset #26550182 requires PR, prevents deletion/non-fast-forward, requires review-thread resolution, has zero mandatory approving reviews and no bypass actors.
- Measured development wall time: NOT RECORDED. No invented estimate.
- New dependencies: 0. Deployment/API/D1 mutation calls: 0. Secrets read: 0. Provider calls and executor dispatches: 0.
- Wrangler staging directory and CI: VERIFIED.
- Wrangler CLI live compatibility on the connected account, preview deployment, mobile/desktop browser QA, live health and recovery rehearsal: NOT RUN / NOT VERIFIED.
- Empty multipart manifest API acceptance: still NOT VERIFIED; no longer a blocker for the selected Wrangler path, but do not claim server validation.

## Next step

PASS400 — complete metadata-only preflight of the Cloudflare deployment credential reference and the exact GitHub Actions environment/permission path without reading any secret value. If the required credential scope/availability cannot be established safely, record BLOCKED and keep deployment NOT RUN. If verified, prepare the explicit owner-approval gate for the first preview deployment; do not deploy without that authorization.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
