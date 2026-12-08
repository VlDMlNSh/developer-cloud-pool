# Pass 229 — OAuth edge-identity test correction and exact-head CI

Date: 2026-12-07  
Status: **VERIFIED** for the test-source correction, GitHub exact-head CI and current repository/runtime inventory. Workers/DO integration qualification remains **NOT RUN**; Contour A remains **NOT ACCEPTED**.

## Target and scope

- Canonical base: `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- PR #236 target before this pass: `0074e2a85df7698892b00003a68f129367ca2aef`.
- Final code SHA after this pass: `c58131a5816cda78bb49a8f8dad090f8394464c8`.
- Branch: `docs/pass214-cloud-pool-runtime-secrets-audit-2026-12-07`.
- Scope: inspect OAuth edge-identity regression tests, correct one test that did not actually exercise control bytes, run exact-head CI, and refresh docs.
- No auth implementation changes, dependency changes, lockfile changes, cloud resource changes, secrets, provider calls, dispatch, deployment, production mutation or merge.

## Finding and fix

Static review found a false-positive test case in `cloudflare/jarvis-core/tests/oauth-start-rate-limit.test.mjs`.

The test labelled “control bytes in the edge identity are rejected” previously used JavaScript literals containing doubled backslashes (for example `"\\t"` in source), so its runtime values were the two printable characters backslash + `t`, not an actual tab byte. The same issue applied to the NUL and unit-separator cases. The implementation rejected those strings, but the intended control-byte branch was not actually exercised.

Corrected the test to use JavaScript escape literals for actual tab, NUL and unit separator, and added an explicit code-point assertion `[9, 0, 31]` before invoking `getTrustedCloudflareClientIp`. No production code was changed.

- Updated test file blob: `5a30683309f234bf6b17790df228e3383e31f105`.
- The corrected source was read back from GitHub and inspected.

## TDD / CI evidence

This was a test-quality correction, not a production behavior change. The new assertion checks that the test inputs are actual control code points, so the test cannot silently regress to escaped printable strings.

Exact final SHA CI:
- [Jarvis Cloud Core run #47867725627](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47867725627) — SUCCESS. The exact-head job completed:
  - `npm ci` — success.
  - Production dependency audit — 0 vulnerabilities.
  - Full dependency audit — 0 vulnerabilities.
  - Wrangler binding type generation — success.
  - Node test suite — 33/33 pass.
  - Oxlint — 0 warnings / 0 errors.
  - TypeScript — success.
  - Worker and client production builds — success (no deploy).
- [Pool Contract Validation run #47867725636](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47867725636) — SUCCESS; dispatch-disabled assertion, workflow YAML parsing and pool contract validation passed.

Non-blocking diagnostics remain: transitive Node deprecation warnings for `punycode` and `url.parse()`; Vite/Rolldown reports a client output chunk size warning. These are follow-up optimization items, not CI failures.

## Reconciled test-runner / lockfile state

- Important correction to Pass 228 interpretation: `cloudflare/jarvis-core/package-lock.json` already exists on PR #236 (lockfileVersion 3, 167 KB source payload) and is consistent with the existing package manifest. The existing CI proves `npm ci` works against that lockfile.
- What is absent is Vitest and `@cloudflare/vitest-plugin` from both the package manifest and lockfile. Therefore the next dependency task is to add the candidate test dependencies and regenerate/verify the lockfile, not create the initial lockfile from scratch.
- Existing PR workflow uses GitHub-hosted Ubuntu, Node 22, `permissions: contents: read`, and checkout `persist-credentials: false`. It safely ran the test correction on PR code without secrets or write credentials.
- No Workers Vitest/Miniflare integration suite was added or run in this pass. Existing Node tests do not qualify Durable Object SQLite persistence, concurrency, restart or alarm behavior.

## Current governance / runtime state

- Canonical `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- PR #236: OPEN / DRAFT / UNMERGED, final code SHA `c58131a5816cda78bb49a8f8dad090f8394464c8`.
- PR #238: OPEN / DRAFT / UNMERGED, docs branch pre-pass SHA `837435f63d3794cce136955200c286ed4a3784f8`.
- Issue #239: OPEN.
- PR #236 still has only the owner's preliminary COMMENT review on an older SHA; independent exact-head security review NOT RUN.
- Ruleset #26550182 remains active on canonical `Основной`: PR and resolved threads required; zero required approving reviews; no bypass.
- Cloudflare read-only inventory last verified: Pages project exists; Worker scripts 0; Durable Object namespaces 0; preview D1 exists. Hosted Jarvis Worker/AuthStore runtime NOT DEPLOYED.
- SentinelX: 0 operational hosts; Mac mini offline; `mh-dev-01` and `mh-dev-02` disabled. Claude Code NOT RUN. Gemini controller dispatch NOT RUN.
- No secret values were read or changed. No provider/model requests, dispatches, resource mutations, deployment, merge or production action.

## Metrics and disposition

- Exact-head application CI: 2 successful workflows on `c58131a5816cda78bb49a8f8dad090f8394464c8`.
- Node tests: 33/33 pass.
- npm audit: 0 vulnerabilities (production and full dependency audit).
- Lint: 0 warnings / 0 errors; TypeScript and builds pass.
- Workers/DO integration tests: NOT RUN.
- Hosted Worker / Durable Object namespace counts: 0 / 0.
- Qualified executors: 0.
- Engineering elapsed time: NOT MEASURED; runtime throughput, queue latency, recovery and quota consumption NOT MEASURED.
- Critical path: add Workers Vitest dependencies with a reproducible lockfile update; add offline Worker/DO integration suite; obtain independent security review of final code SHA; only then evaluate protected preview deployment.
- **Contour A: NOT ACCEPTED. Contour B: BLOCKED.**

## Next bounded step

Add `vitest` and `@cloudflare/vitest-plugin` as dev dependencies using a reproducible lockfile generation path. Keep the existing Node suite. Add isolated tests for Worker route behavior, Cloudflare edge identity, per-client/global OAuth limits, concurrency, SQLite persistence/restart, explicit DO alarm execution, fail-closed routing, security headers and WebSocket pass-through. Mock Workers AI and outbound fetch; keep `remoteBindings:false`; run RED/GREEN and exact-head CI. Do not deploy or merge.

## Evidence

- [PR #236](https://github.com/VlDMlNSh/developer-cloud-pool/pull/236)
- [PR #238](https://github.com/VlDMlNSh/developer-cloud-pool/pull/238)
- [Issue #239](https://github.com/VlDMlNSh/developer-cloud-pool/issues/239)
- [Jarvis CI #47867725627](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47867725627)
- [Pool Contract CI #47867725636](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47867725636)
- [Canonical MediaHub map — Contour B remains blocked](https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md)
