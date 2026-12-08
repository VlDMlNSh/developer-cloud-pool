# Pass 234 — Pin Workers runtime test dependencies and verify committed lockfile

Date: 2026-12-08  
Status: **Dependency integration VERIFIED in exact-head GitHub Actions; overall Contour A NOT ACCEPTED.**

## Target, scope and invariants

- Canonical Cloud Pool branch `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd` (unchanged).
- Implementation/base PR #236 HEAD: `c58131a5816cda78bb49a8f8dad090f8394464c8`.
- PR #240 final Pass 234 HEAD: `7522ca20745d35d406827ea600e16083ed96ab68`.
- PR #240 remains OPEN / DRAFT / UNMERGED, stacked on PR #236.
- Bounded scope: make the Workers runtime test toolchain reproducible, audit the full dependency tree, and verify clean CI using only the committed package manifest and lockfile.
- No merge, deployment, production mutation, secret read, provider/model request, or external agent dispatch.

## Reuse First

Retained Cloudflare's first-party `@cloudflare/vitest-plugin` and local `workerd` runtime instead of building a custom Worker/DO harness. The suite disables remote bindings, uses synthetic Miniflare bindings, avoids loading Wrangler configuration or local `.dev.vars/.env`, and explicitly configures SQLite for AuthStore.

## Dependency changes committed in PR #240

The package manifest and lockfile are now committed to the PR:
- `vitest`: exact `4.1.12` (4.1.0 was replaced after the full audit identified two moderate advisories).
- `@cloudflare/vitest-plugin`: exact `1.10.3`.
- `@modelcontextprotocol/client`: exact `2.4.0`.
- `@babel/core`: exact `8.1.5`.
- Added npm script `test:runtime`: `vitest run --config vitest.runtime.config.ts`.
- Committed npm lockfile v3 with all direct and transitive dependencies.

The lockfile is generated using npm's legacy peer dependency resolution to preserve the established Vite/React/Babel peer graph. The workflow explicitly runs `npm ci --legacy-peer-deps`; it no longer generates package files temporarily, installs tests with `--no-save`, or writes dependency files back into the branch. Top-level Actions permission remains read-only (`contents: read`).

## Exact-head verification

- [Jarvis Cloud Core Actions run #48002508009](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48002508009): **SUCCESS** on exact PR #240 HEAD `7522ca20745d35d406827ea600e16083ed96ab68`.
- `npm ci --legacy-peer-deps`: passed from committed package.json/package-lock.json.
- Production dependency audit: 0 vulnerabilities.
- Complete dependency audit including Workers test tooling: **0 total vulnerabilities** (0 info, low, moderate, high or critical).
- Wrangler Cloudflare binding type generation: passed.
- Workers runtime integration: **5/5 passed** in local workerd.
- Existing Node contract tests: **33/33 passed**.
- Oxlint: 0 warnings / 0 errors.
- TypeScript: passed.
- Vite 8.4.1 production Worker and client builds: passed.
- No deploy step executed.

## Corrective findings

1. Full audit of the earlier Vitest 4.1.0 graph found two moderate advisories in Vitest/`@vitest/mocker`, with fix available in 4.1.12. The dependency pin and committed lockfile now use 4.1.12; the subsequent full audit is clean.
2. Lockfile was produced using `--legacy-peer-deps`. A trial `npm ci` without this setting failed because npm expected additional peer packages (Rolldown/OXC). Final workflow retains `npm ci --legacy-peer-deps` and passed on the exact current SHA. Do not remove the flag without regenerating the lockfile under a matching npm configuration and proving a clean install.
3. Intermediate workflow-only runs were superseded while the PR head advanced. They are not the qualification result; the authoritative run for this pass is #48002508009 on `7522ca2…`.

## Governance and remaining gaps

- PR #236: OPEN / DRAFT / UNMERGED, HEAD `c58131a5816cda78bb49a8f8dad090f8394464c8`, base canonical `Основной`.
- PR #240: OPEN / DRAFT / UNMERGED, HEAD `7522ca20745d35d406827ea600e16083ed96ab68`, base PR #236's implementation branch at exact SHA `c58131a5816cda78bb49a8f8dad090f8394464c8`.
- PR #238: OPEN / DRAFT / UNMERGED, current docs branch HEAD `7b9bf5f16c12b2b9c84a02b5901ecb624bab9157`.
- Issue #239: OPEN.
- Active branch ruleset `26550182` protects `Основной`: PR required, deletion and non-fast-forward prohibited, review-thread resolution required, no bypass actor. Required approval count is configured as 0; independent security review is still required by project DoD.
- PR #240 has no submitted reviews. Independent security/provenance review remains NOT RUN / NOT VERIFIED.
- Worker HTTP request-level coverage for routes, auth, Origin policy, headers, redirects and WebSocket pass-through remains outstanding; five current tests exercise AuthStore Durable Object behavior only.
- Browser/mobile UI E2E, hosted Cloudflare deployment/DO persistence, task admission/scheduler/leases/recovery, executor routing, quota/isolation enforcement, state/audit end-to-end are not established by this pass.
- SentinelX: 0 connected hosts; one enrolled Mac mini offline; two hosts disabled. No confirmed online server 3; Claude Code NOT RUN.
- Gemini Agents 1–4 NOT RUN; the expected `.github/workflows/gemini-batch-dispatch-controller.yml` was not found at canonical ref `Основной` (`8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`, GitHub returned 404), so no dispatch occurred. Qualified executors: 0.
- No secrets read, provider/model requests, merge, deployment, production mutation or physical host action.

**Contour A: NOT ACCEPTED. Contour B: BLOCKED.** Keep PRs Draft. This runtime-test dependency result is a verified testing foundation, not evidence that the full Cloud Development Pool is operational or accepted.

## Metrics

- Runtime integration tests: 5/5.
- Existing Node tests: 33/33.
- Audited dependencies: 323 lockfile package entries.
- Full audit advisories: 0.
- PR #240 changed files: 6; additions: 628; deletions: 369 (GitHub PR summary at read-back).
- Exact final CI checks: 1 successful verify check on final SHA.
- Active engineering time and total elapsed work time: NOT MEASURED.
- Throughput, queue depth, recovery rate, quota usage: NOT MEASURED.
- Qualified executors: 0.

## Next bounded step

Add Worker request-level integration coverage for OAuth start/callback, trusted Cloudflare client identity, Origin enforcement, secure response headers, redirect behavior, error responses and WebSocket upgrade pass-through; mock external GitHub OAuth/API and Workers AI bindings. Run it against the committed lockfile and exact PR SHA. Then obtain an independent security/provenance review on the final SHA before considering PR readiness.

Canonical MediaHub map (Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
