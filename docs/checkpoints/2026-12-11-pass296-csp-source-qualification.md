# Pass 293 checkpoint — OAuth atomic admission

Date: 2026-12-11

## Current state
- Candidate fix **VERIFIED** at `0ea4607721791c24117c82d217abaedc7cb23a83`, PR #248 OPEN / DRAFT / UNMERGED.
- Parent PR #243 remains OPEN / DRAFT / UNMERGED at `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`.
- Issue #239 OPEN.
- Canonical `Основной` HEAD: `c0ab6a2e610901e3f070c59e895897416416c9a1`; no code changes made to it.
- Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.

## Verified implementation
`AuthStore.admitOAuthStartAttempt()` now combines replay and rate-limit decisions in one SQLite `transactionSync()`, inserting token fingerprint and OAuth start event together only when admitted. The HTTP route invokes this combined operation after Siteverify. Rejected per-client/global requests do not occupy replay ledger capacity.

## Evidence
- RED: run 48728378761 on test-only commit `e7f50f8709f162d562dda0e5864ad84ebe18db85` reproduced owner recovery failure (429 vs expected 302).
- GREEN: run 48728887455 / job 149793078381 on final SHA `0ea4607721791c24117c82d217abaedc7cb23a83` — SUCCESS.
- Worker runtime: 28/28 tests.
- Contract tests: 41/41.
- Production + full dependency audits: 0 vulnerabilities.
- Wrangler types, lint/typecheck and no-deploy build: SUCCESS.
- Compare: 4 commits ahead / 0 behind; exactly 4 files changed (server + two runtime test files + static contract test).

## Governance
- PR #248 formal reviews 0; review threads 0.
- Independent security review NOT RUN.
- Gemini Agents 1–4 NOT RUN; Claude Code server 3 NOT VERIFIED.
- No secret reads, live provider calls, deploys or merges.
- Active ruleset 26550182 applies to canonical `Основной`; requires PR and review-thread resolution; approving review count configured as 0.

## Residual risk
The legacy separate AuthStore helpers remain for compatibility/legacy tests; no OAuth-start HTTP route uses them. Old replay rows may remain until their current short TTL expires. Tests use synthetic provider responses only.

## Next step
Independent final-SHA review via approved path, resolve feedback, rerun exact-head CI. Keep PR #248 and PR #243 draft; no merge/deploy. Do not start Contour B.


---

# Pass 294 — independent review admission and controller reconciliation

Date: 2026-12-11

## Status

- Independent review of Cloud Pool PR #248: **NOT RUN**.
- Gemini dispatch for PR #248: **BLOCKED / NOT RUN**; no approved controller route accepts this target/task.
- PR #248: **OPEN / DRAFT / UNMERGED**, head `0ea4607721791c24117c82d217abaedc7cb23a83`, base `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`.
- Formal reviews: **0**; review threads: **0** at read-back.
- Parent PR #243: **OPEN / DRAFT / UNMERGED**.
- Issue #239: **OPEN**.
- Contour A: **BLOCKED / NOT ACCEPTED**. Contour B remains **BLOCKED**.

## Scope and target

This pass reconciles the approved Gemini controller route against the pending Cloud Pool security review. No application source changes, workflow dispatches, merges, deployments, provider calls or secret reads were performed.

Target under review: Cloud Pool PR #248 exact head `0ea4607721791c24117c82d217abaedc7cb23a83`.
Cloud Pool canonical branch `Основной` HEAD last confirmed at `c0ab6a2e610901e3f070c59e895897416416c9a1`.
MediaHub `main` HEAD inspected: `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`.

## Controller route reconciliation

The approved controller is in the MediaHub repository, not the Cloud Pool repository:
- Workflow: `.github/workflows/gemini-batch-dispatch-controller.yml`
- MediaHub source blob at inspected main: `7799f0fc713c5bd772ce6820df40a926a83445c8`
- Issue #301 remains OPEN and describes the MediaHub Contour A agent fabric.

