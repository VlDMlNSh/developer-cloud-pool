# PASS397 — deterministic Pages Direct Upload staging package

Date: 2026-12-30  
Contour: A — Cloud Development Pool  
Status: **VERIFIED** for staging-package generation and GitHub Actions artifact provenance; **NOT VERIFIED** for Cloudflare API acceptance of an empty manifest; no deployment performed.

## Frozen source and scope

- Canonical branch `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd` (unchanged).
- PR #288 branch: `integration/pass386-d1-proof-rebase-canonical-2026-12-27`.
- Starting source SHA: `e6efca9e1c29c6bdb2b27f42e51d21816647d712`.
- Final PR #288 HEAD / exact CI SHA: `a4c4d4c8a25639d681336c6e50f74f9560b760cc`.
- Scope: add a dependency-free staging package builder, deterministic package test, syntax gate and read-only GitHub Actions artifact output. No Cloudflare upload, deployment, D1 operation, secret access, provider invocation, executor dispatch, branch merge or production mutation.

## Engineering decision and Reuse First

The existing Pages advanced-mode Worker embeds the HTML, CSS and JavaScript strings and serves `/`, `/styles.css` and `/app.js` itself. It has no `ASSETS` binding reference. The package builder verifies all three embedded strings byte-for-byte against `web/index.html`, `web/styles.css` and `web/app.js`. Therefore the current Worker path needs one Worker upload part and no static-asset entries in the candidate manifest.

Cloudflare Pages API documentation defines `manifest` as a plain-text multipart field containing a JSON mapping from URL paths to asset hashes; it also requires hashes for referenced assets. This package stages the candidate empty object `{}` because the current Worker uses no Pages static asset bindings. **Cloudflare acceptance of an empty Pages manifest has not been exercised and remains NOT VERIFIED.** The artifact is explicitly a staging payload, not a deployment request and not a Wrangler directory upload.

Reuse:
- Existing pinned Node.js 24.9.0 GitHub Actions environment and built-in Node.js `fs`, `crypto`, `assert` modules.
- Existing `ubuntu-24.04` ephemeral GitHub-hosted runner.
- Existing pinned `actions/upload-artifact` v4 commit `ea165f8d65b6e75b540449e92b4886f43607fa02`, with one-day retention.
- No new application dependency or external service.

## Changes committed to PR #288

1. `scripts/build-pages-direct-upload-package.mjs`
   - Requires a complete lowercase 40-character source SHA.
   - Requires output outside the checkout.
   - Reads the Worker and its three corresponding web sources.
   - Extracts the Worker JSON string literals and fails closed on any mismatch.
   - Rejects an `ASSETS` reference and verifies the two embedded asset routes.
   - Produces `_worker.js`, `manifest.json`, `upload-plan.json`, `README.md`, and `SHA256SUMS`.
   - Records SHA-256 for artifact integrity only; it does not misuse SHA-256 as Cloudflare's Pages asset-manifest hash.
   - Marks the empty-manifest API acceptance as NOT_VERIFIED and records that no external side effect occurred.

2. `scripts/test-pages-direct-upload-package.mjs`
   - Builds the same source twice in isolated temporary directories.
   - Compares every generated file byte-for-byte.
   - Verifies Worker/source parity, the empty manifest boundary, plan metadata, file hashes, and the no-side-effect contract.

3. `proofs/d1-ledger/package.json`
   - Adds syntax checks for both PASS397 scripts; no dependency changes.

4. `.github/workflows/d1-ledger-proof-validation.yml`
   - Checks out the exact PR head SHA.
   - Runs the deterministic staging-package test.
   - Builds the staging package on the ephemeral runner.
   - Uploads the five-file staging directory as a one-day GitHub Actions artifact.
   - Uses read-only repository permissions and a pinned upload-artifact action.
   - Does not call Cloudflare or expose any secret.

