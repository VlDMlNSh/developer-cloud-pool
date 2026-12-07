# Pass 228 — Cloud runtime and safe npm execution-path reconciliation

Date: 2026-12-07  
Status: **VERIFIED** for GitHub refs/governance/CI and Cloudflare/SentinelX inventory; **BLOCKED / NOT RUN** for npm dependency installation, lockfile generation and Workers Vitest integration tests. This was a bounded read-only runtime/runner assessment plus documentation update. No application source, package manifests, lockfiles, cloud resources, secrets or deployments changed.

## Target and scope

- Canonical base: `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Code PR #236 HEAD: `0074e2a85df7698892b00003a68f129367ca2aef`, OPEN / DRAFT / UNMERGED.
- Documentation PR #238 pre-pass HEAD: `c6ba3b60b446f0dbf084ca759eac84acda7154b5`, OPEN / DRAFT / UNMERGED.
- Issue #239 remains OPEN.
- Pass scope: refresh refs, exact-head CI, governance, Cloudflare runtime inventory, local runner feasibility and safe path for Workers integration-test dependencies.
- Exclusions: no dependency or lockfile modification without npm resolution; no write token in PR-controlled code; no workflow dispatch, Gemini/Claude agent launch, deployment, production mutation, secret reads, provider/model requests or merge.

## GitHub state and governance

- Repository is public; default branch remains `Основной` at `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- PR #236 is OPEN / DRAFT / UNMERGED, base `Основной` at the canonical SHA, head `docs/pass214-cloud-pool-runtime-secrets-audit-2026-12-07` at `0074e2a85df7698892b00003a68f129367ca2aef`.
- PR #238 is OPEN / DRAFT / UNMERGED, base `Основной`, docs head `c6ba3b60b446f0dbf084ca759eac84acda7154b5` before this pass.
- Issue #239 is OPEN. Its current acceptance criteria still require deterministic Worker/DO integration behavior and an independent reviewer of the final code SHA.
- Active ruleset #26550182 applies to `refs/heads/Основной`: PR required, review-thread resolution required, deletion and non-fast-forward prohibited, zero mandatory approving reviews, no bypass actors. The branch API separately reports legacy branch protection disabled; the active ruleset is the relevant control observed.
- PR #236 has one owner-authored preliminary COMMENT review anchored to an older SHA; it is not an independent security approval. PR #238 has zero formal reviews.

## Exact-head CI

- PR #236 code SHA `0074e2a85df7698892b00003a68f129367ca2aef` still has successful exact-head runs:
  - [Jarvis Cloud Core #47775415098](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47775415098): job `verify` SUCCESS; 33/33 existing Node tests, npm audits, Wrangler type generation, Oxlint, TypeScript and Worker/client production builds were previously recorded as successful for this run.
  - [Pool Contract Validation #47775415104](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47775415104): workflow security invariants, YAML syntax and contract validation SUCCESS; dispatch remains disabled.
- PR #238 docs SHA `c6ba3b60b446f0dbf084ca759eac84acda7154b5` has no pull_request workflow runs. Documentation-only updates do not validate the application.
- These results are not Workers Vitest / Miniflare integration coverage and do not prove hosted runtime behavior.

## Cloudflare runtime inventory — current read-only API evidence

- Pages project `developer-cloud-pool`: present; production branch `Основной`; created 2026-12-06.
- Worker scripts: **0**.
- Durable Object namespaces: **0**.
- D1 databases: one preview database, `developer-cloud-pool-preview`. This pass did not query its table schema.
- Therefore, the observed Cloudflare account does **not** contain a deployed Jarvis Worker or its AuthStore/ChatAgent Durable Object namespaces. The Pages observer/preview is not a running Jarvis backend.
- No Cloudflare resources were created, changed or deleted.

## Reuse First and safe test-runner gate

- Reuse decision remains first-party Cloudflare `@cloudflare/vitest-plugin` for a separate Workers runtime suite; preserve existing Node `node:test`.
- Prior metadata analysis identified `@cloudflare/vitest-plugin@1.10.3` + `vitest@5.0.5` as peer-compatible with the lockfile-resolved Vite 8.4.1 and Node 22.16.0. This is metadata compatibility only, not installation or runtime qualification.
- Live code PR inspection confirms `package.json` still has only `node --test tests/*.test.mjs`; Vitest and `@cloudflare/vitest-plugin` are absent. Wrangler config binds Workers AI with `remote: true`, so any offline harness must explicitly stub AI and outbound `fetch`; `remoteBindings:false` alone does not prohibit arbitrary outbound requests. Durable Object alarms must be explicitly fired with the supported test helper.
- Existing PR workflow uses Node 22, `npm ci`, `permissions: contents: read`, and checkout `persist-credentials: false`. There is no workflow-dispatch action exposed by the connected GitHub toolset in this session.
- Local execution check: Node 22.16.0, npm 10.9.2, Git 2.47.3 are present; no checkout or Vitest plugin cache was found in the prior known workspaces/cache. A fresh `git ls-remote` again failed because this container cannot resolve `github.com`.
- Lockfile generation and integration test execution remain **NOT RUN**. Do not solve this by passing a write-capable token to PR-controlled code or package lifecycle scripts. A trusted, separately gated artifact-to-branch mechanism is still needed.

## Executors and dispatch

- SentinelX: 0 operational hosts; Mac mini is enrolled/offline; `mh-dev-01` and `mh-dev-02` are disabled. Claude Code NOT RUN / NOT QUALIFIED.
- Gemini dispatch NOT RUN; no controller/child run IDs. No secret values were read. Executor qualification count remains 0.
- No provider/model call, production OAuth, deployment, production mutation or public preview release was performed.

## Metrics, risks and disposition

- Engineering elapsed time: NOT MEASURED.
- Exact-head application CI: 2 successful workflows on code SHA `0074e2a…`; docs SHA has 0 runs.
- Worker/DO integration tests: NOT RUN.
- Hosted Worker count / DO namespace count: 0 / 0.
- Operational SentinelX hosts: 0.
- Runtime throughput, queue latency, recovery and quota consumption: NOT MEASURED.
- Primary critical-path blocker: create a reproducible npm lockfile and run deterministic Workers/DO integration tests in a trusted, isolated, no-secrets GitHub-hosted runner; then obtain independent security review of exact final code SHA.
- **Contour A: NOT ACCEPTED. Contour B: BLOCKED.**

## Next bounded step

Establish a trusted lockfile-generation/artifact handoff that does not expose write credentials to PR-controlled code. Then add a separate offline Workers Vitest suite covering trusted client identity, per-client/global OAuth rate limits, concurrency, SQLite persistence/restart, explicit alarm cleanup, fail-closed routing, response headers and WebSocket pass-through. Prove RED/GREEN, run npm audits/lint/typecheck/build and exact-head CI; keep PR #236 Draft and do not deploy.

## Evidence links

- [PR #236](https://github.com/VlDMlNSh/developer-cloud-pool/pull/236)
- [PR #238](https://github.com/VlDMlNSh/developer-cloud-pool/pull/238)
- [Issue #239](https://github.com/VlDMlNSh/developer-cloud-pool/issues/239)
- [Active ruleset #26550182](https://github.com/VlDMlNSh/developer-cloud-pool/rules/26550182)
- [Cloud Pool Context Window](../context/GITHUB-CONTEXT-WINDOW.md)
- [Canonical MediaHub map — Contour B remains blocked](https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md)
