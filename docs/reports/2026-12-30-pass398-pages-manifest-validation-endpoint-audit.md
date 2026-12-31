# PASS398 — Cloudflare Pages manifest validation endpoint audit

Date: 2026-12-30  
Contour: A — Cloud Development Pool  
Status: **VERIFIED** for the current Pages API endpoint inventory, documented multipart contract and live read-only project baseline. **NOT VERIFIED** for Cloudflare acceptance of an empty Direct Upload manifest. No upload or deployment was performed.

## Target and scope

- Canonical `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- PR #288 final implementation SHA remains `656031f776e857f96a3895596a3545dc53a26785`.
- PR #283 docs branch before PASS398: `4c7be62ec8325fdabd5103b73b73fb35f25b0a61`.
- Scope: audit current Cloudflare OpenAPI operations and vendor documentation to find a non-mutating Pages Direct Upload manifest validator; refresh read-only project/deployment metadata; record the deployment gate.
- No deployment POST, asset upload, asset-token request, D1 query/write/migration/restore, project configuration change, secret read, provider call or executor dispatch.

## Reuse First and API audit

Reused:
- Existing Cloudflare Pages project and its read-only metadata.
- Cloudflare's published Pages API specification exposed by the connected Cloudflare integration.
- Official Pages API and Direct Upload documentation; no external validation service or new dependency.

The current Cloudflare API specification was searched across all Pages-tagged/resource paths for `validate`, `manifest`, `deploy`, `upload` and asset operations.

Findings:
1. `GET /accounts/{account_id}/pages/projects/{project_name}` reads configuration only.
2. `GET /accounts/{account_id}/pages/projects/{project_name}/deployments` lists existing deployments only.
3. `POST /accounts/{account_id}/pages/projects/{project_name}/deployments` is explicitly **Create a Pages deployment**. It accepts multipart form data, including the `_worker.js` file part and the `manifest` text field. The Pages API description says `manifest` is required for Direct Upload deployments.
4. No Pages-specific manifest validate/dry-run endpoint exists in the current API operation inventory.
5. The only operation found with a similar `validate` label is `POST /accounts/{account_id}/access/custom_pages/validate`; it validates a Cloudflare Access Liquid custom-page template and is unrelated to Pages deployment manifests.
6. `GET .../upload-token` issues a short-lived asset-upload JWT; it is not a validation endpoint and was not called. `POST /pages/assets/upload` and `POST /pages/assets/upsert-hashes` modify the Pages asset store and were not called. `POST /pages/assets/check-missing` checks asset hashes only; it cannot validate the complete Pages deployment multipart request or acceptance of an empty manifest and was not called.

## Manifest contract and current candidate

Official Pages API documentation specifies:
- The `manifest` multipart value is a plain-text JSON object mapping URL paths to asset hashes.
- Manifest keys represent deployment asset paths.
- Each referenced hash must be lowercase 32-character hexadecimal and must have been uploaded to the Pages asset store before deployment.
- The multipart `manifest` field must be sent as text, not as a file part.
- The Direct Upload operation's Worker source part is named `_worker.js`.

The exact current Worker source embeds HTML, CSS and JavaScript and serves `/`, `/styles.css`, `/app.js` itself. The PASS397 builder verified those three embedded strings against source-controlled `web/` files and confirmed the Worker does not use an `ASSETS` binding. Consequently the staging manifest has no static-asset entries: `{}`.

Assessment:
- JSON syntax and object shape: **VERIFIED locally**.
- All entries conforming to 32-character lowercase hash rules: **NOT APPLICABLE**, because the candidate object has no entries.
- Plain-text multipart field requirement: **VERIFIED from official documentation** and represented in the PASS397 plan.
- Cloudflare server acceptance of `manifest={}`: **NOT VERIFIED**. Cloudflare's Pages API offers no non-mutating operation to validate the complete deployment form. The only documented server-side evaluation is coupled to deployment creation.
- Do not interpret local schema checks, GitHub artifact upload or API documentation as proof that Cloudflare accepted the candidate.

## Live read-only Cloudflare baseline (2026-12-30)

- Pages project: `developer-cloud-pool`, project ID `236595d3-f486-4aff-b485-f1c06dad2ea2`.
- Production branch: `Основной`.
- Build configuration: empty build command; destination directory `web`; root directory `/`.
- Latest deployment: preview ID `7c9a0ba3-4b50-4489-8084-0ad165c130ab`, source commit `133a6f27714bbf2eb79fd285ef5b54da58ec6638`, branch metadata `preview-pass209`, successful on 2026-12-06.
- Preview deployment inventory: two entries, latest PASS209 and previous PASS208 (`32fba60c-8e2f-4e7d-aea7-b551e85556d7`).
- Production deployment inventory: empty (zero deployments).
- Preview D1 binding: `POOL_DB` -> `c8c0e4c4-5bb6-4b28-968e-510645747bdf`.
- Production D1 bindings: none.
- No project source/configuration mutation. The project's current mode was not changed.

## GitHub state and governance

- PR #288: OPEN / DRAFT / UNMERGED, final HEAD `656031f776e857f96a3895596a3545dc53a26785`; formal reviews: 0.
- Exact-head D1 Proof [52685663359](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52685663359): SUCCESS, 12/12 files / 167/167 tests, PASS397 package test/build and one-day artifact upload.
- Exact-head Pool Contract [52685663184](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52685663184): SUCCESS; YAML/security/dispatch-disabled checks.
- PR #283: OPEN / DRAFT / UNMERGED; formal reviews: 0. PASS398 documentation-only update does not trigger a workflow; CI for the docs-only change is NOT RUN.
- Ruleset #26550182 remains active on `refs/heads/Основной`: PR required, deletion/non-fast-forward prohibited, review-thread resolution required, no bypass actors.
- Canonical HEAD is unchanged.
- MediaHub map branch remains `b7b52555ab1fc6510913f357f616f3d523f779ab`; Issue #301 OPEN; MediaHub PR #766 OPEN/DRAFT/UNMERGED. Contour B remains blocked.

## Safety boundary and result

- Deployment-creation POST: NOT CALLED.
- Pages asset upload, upsert or upload-token request: NOT CALLED.
- Project settings mutation: NONE.
- D1 operation: NONE.
- Production mutation: NONE.
- Secret reads, provider calls, Gemini dispatch and executor dispatch: NONE.
- Mobile/desktop browser QA and live post-deploy health: NOT RUN.
- Preview rollback/recovery: NOT RUN. The existing project has zero production deployments; this pass did not establish a rollback target or deploy a new version.
- Independent security review and Contour A acceptance remain outstanding.

## Metrics

- Pages OpenAPI Pages-path inventory searched for validation, manifest, deployment and upload operations: completed.
- Safe API calls: read-only GET only (account discovery, project and deployment inventory).
- Deployment / asset mutation calls: 0.
- New external dependencies: 0.
- CI evidence reused from exact final PR #288 HEAD: 2/2 required workflows SUCCESS.
- Defects found in candidate payload: 0 within checked local syntax/structure; server acceptance remains an open verification gap.
- Measured development wall time: NOT RECORDED; no invented estimate.

## Decision and next step

No non-mutating Pages endpoint validates a complete Direct Upload multipart manifest. Therefore PASS398 closes the audit, not the Cloudflare acceptance gate.

Next: PASS399 — prepare the separately authorized preview deployment/recovery procedure, including exact request parts, intended preview branch identity, expected deployment environment, before/after health checks, and recovery limits. Do not execute the deployment-creation POST until preview deployment is explicitly authorized. Keep production, D1 and executor dispatch disabled. Contour B remains blocked until Contour A is ACCEPTED.

Official references:
- https://developers.cloudflare.com/pages/configuration/api/
- https://developers.cloudflare.com/pages/get-started/direct-upload/

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
