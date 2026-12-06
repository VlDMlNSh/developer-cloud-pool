# Pass 213 — Pages Worker contract hardening and exact-head verification

Date: 2026-12-06
Status: **VERIFIED — Pages Worker contract tests and fail-closed method handling; preview smoke is external-baseline evidence only.**

## Execution contract

- Canonical target at pass start: `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Initial PR #235 head inspected: `ecf7db4d56e8d0aa1337ccc495348a8b8d1877b2`.
- Working branch: `feat/pass207-cloud-observer-preview`.
- Final code/test head: `777678883c2e1fe497ffd6c1f1dff48eb0e6cdef`.
- Scope: test the actual Cloudflare Pages advanced-mode Worker (`cloudflare/pages/_worker.js`), align unknown API mutation handling with the documented read-only contract, and verify exact-head CI.
- Prohibited: secrets, provider calls, Gemini dispatch, D1 writes, deployment, production mutation, merge, paid services.

## Findings before change

1. `npm test` imported only `src/index.js` (Hono Worker). The deployed Pages advanced-mode implementation is a separate `cloudflare/pages/_worker.js` file. The prior suite therefore did not exercise the deployed Pages Worker request handler.
2. The Pages Worker returned 404 for an unknown `/api/*` path even when the method was POST/PUT/PATCH/DELETE. The documented API contract says mutation methods are rejected with 405. This was safe from mutation (no route performed a write), but inconsistent and insufficiently explicit.
3. `.github/workflows/cloud-pool-pages-preview-smoke.yml` probes the fixed public URL `https://preview-pass209.developer-cloud-pool.pages.dev`. Its health check confirms the existing deployment and D1 are healthy/fail-closed; it does not deploy or prove that PR #235's current source SHA is running there. The hosted D1 row reports source SHA `133a6f27714bbf2eb79fd285ef5b54da58ec6638`, not this PR head. Treat this workflow as external preview smoke, not candidate deployment provenance.

## Changes

- Updated `cloudflare/pages/_worker.js` so every non-GET/HEAD request under `/api/*` returns JSON 405 with `Allow: GET, HEAD`; unknown GET/HEAD API paths remain 404.
- Added `tests/pages-worker.test.js`, importing the actual Pages Worker and covering:
  - D1-backed runtime-state read;
  - no-D1 fail-closed behavior;
  - D1 failure redaction and degraded state;
  - POST/PUT/PATCH/DELETE rejection on known and unknown API routes;
  - unknown read-only API 404;
  - served responsive HTML/CSS/JS and security headers;
  - HEAD response body suppression.
- No dependency or package-lock changes.

## Exact-head verification

Final target: `777678883c2e1fe497ffd6c1f1dff48eb0e6cdef`.

- Cloud Pool Observer Validation run `47700336398`, job `146242690971`: **SUCCESS**. `npm ci`, syntax checks, `npm test`, UI contract validation all completed.
- Test log: **12 passed, 0 failed, 0 skipped** (the prior suite had 5; the Pages Worker suite adds 7).
- Pool Contract Validation run `47700336384`: **SUCCESS**; workflow syntax/security invariants and pool contract validator completed.
- Cloud Pool Pages Preview Smoke run `47700336385`: **SUCCESS**, but explicitly limited to the already-deployed Pass 209 public preview and hosted D1; not evidence that PR #235 was deployed.
- Local tests in this ChatGPT environment: **NOT RUN** because outbound DNS/network to github.com was unavailable. GitHub Actions exact-head test evidence is available.
- Read-back confirmed updated Worker blob `d09c5b10edc240fcc76c751d763cd13f228fa0a3` and test blob `c068d05df02fa738fe2fa08e2bca0c705f19ddb7`.

## PR and governance

- PR #235: OPEN / DRAFT / UNMERGED; final head `777678883c2e1fe497ffd6c1f1dff48eb0e6cdef`; 56 commits / 31 files; zero formal reviews and zero inline review threads.
- Current canonical default SHA: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Compare canonical...PR head: **DIVERGED**, 56 ahead / 2 behind; merge base `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Active ruleset `26550182` is reported for `refs/heads/Основной`, PR required, zero approving reviews and no bypass. Direct branch-protection read is unavailable (403); effective enforcement remains **NOT VERIFIED**, especially given the two historical direct documentation commits on default.
- Do not merge this broad, diverged PR. A clean integration/rebase or a deliberately split PR is required after governance is independently resolved.
- Cloudflare account Free entitlement remains NOT VERIFIED; no billing read, upgrade, deployment or paid fallback.

## Runtime and acceptance boundary

- Public preview previously verified at `https://preview-pass209.developer-cloud-pool.pages.dev`; D1 `c8c0e4c4-5bb6-4b28-968e-510645747bdf` is preview-only.
- Pool remains `not_running`, 0 active runners; owner auth, task admission, provider execution, credential access and dispatch remain false.
- Gemini controller is absent from canonical Cloud Pool workflows; four-agent dispatch NOT RUN.
- No secrets read, provider calls, agent dispatch, D1 writes, deployment, production changes, merge or independent review.
- Contour A remains **NOT ACCEPTED**; Contour B remains **BLOCKED**.

## Reuse First / Technology Watch

- REUSE: existing Hono 4.13.16 / Wrangler 4.158.0 pinned stack retained; no new runtime dependency.
- ADAPT: add direct contract tests for the actual Pages Worker and align HTTP method rejection.
- BUILD: no new framework or scheduler built.
- No new model/agent framework adopted; current critical path is deployment provenance, governance and owner authentication rather than model throughput.

## Next

1. Resolve effective default-branch protection and the historical direct-push discrepancy.
2. Reconcile PR #235 with canonical `8a1cb8e...`; reduce the 56-commit/31-file change set to a reviewable integration scope. Obtain independent security review.
3. Correct the preview smoke workflow semantics or add a candidate-deployment provenance gate; never treat the Pass 209 URL as proof that PR #235 is deployed.
4. Implement owner authentication and durable D1 admission only after governance; keep task execution and provider dispatch disabled.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
