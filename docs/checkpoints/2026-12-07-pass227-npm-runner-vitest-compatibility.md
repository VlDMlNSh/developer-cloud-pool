# Pass 227 checkpoint — npm runner and Vitest compatibility

Date: 2026-12-07  
Status: **VERIFIED** for runner feasibility and dependency peer metadata; **NOT RUN** for npm install, lockfile generation and Worker/DO integration tests.

## Refs and governance
- Cloud canonical `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- PR #236: `0074e2a85df7698892b00003a68f129367ca2aef`, OPEN / DRAFT / UNMERGED.
- PR #238 docs pre-pass HEAD: `7d7b796b3a25e25e0346e0cdcf3d03e321157afd`, OPEN / DRAFT / UNMERGED.
- Issue #239 OPEN; ruleset #26550182 active, PR/resolved threads required, approval count 0, no bypass.
- PR #236 has only owner-authored preliminary COMMENT review on an older SHA; independent review NOT RUN.

## Verified runner findings
- Repository is public. GitHub standard-hosted `ubuntu-24.04` runners are documented as free/unlimited for public repositories.
- PR #236's Jarvis workflow uses Node 22, `npm ci`, audits, type generation, tests, lint/typecheck and production build; workflow permissions `contents: read`, checkout `persist-credentials: false`.
- Canonical `runner-resource-probe.yml` is workflow_dispatch/read-only and does not install project dependencies. Current connector has no workflow-dispatch action.
- Local container: Node 22.16.0, npm 10.9.2, Git 2.47.3; no checkout, no cached Vitest packages; GitHub DNS resolution failed. npm install/lockfile generation/tests NOT RUN.

## Dependency compatibility verified from manifests/lockfile
- Current lockfile resolves Vite 8.4.1, Wrangler 4.171.0, `@cloudflare/vite-plugin` 1.72.1, `@types/node` 26.6.11.
- Candidate `@cloudflare/vitest-plugin@1.10.3` declares Vitest peer `^4.1.0 || ^5.0.0`.
- Candidate Vitest 5.0.5 supports Node `^22.12.0 || ^24.0.0 || >=26.0.0` and Vite peer `^6.4.0 || ^7.0.0 || ^8.0.0`.
- Pair is peer-compatible with current locked Vite/Node. This is metadata compatibility, NOT an npm install or runtime qualification.
- Keep existing Node `node:test`; add a separate Workers Vitest suite.

## Test harness constraints
- `cloudflareTest({ remoteBindings: false, wrangler: { configPath: "./wrangler.jsonc" } })`.
- Keep AI `remote: true`, mock `env.AI.run` and outbound `fetch()`; remoteBindings false does not block arbitrary network.
- Explicitly run Durable Object alarms with `runDurableObjectAlarm()`.
- Miniflare/workerd is not a hardened sandbox for untrusted code; use isolated ephemeral GitHub-hosted runner and no project secrets.

## Cloud / executor inventory
- Pages project present; Worker scripts 0; DO namespaces 0; preview D1 present; hosted Jarvis runtime absent.
- SentinelX operational hosts 0; Mac mini offline; mh-dev-01/02 disabled. Claude Code NOT RUN.
- Gemini dispatch NOT RUN; no controller run IDs.

## Next step
Generate the lockfile on an authorized npm-capable runner without exposing write credentials to PR-controlled code; add offline Workers Vitest tests, prove RED/GREEN and exact-head CI. No deployment, dispatch or Contour B.

**Contour A: NOT ACCEPTED. Contour B: BLOCKED.**