The controller's `review` mode is fixed to a read-only review of the historic FCC PR #506 / #508 changes and rejects any target SHA other than `074f20eb495666946a14410ab88d566aaa754f24`. It cannot accept Cloud Pool PR #248 SHA `0ea460...`. Its `agents` mode dispatches three MediaHub Contour A work items on `main`, not a review of the Cloud Pool OAuth patch. Therefore neither mode is valid for this task.

The Cloud Pool repository's canonical `Основной` workflow directory does not contain `gemini-batch-dispatch-controller.yml`. No dispatch was attempted and no controller gate was bypassed.

The existing MediaHub controller additionally requires `MEDIAHUB_GEMINI_BATCH_ENABLED=true` and two controller secrets at runtime; their presence/scope has not been verified here. Secret values were not accessed. No trusted-main no-secret probe result was newly established in this pass.

## PR and CI evidence

- PR #248 remains OPEN / DRAFT / UNMERGED and mergeable at read-back.
- Exact-head CI remains the previously verified run [48728887455](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48728887455), job `149793078381`, SUCCESS on `0ea4607721791c24117c82d217abaedc7cb23a83`.
- No new CI was started because no source changed.
- Current formal review snapshot: 0 reviews, 0 review threads.
- Parent PR #243 and Issue #239 remain open.

## Static review note / residual risk

The candidate source still exposes legacy split helpers `consumeTurnstileToken()` and `consumeOAuthStartAttempt()` alongside the new atomic `admitOAuthStartAttempt()`. The HTTP OAuth-start route uses the atomic combined method. The split helpers remain a maintainability hazard if a future route reuses them in the old unsafe order; their repository-wide call-site inventory was not conclusive from the available code-search result. This is a review item, not a confirmed exploitable route. Do not remove them without a complete call-site and compatibility test pass.

## Reuse First

No new dependency or component was introduced. Existing Cloudflare Durable Objects SQLite `transactionSync()` and the current GitHub Actions workflow controller were reused. The controller's task pinning makes it unsuitable for this separate repository/target; do not adapt it by weakening its fixed review target.

## Metrics

- Engineering work: exact duration not instrumented; do not infer from wall-clock gaps.
- Source changes: 0.
- CI: no new run; previous exact-head result remains SUCCESS.
- Reviews: 0.
- Gemini child runs: 0.
- Secret values read: 0.
- Merge/deploy: 0.
- Defects confirmed in this pass: 0 new runtime defects; one residual maintainability risk recorded above.
- Critical path remains independent review plus parent/child PR governance and remaining system acceptance evidence.

## Next bounded step

Provide a separate, explicitly approved independent reviewer route that accepts Cloud Pool repository + immutable PR #248 SHA + fixed read-only review task, or obtain a genuine human independent review on PR #248. After findings are addressed, rerun exact-head CI and continue governance checks. Keep both PRs draft and unmerged until all required gates pass.

## Canonical MediaHub map

https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md


---

# Pass 295 — retire split OAuth admission APIs

Date: 2026-12-11

## Status

- Pass 295 source change: **VERIFIED** on PR #248 candidate SHA `ce3f8f6cece8f8a4d77c6615503c2566fb93fd78` by exact-head GitHub Actions.
- PR #248: **OPEN / DRAFT / UNMERGED**, mergeable=true at read-back; head `ce3f8f6cece8f8a4d77c6615503c2566fb93fd78`, base `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`.
- Parent PR #243: **OPEN / DRAFT / UNMERGED**.
- Issue #239: **OPEN**.
- PR #248 formal reviews: **0**; review threads: **0**.
- Independent security review: **NOT RUN**.
- Gemini review dispatch for Cloud Pool PR #248: **BLOCKED / NOT RUN** (approved MediaHub controller is pinned to an unrelated FCC review target).
- Contour A: **BLOCKED / NOT ACCEPTED**. Contour B remains **BLOCKED**.

## Target, scope and DoD

