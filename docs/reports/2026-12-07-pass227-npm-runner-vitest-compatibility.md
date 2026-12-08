# Pass 227 — npm runner and Workers Vitest compatibility qualification

Date: 2026-12-07  
Status: **VERIFIED** for repository state, npm/runner feasibility assessment and dependency peer compatibility; **NOT RUN** for dependency installation, lockfile generation, Vitest execution and Worker/DO integration behavior. Documentation-only pass. No application source, dependency manifests, lockfiles, cloud resources, secrets or deployment state changed.

## Target and scope

- Canonical base: `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Code PR #236 HEAD: `0074e2a85df7698892b00003a68f129367ca2aef`, OPEN / DRAFT / UNMERGED.
- Documentation PR #238 pre-pass HEAD: `7d7b796b3a25e25e0346e0cdcf3d03e321157afd`, OPEN / DRAFT / UNMERGED.
- Scope: prove whether a free npm-capable runner is available, check local runner/network/cache, inspect current lockfile-resolved versions, verify Cloudflare Vitest plugin/Vitest/Vite compatibility, select a safe next execution path.
- Exclusions: no package or lockfile edits without npm resolution; no untrusted workflow write token; no deployment, production mutation, secret reads, provider/model requests, dispatch or merge.

## Refs, PRs and governance

- Canonical branch HEAD remains `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- PR #236 remains OPEN / DRAFT / UNMERGED at `0074e2a85df7698892b00003a68f129367ca2aef`.
- PR #238 remains OPEN / DRAFT / UNMERGED; this pass updates its documentation branch.
- Issue #239 remains OPEN.
- Active ruleset #26550182 requires PR and resolved review threads, prevents deletion/non-fast-forward, but has zero required approving reviews and no bypass actors.
- PR #236 still has only the repository owner's preliminary COMMENT review on an older SHA; independent exact-head security review NOT RUN.
- MediaHub canonical main remains recorded at `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`; Contour B remains blocked.

## Free npm-capable execution environment — findings

### GitHub Actions

The Cloud Pool repository is public (`private=false`). GitHub documents standard GitHub-hosted runners for public repositories as free and unlimited; `ubuntu-24.04` is a standard public runner label. This makes GitHub Actions the preferred npm-capable runner without introducing paid fallback:
- Billing: https://docs.github.com/en/actions/concepts/billing-and-usage
- Runner specs and free public runner policy: https://docs.github.com/en/actions/reference/runners/github-hosted-runners

The current PR #236 branch contains `.github/workflows/jarvis-cloud-core.yml`:
- `runs-on: ubuntu-latest`, Node.js 22.
- `permissions: contents: read`.
- `actions/checkout` uses `persist-credentials: false`.
- Runs `npm ci`, npm audits, Wrangler type generation, Node tests, Oxlint/TypeScript and production build; no deploy step.
- Exact-head previous runs: Jarvis Cloud Core 47775415098 and Pool Contract Validation 47775415104, both SUCCESS on the current code SHA.

The canonical default branch contains `.github/workflows/runner-resource-probe.yml` with `workflow_dispatch`, `ubuntu-24.04`, `contents: read`, and read-only hardware/tool inventory. It does not install project dependencies. The current connected GitHub toolset exposes no workflow-dispatch action, so this pass could not start that manual workflow. The existing Jarvis CI evidence confirms the PR's npm-capable workflow has run, but it does not generate or commit a new lockfile.

### Lockfile generation security boundary

Do not give a write-capable `GITHUB_TOKEN` to a job that executes PR-controlled code or npm lifecycle scripts. Keep checkout credentials disabled and job permissions read-only. A safe lockfile bootstrap can use a separate dependency-resolution step with `npm install --package-lock-only --ignore-scripts --no-audit --no-fund`, then validate and retain the generated lockfile as an artifact. Installation/build/test should remain on an isolated GitHub-hosted runner with no project secrets and no Cloudflare credentials. Any artifact-to-branch write must be performed by a separately trusted path, not by the untrusted dependency-resolution job.

No workflow was modified in this pass because there is no currently available secure artifact-to-branch path and no dispatch action in the connected GitHub toolset. No write token was added or exposed.

### Local execution attempt

- Runtime present: Node `v22.16.0`, npm `10.9.2`, Git `2.47.3`.
- No repository checkout found in `/workspace`, `/workspaces`, `/mnt/data` or `/tmp`.
- npm cache contains no cached Vitest or Cloudflare Vitest plugin packages.
- `git ls-remote https://github.com/VlDMlNSh/developer-cloud-pool.git HEAD` failed: DNS resolution for `github.com` unavailable in this container.
- Therefore `npm install`, lockfile generation, test execution and local source verification are **NOT RUN**.

## Reuse First and dependency compatibility

Reuse the first-party Cloudflare Workers Vitest integration; retain existing Node `node:test` tests.

Fresh package metadata and current project lockfile were inspected:

