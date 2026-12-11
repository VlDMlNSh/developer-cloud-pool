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
