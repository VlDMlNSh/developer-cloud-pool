# PASS399 checkpoint — Wrangler preview deployment staging

Date: 2026-12-30

## Status
- Wrangler preview output directory, byte parity, deterministic package test and exact-head CI: VERIFIED.
- Cloudflare preview deployment: NOT RUN.
- Owner authorization: required before deployment creation.
- Live preview health / browser QA / recovery rehearsal: NOT RUN.

## Target refs
- Canonical `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- PR #288 final exact tested HEAD: `bf966bfeb45983fb0ebb07ad7fe5fe8ab6cf20d3`; OPEN / DRAFT / UNMERGED; 0 formal reviews.
- PR #283 docs branch before PASS399: `35ee111eb43383fb0ebb07ad7fe5fe8ab6cf20d3`.
- Active ruleset #26550182; PR required; no bypass actors.

## Reuse-first decision
- Use the existing Pages project and its advanced-mode Worker.
- Cloudflare documents manual `wrangler pages deploy` for existing Git-integrated Pages projects; the command accepts output directory, project name, branch and commit hash.
- Advanced mode requires `_worker.js` in the Pages output directory.
- Use Wrangler instead of the low-level multipart endpoint for the first preview deployment. No project mode conversion or new Pages project.
- Wrangler Pages deploy creates a deployment; no documented dry-run. Require explicit owner authorization.
- Empty multipart `manifest={}` remains NOT VERIFIED but is not used by the selected Wrangler CLI route.

## Code/test changes
- Builder emits `wrangler-preview/_worker.js` containing exact source Worker bytes, isolated from package metadata.
- Build plan pins preview branch `pass399-preview-bf966bfeb459`, source commit, target project, expected preview environment and authorization requirement.
- Test recursively compares two deterministic builds; checks only `_worker.js` is in the Wrangler output directory, byte parity, checksum inventory and no-side-effect/approval assertions.
- CI workflow names artifact as Pages preview staging and does not deploy.

## CI / artifact
- D1 Proof [52699440310](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52699440310): SUCCESS; 12/12 files, 167/167 tests, PASS399 package tests, staging build/upload and pinned zizmor passed.
- Pool Contract [52699440211](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52699440211): SUCCESS; optional SentinelX-only browser job skipped.
- Artifact ID `18219980684`, 12,844 bytes, digest `sha256:78bcd75e0d406f3ce1b75ff8d9dc59f784166a5ca06610e00f8e8ad0392b78a6`, expires `2026-12-31T07:02:10Z`.
- Worker SHA-256 `791b3e26685f60bdf3e91da1b0b2340f38927e7d8e409a06ee0de5d9f22f8ff0`.

## Live Cloudflare read-only state
- Project `developer-cloud-pool`, ID `236595d3-f486-4aff-b485-f1c06dad2ea2`; production branch `Основной`.
- Two preview deployments; latest PASS209 `7c9a0ba3-4b50-4489-8084-0ad165c130ab`, source commit `133a6f27714bbf2eb79fd285ef5b54da58ec6638`.
- Production deployments: zero.
- Preview D1 binding `POOL_DB` -> `c8c0e4c4-5bb6-4b28-968e-510645747bdf`; production D1 binding absent.
- No Cloudflare mutation, deployment, D1 operation, secret read, provider call or executor dispatch.

## Exact deployment command (NOT EXECUTED)
```sh
npx wrangler pages deploy "$RUNNER_TEMP/pages-preview-pass399/wrangler-preview" \
  --project-name=developer-cloud-pool \
  --branch=pass399-preview-bf966bfeb459 \
  --commit-hash=bf966bfeb45983fb0ebb07ad7fe5fe8ab6cf20d3
```
Before execution, re-read production branch; require exact match `Основной`, verify artifact/source hashes and authorized Pages-scoped credential metadata, then obtain explicit preview deployment authorization. Verify response environment is preview. No D1 migration or config change.

## Recovery
Pages native rollback applies only to successful production deployments; preview deployments are not rollback targets. Current production inventory is empty. Preview recovery means a new preview deployment from pinned last-known-good SHA to the same preview branch; it also requires authorization. Preserve failed deployment evidence; do not delete or touch production/D1.

## Blockers / next
- Wrangler live compatibility and account credential permission scope: NOT VERIFIED.
- Preview deployment, post-deploy health, mobile/desktop QA, recovery rehearsal: NOT RUN.
- Independent security review and Contour A acceptance remain outstanding; Contour B BLOCKED.
- Next PASS400: metadata-only credential/environment/permission preflight; no secret values, no deployment.
- Full report: https://github.com/VlDMlNSh/developer-cloud-pool/blob/docs/pass372-current-runtime-and-persistent-host-audit-2026-12-27/docs/reports/2026-12-30-pass399-wrangler-preview-deployment-staging.md

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