- Parent target SHA: `0ea4607721791c24117c82d217abaedc7cb23a83` (Pass 293 final candidate).
- Working branch: `fix/pass293-atomic-oauth-admission-2026-12-11`.
- Final code SHA: `ce3f8f6cece8f8a4d77c6615503c2566fb93fd78`.
- PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/248
- Scope: remove the obsolete split AuthStore admission methods `consumeTurnstileToken()` and `consumeOAuthStartAttempt()`; migrate the legacy runtime tests to the combined admission method; add a static contract that forbids reintroducing either split method.
- DoD: complete source/test call-site inventory; no production call sites remain; runtime coverage uses the single atomic admission API; exact-head CI passes; read back all changed files and compare the final diff; preserve draft/unmerged state.

## Reuse First and call-site inventory

No new dependency or third-party component was added. The existing `AuthStore.admitOAuthStartAttempt()` implementation and native Durable Objects SQLite `transactionSync()` path were retained.

At parent SHA `0ea4607721791c24117c82d217abaedc7cb23a83`, the recursive repository tree contained 19 JavaScript/TypeScript source and test files (excluding the vendored single-file OAuth library). All 18 non-vendor files were read and scanned for the two helper names:
- Definitions were only in `cloudflare/jarvis-core/src/server.ts`.
- Calls were only in `cloudflare/jarvis-core/runtime-tests/auth-store.test.ts`.
- No other runtime/application call sites were found in the complete scanned code-file inventory.

The candidate HTTP OAuth-start route already called only `admitOAuthStartAttempt()`. The two split methods were therefore removed instead of retained as public footguns.

## Changes

1. `cloudflare/jarvis-core/src/server.ts`
   - Removed both split methods (93 lines).
   - Kept the atomic admission method and route call unchanged.
2. `cloudflare/jarvis-core/runtime-tests/auth-store.test.ts`
   - Migrated per-client, replay-expiry and alarm checks to the atomic method.
   - Removed duplicate/legacy-only split-helper tests whose combined behavior is covered by the atomic concurrency and global-capacity tests.
   - Runtime tests now cover the single admission API.
3. `cloudflare/jarvis-core/tests/auth-runtime-contract.test.mjs`
   - Added negative assertions that neither split helper name is present in `server.ts`.

No schema migration, dependency, configuration, secret or provider-route change was made.

## Exact-head CI

- Workflow: **Jarvis Cloud Core**
- Run: [48733907058](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48733907058)
- Job: `149809544206`
- Target SHA: `ce3f8f6cece8f8a4d77c6615503c2566fb93fd78`
- Overall conclusion: **SUCCESS**
- Runtime tests: 2 files, **25/25 PASS** (Worker HTTP 15; AuthStore 10).
- Contract tests: **41/41 PASS**.
- Production dependency audit: **0 vulnerabilities**.
- Complete runtime-test dependency audit: **0 total vulnerabilities**.
- Wrangler binding types: **SUCCESS**.
- Lint/typecheck: **SUCCESS**, 0 warnings / 0 errors.
- Production build: **SUCCESS**, build only; no deploy.
- Workflow wall time: approximately 35 seconds (07:08:41–07:09:16 UTC); this is CI elapsed time, not engineering labor.

Non-blocking build output: Vite reported missing source maps for existing vendor/dependency files and a client bundle slightly above its 500 kB warning threshold. The production build still completed successfully; these warnings are not claimed as resolved by this pass.

## Read-back and governance

- Final source blob: `34350805a081cc1cab642c52849fe4eb3b3ba73f`.
- Final AuthStore runtime-test blob: `6a3b192dbb0be1d4c72223ba6c26f9051f94d971`.
- Final static contract blob: `a536ab86c1e29aa5496ea0c266f490e134faf711`.
- PR #248 compare against its parent candidate: 1 commit ahead / 0 behind; exactly 3 files changed.
- PR #248 remains OPEN / DRAFT / UNMERGED.
- Active canonical ruleset 26550182 remains in force on `Основной`; it requires PR and review-thread resolution, while its configured required approving-review count is 0. This does not waive the project's independent-review acceptance gate.
- No merge, deploy, production mutation, secret read, provider call or Gemini dispatch occurred.

