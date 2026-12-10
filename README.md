# Developer Cloud Pool

Cloud-first, policy-governed Jarvis runtime and remote development environment.

## Current verified status — 2026-12-07 (Pass 218)

- **Contour A: NOT ACCEPTED.** Jarvis Cloud Core and the owner GitHub OAuth gate are implemented in draft PR #236; OAuth configuration is not set and live sign-in is NOT VERIFIED. Nothing is deployed or qualified; the full Cloud Development Pool is not accepted.
- The canonical default branch is `Основной`; observed base SHA for PR #236: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- The Pages preview at [preview-pass209](https://preview-pass209.developer-cloud-pool.pages.dev/) is an observer/UI preview, not an authenticated task-execution control plane.
- The canonical Supervisor is retired heartbeat-only; the legacy Worker intentionally fails closed. No task dispatch or general-purpose executor is qualified.
- Workers AI free entitlement, selected model availability, quota and successful inference remain NOT VERIFIED. Provider credentials, independent account identities and quota isolation also remain NOT VERIFIED. Do not read or print secret values.
- `POOL_DISPATCH_ENABLED` must remain unset/false. **Never enable it as a manual setup step.** Any future dispatch implementation requires the full Contour A gates and independent approval.
- Local hardware is optional future capacity. The first usable Jarvis must operate in the cloud without a home server or physical equipment.

## Paved-road implementation order

