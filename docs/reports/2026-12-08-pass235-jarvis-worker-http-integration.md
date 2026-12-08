# Pass 235 — Jarvis Worker HTTP integration tests

Date: 2026-12-08  
Status: **HTTP RUNTIME TESTS VERIFIED / SECURITY REVIEW NOT RUN / CONTOUR A NOT ACCEPTED**

## Frozen target and scope

- Canonical Cloud Pool branch: `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd` (unchanged).
- Jarvis implementation PR #236: `c58131a5816cda78bb49a8f8dad090f8394464c8`.
- Workers runtime foundation PR #240: `7522ca20745d35d406827ea600e16083ed96ab68`.
- Pass 235 branch: `feat/pass235-worker-http-integration`.
- Pass 235 final HEAD: `bc5b79274234cb9e7ff495cb5149519f9a617f5c`.
- Draft PR #241 targets PR #240 branch directly; it does not target or modify the canonical default branch.

One bounded slice was selected: exercise the Jarvis HTTP fetch handler under local `workerd`, closing the test gap between direct Durable Object tests and actual Worker route behavior.

## Reuse First

Reused the already-pinned first-party `@cloudflare/vitest-plugin@1.10.3` + Vitest 4.1.12 integration from PR #240. No new packages or lockfile changes were introduced. The test runtime uses local Miniflare/workerd, the existing SQLite-backed AuthStore class, `remoteBindings: false`, and an explicit synthetic service binding for ASSETS.

Cloudflare's current guidance recommends the Workers Vitest integration for Worker/Pages unit and integration testing, exposes `env` and the main Worker handler to test code, and supports synthetic Miniflare service bindings:
- https://developers.cloudflare.com/workers/testing/vitest-integration/
- https://developers.cloudflare.com/workers/testing/vitest-integration/configuration/
- https://developers.cloudflare.com/workers/testing/vitest-integration/test-apis/

## Changes

1. Added `cloudflare/jarvis-core/runtime-tests/worker-http.test.ts` (blob `f48ac6534432a08855f271bc40465bbf4cf9bf9b`): ten request-level cases covering unauthenticated owner redirect, refusal to trust X-Forwarded-For, OAuth initiation/PKCE cookie, per-client rate limit through Worker fetch, authenticated static asset binding, protected API route, Agent Origin enforcement, logout CSRF, method restrictions, and invalid OAuth callback.
2. Updated `cloudflare/jarvis-core/vitest.runtime.config.ts` (blob `88f14dfb5bc2d3077037ab8672b01c00d0932cbb`) with synthetic-only OAuth environment values and a local ASSETS test service binding. Wrangler config and local `.dev.vars/.env` are not loaded.
3. No production source, schema, package manifest, lockfile, workflow permissions, canonical branch or Cloudflare resources were modified.

## Exact-head CI evidence

PR #241 exact HEAD: `bc5b79274234cb9e7ff495cb5149519f9a617f5c`.

- Jarvis Cloud Core Actions run [48004811736](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48004811736): **COMPLETED / SUCCESS**.
- Workers runtime suite: 2 files, 15/15 passed; new HTTP suite 10/10, existing AuthStore suite 5/5; reported Vitest duration 9.20 seconds.
- Existing Node suite: 33/33 passed.
- `npm ci --legacy-peer-deps`: passed; 231 packages audited.
- Production dependency audit: 0 vulnerabilities.
- Complete dependency audit: 0 advisories across info/low/moderate/high/critical.
- Contract tests, Wrangler binding type generation, Oxlint, TypeScript `tsc --noEmit`, and Vite 8.4.1 Worker/client production builds: **PASS**.
- No deployment step ran. Run job ID: `147268369891`.

PR #241 contains 2 changed files, 215 additions and 1 deletion. No formal review submissions exist on PR #241.

## Verification boundary and residual risks

The HTTP handler and its gates were exercised in local workerd with a synthetic session, synthetic OAuth configuration and local ASSETS service binding. The tests do **not** establish:
- successful live GitHub OAuth authorization-code exchange or production callback configuration;
- browser rendering against the real Vite-built asset graph, mobile/desktop E2E or hosted WebSocket upgrade behavior;
- a deployed Jarvis Worker/AuthStore Durable Object, hosted persistence/recovery, quota or Workers AI availability;
- task admission, task execution, model routing, durable queue/lease recovery or qualified executors;
- independent security/provenance acceptance.

No real OAuth credential or secret was read or embedded. No OAuth token exchange, GitHub API request, AI inference, provider request, workflow dispatch, deployment, merge or production mutation was performed. No external network service was required by the test cases.

Non-blocking CI diagnostics included an existing Node `url.parse()` deprecation warning and the Vite/Rolldown large-chunk advisory. They did not fail this run.

## Disposition and next step

- PR #241: **OPEN / DRAFT / CI VERIFIED / INDEPENDENT REVIEW NOT RUN**.
- PR #240 and PR #236: remain OPEN / DRAFT / UNMERGED.
- Issue #239: remains OPEN.
- Contour A: **NOT ACCEPTED**. Contour B: **BLOCKED**.

Next: obtain an independent security/provenance review of the exact PR #241 stack (including its PR #236 auth implementation), then add browser E2E against the built asset graph and qualify the hosted OAuth/Worker/DO path without enabling dispatch. Do not merge or deploy based on this test pass alone.

Evidence:
- PR #241: https://github.com/VlDMlNSh/developer-cloud-pool/pull/241
- PR #240: https://github.com/VlDMlNSh/developer-cloud-pool/pull/240
- PR #236: https://github.com/VlDMlNSh/developer-cloud-pool/pull/236
- Issue #239: https://github.com/VlDMlNSh/developer-cloud-pool/issues/239
- Context Window: ../context/GITHUB-CONTEXT-WINDOW.md