| Component | Current project resolution / candidate | Compatibility evidence |
|---|---|---|
| Node.js | Local Node 22.16.0; CI uses Node 22 | Vitest 5.0.5 supports Node `^22.12.0 || ^24.0.0 || >=26.0.0` |
| Vite | 8.4.1 (lockfile) | Vitest 5.0.5 peer range includes Vite `^8.0.0` |
| Wrangler | 4.171.0 (lockfile) | Current Cloudflare Vite plugin 1.72.1 peer range includes Wrangler `^4.171.0` |
| `@cloudflare/vite-plugin` | 1.72.1 (lockfile) | Peer range includes Vite `^8.0.0`; Wrangler `^4.171.0` |
| `@cloudflare/vitest-plugin` | Candidate 1.10.3 | First-party package peer range: Vitest `^4.1.0 || ^5.0.0` |
| Vitest | Candidate 5.0.5 | Peer range includes Vite `^8.0.0`; Node engine includes current Node 22.16.0 |

Sources:
- Cloudflare first-party integration: https://developers.cloudflare.com/workers/testing/vitest-integration/
- Cloudflare installation and compatibility note: https://developers.cloudflare.com/workers/testing/vitest-integration/write-your-first-test/
- Plugin 1.10.3 package metadata and versions: https://www.npmjs.com/package/@cloudflare/vitest-plugin
- Plugin 1.10.3 upstream package manifest: https://github.com/cloudflare/workers-sdk/blob/main/packages/vitest-plugin/package.json
- Vitest 5.0.5 upstream package manifest: https://github.com/vitest-dev/vitest/blob/v5.0.5/packages/vitest/package.json
- Current Cloudflare SDK release notes: https://github.com/cloudflare/workers-sdk/releases

**Decision:** candidate pair `@cloudflare/vitest-plugin@1.10.3` + `vitest@5.0.5` is peer-compatible with the currently lockfile-resolved Vite 8.4.1 and Node 22.16.0. This is metadata-level compatibility only; npm resolution, install, typecheck and execution remain NOT RUN. Add exact dependencies to `devDependencies` only after a reproducible npm runner is available and generate the lockfile there. Preserve the existing `node:test` suite.

## Offline Worker/DO test design constraints

- Configure `cloudflareTest({ remoteBindings: false, wrangler: { configPath: "./wrangler.jsonc" } })`.
- Keep Workers AI `remote: true` in Wrangler config; stub `env.AI.run` explicitly. Do not send live inference requests.
- Mock outbound `fetch()` or use local resources; `remoteBindings: false` disables the remote binding proxy but does not block arbitrary network access.
- Durable Objects, D1 and alarms can be simulated locally; explicitly invoke `runDurableObjectAlarm()` in alarm tests.
- Miniflare/workerd is not a hardened sandbox for untrusted Worker code. Use only a trusted project test suite on isolated ephemeral GitHub-hosted runners; do not treat local runtime simulation as a security boundary.
- Official details: https://developers.cloudflare.com/workers/testing/vitest-integration/ and https://developers.cloudflare.com/workers/testing/

## Cloudflare and executor state

Read-only Cloudflare inventory:
- Pages project `developer-cloud-pool`, production branch `Основной`: present.
- Worker scripts: 0.
- Durable Object namespaces: 0.
- D1 preview `developer-cloud-pool-preview`: present.
- Hosted Jarvis Worker/AuthStore runtime: not present in observed inventory.

SentinelX:
- Free plan active-host limit 1; connected operational hosts 0.
- Mac mini enrolled but offline.
- `mh-dev-01` and `mh-dev-02` disabled.
- Claude Code/server-3 route NOT RUN / NOT QUALIFIED.
- Gemini dispatch NOT RUN; no controller run IDs.

## Tests, CI and metrics

- Local commands: runtime/version/cache/checkout inspection executed; `git ls-remote` failed due DNS. npm install, lockfile generation and all tests NOT RUN.
- Existing exact-head CI on #236: Jarvis run 47775415098 SUCCESS; Pool Contract Validation run 47775415104 SUCCESS. This evidence predates this documentation pass and is not new Vitest coverage.
- Docs branch exact-head CI after this pass: NOT RUN / NOT VERIFIED.
- Engineering elapsed time: NOT MEASURED.
- Qualified executors: 0.
- Hosted runtime throughput, queue latency, recovery and quota utilization: NOT MEASURED.
- No secrets read/changed, no provider/model requests, no workflow dispatch, deployment, cloud resource mutation, merge or production action.

## Next bounded mission

Use the existing public GitHub Actions Ubuntu runner path to resolve and install the compatible Vitest/plugin pair without exposing secrets or write tokens to PR-controlled code. Generate and review `package-lock.json` in an authorized environment, then add a separate Workers Vitest config and tests for OAuth routing, trusted client identity, per-client/global rate limits, concurrency, SQLite persistence/restart, explicit alarm execution, security headers and WebSocket pass-through. Prove TDD RED/GREEN, preserve Node tests, run audits/lint/typecheck/build and exact-head CI. Do not deploy or dispatch.

**Contour A: NOT ACCEPTED. Contour B: BLOCKED.**

Canonical MediaHub map (Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
