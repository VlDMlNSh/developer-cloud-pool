# Pass 234 — Workers runtime dependencies pinned and lockfile qualified

Date: 2026-12-08  
Status: **Committed dependency graph and exact-head CI VERIFIED. Contour A NOT ACCEPTED.**

## Scope and target
- Canonical `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd` (unchanged).
- PR #236 base/implementation HEAD: `c58131a5816cda78bb49a8f8dad090f8394464c8`.
- PR #240 final HEAD: `7522ca20745d35d406827ea600e16083ed96ab68`.
- Exact-head CI: [run #48002508009](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48002508009), check-run `147260791909`, SUCCESS.
- PR #240 stays OPEN / DRAFT / UNMERGED, stacked on PR #236. No deployment, merge, production mutation, secret read, provider/model request, or external runtime side effect.

## Reuse First
Selected Cloudflare's first-party `@cloudflare/vitest-plugin` with local `workerd`/Miniflare instead of a bespoke test harness. Test environment disables remote bindings, avoids loading Wrangler local env/secret files, and enables SQLite for AuthStore Durable Object.

Official references:
- https://developers.cloudflare.com/workers/testing/vitest-integration/
- https://developers.cloudflare.com/workers/testing/vitest-integration/test-apis/
- https://developers.cloudflare.com/workers/testing/vitest-integration/configuration/

## Committed dependency graph
Exact devDependency pins in `cloudflare/jarvis-core/package.json`:
- `vitest` 4.1.12
- `@cloudflare/vitest-plugin` 1.10.3
- `@modelcontextprotocol/client` 2.4.0
- `@babel/core` 8.1.5

Added `test:runtime` script and committed npm lockfile v3. Final CI uses `npm ci --legacy-peer-deps`, consistently with the lock-generation peer-resolution mode. A plain `npm ci` without this mode was tested and failed with missing optional Rolldown peer nodes; the explicit flag is retained as a reproducible installation requirement.

The final workflow is read-only (`contents: read`) and no longer contains temporary `npm install --no-save`, per-run dependency generation, artifact upload/download, dependency persistence or workflow write permissions.

Final PR #240 changed files (6):
1. `.github/workflows/jarvis-cloud-core.yml`
2. `cloudflare/jarvis-core/package.json`
3. `cloudflare/jarvis-core/package-lock.json`
4. `cloudflare/jarvis-core/runtime-tests/auth-store.test.ts`
5. `cloudflare/jarvis-core/tsconfig.json`
6. `cloudflare/jarvis-core/vitest.runtime.config.ts`

## Exact-head evidence
[Run #48002508009](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48002508009) on exact PR #240 HEAD `7522ca20745d35d406827ea600e16083ed96ab68` — SUCCESS:
- `npm ci --legacy-peer-deps`: success; 230 packages added, 231 packages audited.
- Production dependency audit: 0 vulnerabilities.
- Complete runtime-test dependency audit: 0 info / low / moderate / high / critical / total.
- Workers runtime: 5/5 passed in local workerd.
- Existing Node tests: 33/33 passed.
- Contract tests and Wrangler binding type generation: passed.
- Oxlint: 0 warnings / 0 errors; TypeScript: passed.
- Vite 8.4.1 Worker and client production builds: both passed.
- No deploy step executed.

The previous Vitest 4.1.0 resolution had two moderate advisories; upgrading to 4.1.12 removed them. The final complete-tree audit is zero.

Non-blocking diagnostics include a missing source map for the vendored OAuth module and existing Node deprecation notices.

## Remaining qualification gaps
The runtime suite is still AuthStore-focused. The following remain NOT RUN / NOT VERIFIED:
- Worker HTTP integration tests for request admission, auth/session guard, Origin policy, CSP/security headers, redirects/errors and WebSocket upgrade behavior against the actual Worker entrypoint.
- Built-asset CSP compatibility and phone/desktop browser E2E.
- Hosted Cloudflare Worker/DO deployment, remote persistence/recovery, and real Workers AI entitlement/quota. A local `workerd` pass does not prove a hosted runtime.
- Full Cloud Pool task admission/scheduler/claim/lease/recovery, executor isolation/capabilities, model-routing/quota enforcement and audit trail.
- Independent security/architecture review on final exact implementation SHA.
- Live OAuth configuration and OAuth App callback verification.

## Governance and executors
- PR #236: OPEN / DRAFT / UNMERGED, HEAD `c58131a5816cda78bb49a8f8dad090f8394464c8`.
- PR #240: OPEN / DRAFT / UNMERGED, HEAD `7522ca20745d35d406827ea600e16083ed96ab68`, base `c58131a5816cda78bb49a8f8dad090f8394464c8`.
- PR #238: OPEN / DRAFT / UNMERGED, docs HEAD `05549e7329008cdeb5c1fa2a7ce994a6397aadde`.
- Issue #239: OPEN.
- PR #240 independent reviews: none. Exact-final-SHA security review remains outstanding.
- Ruleset #26550182 remains active on `Основной`; PR and review-thread resolution required, configured approval count is zero. Project-level independent review requirement still applies.
- SentinelX: 0 online hosts; one enrolled Mac mini offline; two hosts disabled. Claude Code NOT RUN. Gemini Agents 1–4 NOT RUN; the expected `.github/workflows/gemini-batch-dispatch-controller.yml` was not found at canonical `Основной` SHA `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd` (404), so no dispatch occurred. Qualified executors 0.

No secrets read; no model/provider call; no deployment; no merge; no production mutation.

## Metrics
| Metric | Result |
|---|---:|
| Runtime Workers tests | 5/5 |
| Existing Node tests | 33/33 |
| Full dependency advisories | 0 |
| Production dependency advisories | 0 |
| Final exact-head CI | 1 SUCCESS |
| PR #240 changed files | 6 |
| PR metadata additions / deletions | 628 / 369 |
| Qualified executors | 0 |
| Actual engineering time | NOT MEASURED |
| Queue / throughput / recovery / quota | NOT MEASURED |

## Next bounded step
Add deterministic Worker HTTP integration tests with synthetic/no-network GitHub and Workers AI bindings; exercise auth, Origin, security headers, redirects/errors and WebSocket passthrough. Then obtain independent security review on the final exact SHA and protected browser E2E. Do not merge or deploy before these gates and the broader Cloud Pool acceptance criteria are met.

**Contour A: NOT ACCEPTED. Contour B: BLOCKED.**

Canonical MediaHub map (Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
