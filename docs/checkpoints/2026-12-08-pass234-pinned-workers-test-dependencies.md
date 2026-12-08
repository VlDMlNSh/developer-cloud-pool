# Pass 234 checkpoint — committed Workers test dependencies verified

Date: 2026-12-08  
Status: **Pinned dependency graph and Workers runtime suite VERIFIED in exact-head CI. Contour A NOT ACCEPTED.**

## Refs
- Canonical `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd` (unchanged).
- PR #236 HEAD/base to canonical: `c58131a5816cda78bb49a8f8dad090f8394464c8`, OPEN/DRAFT/UNMERGED.
- PR #240 final HEAD: `7522ca20745d35d406827ea600e16083ed96ab68`, OPEN/DRAFT/UNMERGED, stacked on PR #236.
- PR #238 docs branch current HEAD: `7b9bf5f16c12b2b9c84a02b5901ecb624bab9157`, OPEN/DRAFT/UNMERGED.

## Changes committed in PR #240
- Exact devDependencies: Vitest `4.1.12`, `@cloudflare/vitest-plugin` `1.10.3`, `@modelcontextprotocol/client` `2.4.0`, `@babel/core` `8.1.5`.
- Script `test:runtime` committed.
- npm lockfile v3 includes 323 package entries and direct test dependencies.
- Workflow uses committed lockfile with `npm ci --legacy-peer-deps`; no temporary installs or runtime generation; top-level workflow permission stays `contents: read`.

## Exact-head proof
[Jarvis Cloud Core run #48002508009](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48002508009) — SUCCESS on PR #240 HEAD `7522ca20745d35d406827ea600e16083ed96ab68`.
- npm clean install: PASS.
- Production audit: 0 vulnerabilities.
- Full dependency audit: 0 vulnerabilities, including all test tooling.
- Wrangler types, 5/5 Workers runtime tests, 33/33 Node tests, Oxlint 0 warnings/errors, TypeScript and Worker/client production builds: PASS.
- No deploy executed.

## Important implementation detail
Lockfile creation used npm `--legacy-peer-deps`; CI must keep `npm ci --legacy-peer-deps`. Trial with plain `npm ci` failed due missing optional/peer lock entries for Rolldown/OXC. The final workflow uses the matching flag and passed on exact final HEAD. Vitest 4.1.0 produced two moderate advisories; updated to 4.1.12 and full audit is now clean.

## Governance and remaining blocks
- PR #240 has no submitted reviews. Independent security/provenance review NOT RUN / NOT VERIFIED.
- Issue #239 remains OPEN.
- Ruleset `26550182` active on `Основной`; PR required, deletion/non-fast-forward prohibited, review thread resolution required, no bypass. Approval count 0, but independent review remains project DoD.
- Worker HTTP route/auth/Origin/headers/redirect/WebSocket integration, external API mocks and Browser E2E remain outstanding.
- SentinelX: 0 connected hosts; one Mac mini offline; two disabled. Claude Code NOT RUN. Gemini Agents 1–4 NOT RUN; no controller dispatch. Qualified executors 0.
- No secrets read, model/provider requests, deployment, merge or production mutation.

Contour A: NOT ACCEPTED. Contour B: BLOCKED.

## Next
Add Worker request-level integration tests covering OAuth route/auth/Origin/headers/redirect/WebSocket; mock GitHub external requests and Workers AI; rerun clean CI. Obtain independent security/provenance review on final SHA.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