## Residual blockers

1. Independent final-SHA security review is still absent (0 reviews / 0 threads).
2. Existing Gemini controller cannot review Cloud Pool PR #248: the MediaHub controller's fixed `review` mode only accepts the historic FCC review SHA/scope. Do not misuse its `agents` mode or bypass it.
3. Parent PR #243 and Issue #239 remain open.
4. Full Contour A acceptance criteria remain unqualified: remote UI from phone/desktop, real executor routing/identity, quotas, state/recovery, audit, security/governance and independent acceptance.
5. Claude Code server 3 remains NOT VERIFIED; Cloudflare billing/Browser Run quota evidence remains NOT VERIFIED from prior passes.

## Metrics

- Source files changed: 2; static contract files changed: 1.
- New third-party dependencies: 0.
- Runtime tests: 25 passed, 0 failed.
- Contract tests: 41 passed, 0 failed.
- CI: 1 exact-head run SUCCESS.
- Reviews: 0; independent reviewer: NOT RUN.
- Gemini child runs: 0.
- Secrets read: 0.
- Merge/deploy: 0.
- Engineering work duration: not instrumented; no estimate presented.
- New defects confirmed in this pass: 0. Remaining build warnings recorded above.

## Next bounded step

Obtain an independent security review of PR #248 at exact SHA `ce3f8f6cece8f8a4d77c6615503c2566fb93fd78` through a valid approved route or a human independent reviewer. Resolve findings, rerun exact-head CI if code changes, then continue parent PR #243 / Issue #239 governance and remaining Contour A qualification. Keep PR #248 draft and unmerged until all required gates pass.

## Canonical MediaHub map

https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md


---

# Pass 296 — CSP compatibility against actual SPA source

Date: 2026-12-11

## Status

- Pass 296 source/test change: **VERIFIED** on PR #248 candidate SHA `c0d5c67b0041b7cdc57d1208968ee70da046e310` by exact-head GitHub Actions.
- PR #248: **OPEN / DRAFT / UNMERGED**, mergeable=true at final read-back; head `c0d5c67b0041b7cdc57d1208968ee70da046e310`, base `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`.
- Parent PR #243: **OPEN / DRAFT / UNMERGED**.
- Issue #239: **OPEN**.
- PR #248 formal reviews: **0**; review threads: **0**.
- Independent security review: **NOT RUN**.
- Contour A: **BLOCKED / NOT ACCEPTED**. Contour B remains **BLOCKED**.

## Scope and target

- Parent code SHA: `ce3f8f6cece8f8a4d77c6615503c2566fb93fd78`.
- Final code SHA: `c0d5c67b0041b7cdc57d1208968ee70da046e310`.
- Scope: close a CSP test-coverage gap by binding the actual checked-in SPA entrypoint, React application source, and stylesheet to the restrictive same-origin CSP. No CSP policy change, no application behavior change, no production deployment.
- Changed file in this pass: `cloudflare/jarvis-core/tests/security-headers.test.mjs`.

## Reuse First and provider documentation

- Reused the existing `applySecurityHeaders()` helper and Node built-in `node:test` / `node:fs/promises`.
- No external package, framework or additional browser automation dependency was introduced.
- Cloudflare's Static Assets documentation confirms that `_headers` rules do not apply to responses generated by Worker code, and that Worker-first routing requires the Worker to attach desired headers itself. This repository sets `assets.run_worker_first: true` and applies `applySecurityHeaders()` at the common Worker response boundary. References:
  - https://developers.cloudflare.com/workers/static-assets/headers/
  - https://developers.cloudflare.com/workers/static-assets/routing/worker-script/
- Cloudflare Workers' WebSocket examples use a `101` response carrying the WebSocket object. The existing helper deliberately returns such upgrade responses unchanged, and the existing runtime test confirms the authorized same-origin Agent upgrade route continues to produce status 101:
  - https://developers.cloudflare.com/workers/examples/websockets/

## Evidence and result