1. **Jarvis cloud core:** adapt the MIT-licensed [Cloudflare Agents Starter](https://github.com/cloudflare/agents-starter) and [Agents SDK](https://github.com/cloudflare/agents). Deliver a responsive phone/desktop chat, Workers AI route where free entitlement is verified, Durable Objects SQLite conversation state, streaming recovery, and a small allowlisted tool set.
2. **Authenticated control plane:** owner GitHub OAuth + PKCE, server-side session hashing/revocation, CSRF/origin protection and fail-closed Worker routing are implemented in PR #236. OAuth configuration, live sign-in, read-only status/task APIs, audit events and rate limits remain outstanding gates.
3. **Cloud Pool execution:** non-dispatching durable task admission first; then one allowlisted GitHub Actions executor on immutable SHA, bounded permissions, isolated job, quotas, artifacts and provenance.
4. **Provider and agent orchestration:** model routing with account/quota-domain isolation, then the approved multi-agent controller and independent security/acceptance review.
5. **Contour A acceptance:** mobile and desktop E2E, working auth, state/recovery, routing, qualified executor, quotas, isolation, audit, governance and independent evidence.
6. Only after ACCEPTED may Contour B begin.

## Runtime boundaries

- Cloudflare Workers + Agents SDK are the candidate experience/state runtime; they are not a code-execution sandbox.
- GitHub Actions are ephemeral task executors, not persistent servers or memory stores.
- Workers AI free allocation and the connected Cloudflare account's entitlement must be verified before model qualification. No paid fallback.
- Cloudflare Containers/Sandbox are excluded from this free-only route because the selected deployment must not depend on a paid plan.
- Never expose arbitrary shell, filesystem, MCP endpoint or workflow selection to chat users. Tools are explicit allowlists with schema validation and approval where needed.
- Never enable dispatch, invoke model/provider credentials, create billable resources or deploy production without the required gates and explicit authorization.

## First implemented cloud slice

- [Jarvis Cloud Core](cloudflare/jarvis-core/README.md): responsive chat UI, Agents SDK AIChatAgent, Durable Object SQLite persistence, bounded history, chat recovery and Workers AI createAI candidate.
- It exposes no MCP registration, shell, filesystem, task admission or workflow dispatch. Owner GitHub OAuth + PKCE is implemented but not configured/live-qualified; public deployment remains prohibited until owner configuration, live sign-in, independent security review and protected-preview approval.
- Dependency baseline: agents 0.35.0, @cloudflare/ai-chat 0.12.4, AI SDK 7, and createAI. The previous starter lock had 26 advisories (including critical findings); the refreshed lock has zero vulnerabilities. Final Pass 218 Jarvis CI on code head `d1486b9195e82a3c66d0099edfd57a8819f5e519` (run `47769797853`) passed 17/17 tests, Oxlint, TypeScript, full + production npm audit, and Vite Worker/client production builds. Pool Contract Validation run `47769797815` passed.

## Pass 218 — owner authentication implementation and CI evidence

- Implemented a GitHub OAuth Code + PKCE S256 flow using vendored oauth4webapi 3.8.9 (MIT, zero runtime dependencies), with 10-minute one-time state and exact owner numeric-ID allowlist.
- Added AuthStore Durable Object SQLite persistence for one-time OAuth state and opaque 8-hour sessions; only session-token SHA-256 hashes and owner identity are stored. No OAuth access token is persisted.
- Protected all static assets with Worker-first auth middleware; /agents/* additionally requires a same-origin Origin; UI has a CSRF-checked logout action.
- Synthetic-only OAuth and fail-closed auth tests pass (17/17). Exact-head CI `47769797853` succeeded; full and production dependency audits report 0 vulnerabilities; Oxlint/TypeScript pass; Worker and client production builds succeed. Credentials, live OAuth, hosted Durable Object persistence, Workers Free entitlement, browser/device E2E and deployment remain NOT VERIFIED / NOT RUN pending configuration and security review.
- Evidence: [Pass 218 report](docs/reports/2026-12-07-pass218-owner-github-oauth-auth-runtime.md), [checkpoint](docs/checkpoints/2026-12-07-pass218-owner-github-oauth-auth-runtime.md).

## Architecture and evidence

- [Cloud-first Jarvis architecture](docs/architecture/JARVIS-HYBRID-PLATFORM-REFERENCE-ARCHITECTURE.md)
- [Cloudflare Agents SDK adoption ADR](docs/architecture/ADR-2026-12-07-CLOUDFLARE-AGENTS-SDK-FIRST.md)
- [Pass 217 Jarvis Cloud Core implementation report](docs/reports/2026-12-07-pass217-jarvis-cloud-core-implementation.md)
- [Pass 218 owner authentication implementation report](docs/reports/2026-12-07-pass218-owner-github-oauth-auth-runtime.md)
- [Pass 218 owner authentication checkpoint](docs/checkpoints/2026-12-07-pass218-owner-github-oauth-auth-runtime.md)
- [DeepSeek Harness evaluation (historical candidate)](docs/architecture/DEEPSEEK-HARNESS-ADOPTION-AND-CLOUD-FIRST-PLAN.md)
- [20-slot GitHub execution architecture](docs/architecture/CLOUD-POOL-20-RUNNER-ARCHITECTURE.md)
- [GitHub Context Window](docs/context/GITHUB-CONTEXT-WINDOW.md)
- [Pass 216 report](docs/reports/2026-12-07-pass216-paved-road-reset.md)

## Operational rules

- Every implementation pass starts from current canonical SHA, refs, open PRs, CI and governance—not from stale conversation notes.
- Reuse mature OSS before building; record license, activity, security posture, free-tier constraints and why reuse/adapt/build was selected.
- One active implementation path and one bounded vertical slice at a time. Do not create competing prototypes or documentation-only PRs unless a specific governance requirement needs one.
- Record target SHA, scope, risks, DoD, exact test commands/results, resulting SHA and evidence.
- Missing CI, review, credentials, quota, account identity or deployment proof is NOT VERIFIED / NOT RUN—not an assumed pass.
- Gemini tasks run only through the approved repository controller after its security gates. Claude Code runs only on a verified authorized host. No bypasses.
- No secrets in code, logs, artifacts, browser storage or prompts. No cross-account credential or quota aggregation.
- Contour B remains BLOCKED until Contour A is ACCEPTED.

## Legacy workflow status

The following links are retained for read-only inspection or explicitly bounded manual probes; they do not represent a running agent pool:

- [Runner Resource Probe](https://github.com/VlDMlNSh/developer-cloud-pool/actions/workflows/runner-resource-probe.yml)
- [DeepSeek Harness Runtime Evaluation](https://github.com/VlDMlNSh/developer-cloud-pool/actions/workflows/dsh-runtime-evaluation.yml)
- [Retired Pool Supervisor](https://github.com/VlDMlNSh/developer-cloud-pool/actions/workflows/pool-supervisor.yml)
- [Pool Contract Validation](https://github.com/VlDMlNSh/developer-cloud-pool/actions/workflows/pool-contract-validation.yml)

## Related project boundary

MediaHub OS is a separate project and remains out of scope until Contour A is ACCEPTED. Its canonical map is [MEDIAHUB-CHAT-TREE-MAP.md](https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md).
