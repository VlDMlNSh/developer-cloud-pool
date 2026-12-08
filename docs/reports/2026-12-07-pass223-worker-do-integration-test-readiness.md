# Pass 223 — Cloudflare Worker / Durable Object integration-test readiness

Date: 2026-12-07  
Status: **VERIFIED (repository-state and test-strategy audit); runtime integration tests NOT RUN**  
Scope: one bounded Reuse First and test-harness compatibility assessment for Jarvis Cloud Core. No application source, dependency, lockfile, workflow, Cloudflare resource, secret, or production changes.

## 1. Target and repository state

- Cloud Pool canonical branch `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- PR #236 code branch `docs/pass214-cloud-pool-runtime-secrets-audit-2026-12-07`: `0074e2a85df7698892b00003a68f129367ca2aef`; OPEN / DRAFT / UNMERGED.
- PR #238 documentation branch `docs/next-2026-12-07-cloud-runtime-reconciliation`: `4f01e309b1ca62ff0ca8f27ba2f4b39f33475208` at pass start; OPEN / DRAFT / UNMERGED.
- Issue #239 remains OPEN. It tracks deterministic AuthStore/Worker behavior tests and independent exact-head security review.
- MediaHub `main`: `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`; Agent 4 PR #760 remains OPEN / DRAFT / UNMERGED. Contour B remains prohibited until Contour A acceptance.

## 2. Reuse First — decision

**REUSE** the maintained first-party Cloudflare Workers Vitest integration, `@cloudflare/vitest-plugin`, rather than introducing a generic Miniflare harness or continuing to grow source-pattern-only tests.

Official Cloudflare guidance, current at the audit date:
- Workers Vitest integration supports unit and integration testing inside the Workers runtime, with Durable Objects/SQLite simulation and per-test-file isolation: https://developers.cloudflare.com/workers/testing/vitest-integration/
- First-test guide specifies `@cloudflare/vitest-plugin` and Vitest `^4.1.0 || ^5.0.0`; Worker integration tests can call `exports.default.fetch()`: https://developers.cloudflare.com/workers/testing/vitest-integration/write-your-first-test/
- Durable Object testing guidance uses the same plugin and exposes DO bindings for deterministic tests: https://developers.cloudflare.com/durable-objects/examples/testing-with-durable-objects/
- Cloudflare now positions `@cloudflare/vitest-plugin` as replacement for legacy `@cloudflare/vitest-pool-workers`: https://developers.cloudflare.com/workers/testing/vitest-integration/migration-guides/migrate-to-vitest-plugin/

**ADAPT** to the existing repository rather than replacing its test suite:
- Keep existing Node `node:test` tests as the fast policy/unit layer.
- Add a separate Workers-runtime Vitest configuration and test directory for real Worker/DO behavior.
- Use the existing `wrangler.jsonc` as the binding/config source.
- Configure `remoteBindings: false`; stub/mock Workers AI and all outbound GitHub OAuth fetches. No Cloudflare credentials or live provider calls should be required.
- Do not use deprecated `@cloudflare/vitest-pool-workers` for a new integration.

**BUILD** only the project-specific test fixtures/assertions for AuthStore, OAuth routes, browser headers and alarm behavior. No bespoke Worker runtime emulator is warranted.

## 3. Compatibility findings and implementation gate

Observed at PR #236 HEAD:
- `package.json` has `@cloudflare/vite-plugin` (Vite build integration) but no `vitest` and no `@cloudflare/vitest-plugin`.
- `package-lock.json` has no corresponding test-runner dependencies.
- Existing `npm test` runs `node --test tests/*.test.mjs`.
- Existing `vite.config.ts` uses `agents()`, React, and `cloudflare()`; Wrangler config declares `ChatAgent`, `AuthStore`, SQLite DO migrations v1/v2, and Workers AI with `remote: true`.
- Node 22 is the CI runtime.

Therefore the official integration approach is architecturally appropriate, but dependency/peer compatibility and the resulting lockfile have **not** been proven in this pass. The GitHub-only editing path cannot safely produce and verify a reproducible npm lockfile or execute the local RED/GREEN cycle. No speculative package versions or hand-edited lockfile were committed. Implementation is intentionally deferred until a controlled npm install/lockfile generation and exact CI can verify the chosen versions.

## 4. Required integration coverage for the next code pass

1. **Worker ingress / client identity:** request with a trusted CF edge identity; missing/malformed/multi-valued identity returns 503; no fallback to X-Forwarded-For/X-Real-IP/True-Client-IP.
2. **AuthStore per-client limit:** ten allowed attempts in a rolling ten-minute window; eleventh denied; correct Retry-After; separate client unaffected.
3. **Global bound and concurrency:** global 50-attempt bound across clients; parallel requests cannot overshoot due to DO turn serialization.
4. **SQLite persistence/restart:** event and HMAC-key persistence across DO instance recreation; no raw IP persistence; inspect stored rows only in test harness.
5. **Alarm expiry:** advance virtual time, invoke DO alarm deterministically, confirm expired rows pruned and new attempts accepted. No wall-clock sleeps.
6. **Fail-closed route behavior:** missing identity and missing OAuth config fail closed; no outbound GitHub token/profile calls in tests.
7. **Security headers and assets:** assert CSP/frame-ancestors, HSTS only on HTTPS, nosniff, Referrer-Policy, Permissions-Policy on HTML/static, redirects, JSON errors and 429. Confirm Agent WebSocket upgrade is not broken by header wrapper.
8. **Existing OAuth invariants:** one-use state under replay/concurrent callback, session expiry/revocation/capacity, Origin checks and exact owner gate.

All tests must use synthetic identities and mocked network boundaries. Local Miniflare/workerd is a test runtime, not a security sandbox for untrusted code; execute only repository-controlled test fixtures in the trusted CI environment.

## 5. Existing exact-head evidence (PR #236)

- Jarvis Cloud Core run [47775415098](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47775415098), job `146481398358`: SUCCESS on `0074e2a85df7698892b00003a68f129367ca2aef`. Previous pass records 33/33 Node tests, full and production audit zero vulnerabilities, Oxlint clean, TypeScript and Worker/client production builds successful.
- Pool Contract Validation run [47775415104](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47775415104), job `146481398445`: SUCCESS; dispatch remains disabled and workflow contract validation passed.
- These checks do **not** qualify the Durable Object/Worker integration behaviors listed above.
- PR #236 has one formal review submission, by repository owner, state COMMENTED, explicitly preliminary and not an independent approval. PR #238 has zero formal reviews.
- PR #238 exact-head Actions run list is empty; commit status is pending / NOT VERIFIED.

## 6. Governance and safety

- Active ruleset #26550182 applies to `refs/heads/Основной`, requires PR and resolved review threads, prevents deletion/non-fast-forward; required approving review count is zero. Project governance still requires a separate independent security reviewer before qualification/merge.
- No secrets or secret values read. No credentials changed. No provider/model requests, dispatches, deploys, resource mutations, merges or production actions.
- Cloudflare runtime remains unqualified; no claim of hosted Worker/DO execution is made.
- Gemini/Claude executors NOT RUN; no agent run IDs.
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.

## 7. Metrics and next step

- Engineering elapsed time: NOT MEASURED.
- Executor count qualified: 0.
- Hosted runtime / throughput / queue latency / recovery / quota utilization: NOT MEASURED.
- Defects: no new defect asserted; runtime integration evidence remains a qualification gap.
- Next bounded pass: introduce a separate Workers Vitest integration harness using a reproducibly generated lockfile; run RED then GREEN tests for AuthStore and the OAuth start route; keep remote bindings and external network mocked; run exact-head CI. Do not deploy or configure OAuth credentials.


## 8. Final read-back — cloud and cross-project inventory

- Cloudflare read-only inventory: Pages project `developer-cloud-pool`, production branch `Основной`; Worker scripts: 0; Durable Object namespaces: 0. This confirms there is no deployed Jarvis Worker/AuthStore runtime in the observed account inventory. Pages project existence alone is not a running cloud pool.
- MediaHub `main` remains `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`; Agent 4 PR #760 HEAD `56bfc1b9ef324e100b4b9bd6d770d0247e8301ed`, OPEN / DRAFT / UNMERGED; canonical controller source still contains only Agent 1–3 roles. Agent 4 not qualified or dispatched.
- Final docs branch read-back after this report/checkpoint/Context Window update: PR #238 HEAD `f826527b2aed6830f6487ea368e0c72890614572`; report, checkpoint and Context Window all read back successfully. Exact-head CI for this new docs SHA: NOT RUN / NOT VERIFIED at the time of this pass.
