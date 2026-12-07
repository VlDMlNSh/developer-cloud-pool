# Pass 233 — Workers runtime CI success and dependency qualification gap

Date: 2026-12-07  
Status: **Workers AuthStore runtime tests VERIFIED in CI; dependency graph and full Contour A NOT QUALIFIED.**

## Target and scope

- Canonical branch `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd` (unchanged).
- Implementation base: PR #236 HEAD `c58131a5816cda78bb49a8f8dad090f8394464c8`.
- PR #240 final Pass 233 HEAD: `a99fd5d8074d11a9164ef0fc48f3f400ce9954e6`.
- PR #240 merge-result SHA tested by Actions: `7e699d46c5c1f9a9de90aedaa08a3267cf6ed197`.
- Bounded scope: make the staged Workers runtime suite execute, typecheck, and build in GitHub Actions. No deploy, merge, production mutation, secret access, model/provider request, or external side effect.

## Reuse First

Selected Cloudflare's first-party `@cloudflare/vitest-plugin` rather than a custom harness. Official integration uses local `workerd`/Miniflare and exposes Durable Object runtime test APIs. Test config disables remote bindings, avoids loading Wrangler config and local `.dev.vars`/`.env`, and uses SQLite-backed AuthStore. References:
- https://developers.cloudflare.com/workers/testing/vitest-integration/
- https://developers.cloudflare.com/workers/testing/vitest-integration/test-apis/
- https://developers.cloudflare.com/workers/testing/vitest-integration/write-your-first-test/
- https://developers.cloudflare.com/workers/testing/vitest-integration/configuration/

## Changes in PR #240

Four files, 156 additions / 1 deletion:
- `cloudflare/jarvis-core/vitest.runtime.config.ts`: local Workers runtime, no remote bindings, no Wrangler/env secret ingestion, AuthStore SQLite.
- `cloudflare/jarvis-core/runtime-tests/auth-store.test.ts`: five runtime tests.
- `.github/workflows/jarvis-cloud-core.yml`: pinned ephemeral test tooling bootstrap and runtime suite execution before the existing Node suite.
- `cloudflare/jarvis-core/tsconfig.json`: `@cloudflare/vitest-plugin/types` ambient types.

The tests cover:
1. OAuth state persistence across DO isolate eviction and one-time consumption.
2. Concurrent replay: one winner among eight concurrent consume attempts.
3. Session capacity, lookup, revoke and expiry.
4. Per-client OAuth-start limit (ten accepted, eleventh denied).
5. DO alarm invocation and continuity of active rate-limit state.

## Exact-head evidence

- [Jarvis Cloud Core run #47909409501](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47909409501): **SUCCESS** on PR #240 HEAD `a99fd5d8074d11a9164ef0fc48f3f400ce9954e6`; job `146942485839`; merge-result `7e699d46c5c1f9a9de90aedaa08a3267cf6ed197`.
- Workers runtime: 1 file, **5/5 passed** (reported test duration 63 ms).
- Existing Node tests: **33/33 passed**.
- Contract tests: passed.
- Wrangler binding type generation: passed.
- Oxlint: 0 warnings / 0 errors.
- TypeScript: passed after adding plugin ambient types.
- Vite 8.4.1 production Worker and client builds: passed.
- No deploy step executed.

## Dependency and quality caveats

The runtime test tools remain ephemeral and are not declared in `package.json` or the committed `package-lock.json`. CI uses exact direct versions Vitest 4.1.0, `@cloudflare/vitest-plugin` 1.10.3, `@modelcontextprotocol/client` 2.4.0 and `@babel/core` 8.1.5 via `npm install --no-save --package-lock=false --legacy-peer-deps`.

**Dependency audit is NOT VERIFIED for the ephemeral test-tool graph.** The install summary reported two moderate vulnerabilities. A subsequent `npm audit` reported zero, but it operated against the unchanged committed lockfile, which does not include the ephemeral additions. Do not treat that zero as an audit of the runtime test toolchain. Next pass must add exact dependencies to the manifest, generate/commit a reproducible lockfile, run `npm ci`, and audit the complete resulting tree.

Other diagnostics: Vite warns about the 510.02 kB client JS chunk; sourcemap warnings for vendored OAuth and transitive packages; Node deprecation warnings for `punycode` and `url.parse()`. These did not fail this run.

Runtime scope remains limited to AuthStore DO behavior. Worker HTTP route/auth/origin/security-header/redirect/WebSocket integration, real browser E2E, hosted DO persistence, and independent security review remain NOT RUN / NOT VERIFIED.

## Governance and disposition

- PR #236: OPEN / DRAFT / UNMERGED, HEAD `c58131a5816cda78bb49a8f8dad090f8394464c8`.
- PR #240: OPEN / DRAFT / UNMERGED, HEAD `a99fd5d8074d11a9164ef0fc48f3f400ce9954e6`, stacked on PR #236.
- PR #238: OPEN / DRAFT / UNMERGED.
- Issue #239: OPEN; Pass 233 evidence comment `7494869364`.
- PR #240 evidence comment `7494870511`.
- Canonical `Основной` remains unchanged.
- SentinelX: 0 connected hosts; one enrolled Mac mini offline; two hosts disabled. Claude Code NOT RUN. Gemini Agents 1–4 NOT RUN; no controller dispatch.
- No secret values read, no model/provider calls, deployment, merge or production mutation.

**Contour A: NOT ACCEPTED. Contour B: BLOCKED.** Keep PRs Draft. Do not deploy or merge on this CI result alone.

## Metrics

- Runtime tests authored: 5; runtime tests passed: 5/5.
- Existing Node tests: 33/33.
- PR files changed: 4; additions: 156; deletions: 1.
- Exact CI run: 1 successful final run; three earlier diagnostic runs failed before final successful run.
- Engineering elapsed time and active time: NOT MEASURED.
- Throughput, queue depth, recovery rate, quota usage and qualified executor count: NOT MEASURED / 0 qualified executors.

## Next bounded step

Commit exact test dependencies and a regenerated lockfile without transient installs; run `npm ci`, full dependency audit, Workers runtime tests, existing Node tests, typecheck and production build. Then extend Worker HTTP integration coverage and obtain independent security review on the final exact SHA.

Canonical MediaHub map (Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