The new Node contract reads the real checked-in:
- `index.html`
- `src/client.tsx`
- `src/app.tsx`
- `src/styles.css`

It asserts:
- HTML script/style references are local (same-origin paths).
- The HTML has no inline script or style attributes.
- The client entry imports the local stylesheet.
- React source has no inline JSX style prop.
- The stylesheet has no external CSS import or external URL dependency.
- The generated CSP includes same-origin scripts/styles, the Cloudflare Turnstile frame and the configured same-origin WSS endpoint.

Existing tests continue to cover the rendered Turnstile login page, authenticated static asset response, OAuth redirect, auth/CSRF/method errors, and the Worker WebSocket upgrade route. This is source-to-policy compatibility evidence, not a real browser end-to-end CSP enforcement run.

## Exact-head CI

- Workflow: **Jarvis Cloud Core**
- Run: [48735643817](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48735643817)
- Job: `149815361179`
- Target SHA: `c0d5c67b0041b7cdc57d1208968ee70da046e310`
- Conclusion: **SUCCESS**
- Workers runtime: 2 files, **25/25 PASS**.
- Contract tests: **42/42 PASS**, including the new `checked-in SPA entrypoint and styles remain compatible with the same-origin CSP` case (subtest #35).
- Production dependency audit: **0 vulnerabilities**.
- Complete runtime-test dependency audit: **0 total vulnerabilities**.
- Wrangler binding types: **SUCCESS**.
- Lint/typecheck: **SUCCESS**, 0 warnings / 0 errors.
- Production build: **SUCCESS**, build only; no deploy.
- Workflow wall time: 40 seconds (07:21:24–07:22:04 UTC); CI elapsed time, not engineering labor.

Existing build output still includes a missing source map warning for the vendored OAuth artifact. This did not fail the build and was not in scope.

## Final diff and governance

- Final test blob: `5b07f4ec683a3852616a04467ee3012bffd03bbd`.
- Compare from parent SHA `ce3f8f6cece8f8a4d77c6615503c2566fb93fd78`: one commit ahead / zero behind; one file changed.
- PR #248 remains OPEN / DRAFT / UNMERGED and mergeable at final read-back.
- Formal reviews: 0; review threads: 0.
- Active branch ruleset 26550182 remains in force on canonical `Основной`; approving review count is configured as 0, but that does not waive project independent-review acceptance.
- No secrets read, provider calls, dispatch, merge, deployment or production mutation occurred.

## Residual blockers

1. Independent final-SHA security review remains NOT RUN.
2. MediaHub Gemini controller's fixed `review` task does not accept Cloud Pool PR #248, so no Gemini dispatch is permitted for this target.
3. Issue #239 remains open until the topology/ingress, positive same-origin authenticated Agent transport, complete response-header coverage and independent review requirements are all satisfied.
4. Full Contour A acceptance remains blocked by UI/executor/routing/state/quota/audit/isolation and independent qualification evidence.
5. Claude Code server 3 remains NOT VERIFIED; Cloudflare billing/Browser Run quota remains NOT VERIFIED from earlier passes.

## Metrics

- Files changed in this pass: 1.
- Third-party dependencies added: 0.
- Runtime tests: 25 passed, 0 failed.
- Contract tests: 42 passed, 0 failed.
- Exact-head CI: 1 SUCCESS.
- Reviews: 0; independent reviewer: NOT RUN.
- Gemini child runs: 0.
- Secret values read: 0.
- Merge/deploy: 0.
- Engineering time: not instrumented; no estimate presented.
- New runtime defects confirmed: 0.

## Next bounded step

Obtain independent security review of PR #248 at exact SHA `c0d5c67b0041b7cdc57d1208968ee70da046e310` through an approved independent reviewer or a valid explicitly authorized review path. Resolve findings, re-run exact-head CI after code changes, and continue the remaining Issue #239 and Contour A qualification gates. Keep both PR #248 and parent PR #243 draft and unmerged until all required gates pass.

## Canonical MediaHub map

https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