Commit sequence:
- Builder: `150f9a9987901f4b701e4fa8f60717aa78797ba8`
- Determinism test: `1a92c40fa7e46d20c6289acce707ef4ee0d82d21`
- Package syntax gate: `bab44608adb918b890123b33ed8d1aeeefa7f5f0`
- Workflow / final HEAD: `a4c4d4c8a25639d681336c6e50f74f9560b760cc`

## Verification evidence

Exact final-head Actions:
- [Isolated D1 Ledger Proof — run 52685381290](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52685381290): **SUCCESS** on `a4c4d4c8a25639d681336c6e50f74f9560b760cc`.
  - `npm ci --ignore-scripts --no-audit --no-fund`: success.
  - `npm run check`: success, including both new script syntax checks and the inert Worker check.
  - Existing Workers/D1 suite: 12/12 files, 167/167 tests passed.
  - PASS397 package test: success; two deterministic builds; embedded HTML/CSS/JS parity; empty-manifest boundary; SHA-256 inventory; no-side-effect contract.
  - Staging package build: success; source SHA `a4c4d4c8a25639d681336c6e50f74f9560b760cc`; Worker SHA-256 `791b3e26685f60bdf3e91da1b0b2340f38927e7d8e409a06ee0de5d9f22f8ff0`; manifest field value `{}`.
  - Artifact upload: success; artifact ID `18214036109`; 7,332 bytes; digest `sha256:ec07c9e86289121748e26359dcae9f373267722b84f54d5ee310f15c3f4913c9`; expires `2026-12-31T05:16:48Z`.
  - [Download artifact from Actions run](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52685381290/artifacts/18214036109).

- [Pool Contract Validation — run 52685381271](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52685381271): **SUCCESS** on the same final HEAD. YAML parse, dispatch-disabled assertion and security contract validation passed. Optional SentinelX-only browser job was skipped.

## Governance and boundaries

- PR #288 remains OPEN / DRAFT / UNMERGED. Formal review submissions: 0. No merge.
- PR #283 remains OPEN / DRAFT / UNMERGED. Formal review submissions: 0. Context/report updates on this branch are not canonical until merged.
- Ruleset #26550182 remains active on `refs/heads/Основной`: PR required, non-fast-forward/deletion prohibited, review-thread resolution required, zero mandatory approving reviews, no bypass actors.
- Canonical SHA unchanged: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Cloudflare API acceptance of `manifest={}`: **NOT VERIFIED**.
- Actual preview upload/deployment: **NOT RUN**.
- Live health after a deployment: **NOT VERIFIED**.
- Mobile/desktop browser rendering: **NOT RUN**.
- Hosted D1 read/write/migration/restore: **NOT RUN**.
- Gemini roles: **NOT RUN** (not required for this bounded package pass; dispatch remains unauthorized).
- Claude Code / SentinelX server: **NOT RUN**.
- Production changes, secret reads, provider calls and executor dispatch: **NONE**.

## Metrics

- Changed source files: 4 (two scripts, package.json, workflow).
- Added external dependencies: 0.
- Existing D1 tests: 167 passed.
- Added deterministic build executions: 2 per PASS397 test.
- Artifact: 5 files, 7,332 bytes, one-day retention.
- CI: 2/2 required workflows SUCCESS; optional browser job skipped.
- Measured development wall time: NOT RECORDED; no invented estimate.
- Open blocker: empty-manifest API acceptance and safe preview deployment/recovery rehearsal.

## Next step

PASS398 should determine whether Cloudflare accepts a Pages Direct Upload with the staged `_worker.js` and the plain-text `manifest={}` field, without performing a deployment. Prefer a documented validation or non-mutating API check; do not submit the deployment-creation POST. If Cloudflare offers no non-mutating validator, retain **NOT VERIFIED** and prepare a separately authorized preview-only deployment/recovery test. Contour B remains blocked until Contour A is ACCEPTED.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md

Cloudflare references:
- https://developers.cloudflare.com/pages/configuration/api/
- https://developers.cloudflare.com/pages/functions/advanced-mode/
