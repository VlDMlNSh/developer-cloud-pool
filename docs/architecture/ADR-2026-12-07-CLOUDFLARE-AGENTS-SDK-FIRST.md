# ADR — Cloudflare Agents SDK as the first Jarvis cloud runtime

- **Date:** 2026-12-07
- **Status:** ACCEPTED AS IMPLEMENTATION DIRECTION; FIRST CHAT SLICE IMPLEMENTED IN DRAFT PR #236; NOT DEPLOYED / NOT QUALIFIED
- **Scope:** Developer Cloud Pool, Contour A only
- **Decision owner:** repository owner
- **Target baseline:** canonical `Основной` at `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`

## Context

The previous development path accumulated workflow scaffolds, stacked prototypes and documentation without proving one usable end-to-end Jarvis journey. The canonical runtime audit found that the Supervisor is heartbeat-only, the legacy Worker refuses execution, provider connectivity is not qualified, and the Pages preview is not an authenticated control plane. Repeating more independent scaffolds would reproduce the same failure.

The owner approved a paved road: first deliver a usable cloud Jarvis core, then connect bounded GitHub Actions execution, then qualify the complete Contour A.

## Reuse First

| Candidate | License / posture | Decision |
|---|---|---|
| [Cloudflare Agents Starter](https://github.com/cloudflare/agents-starter) | MIT; official Cloudflare starter; uses Workers AI and Agents SDK; SQLite-backed conversation state and streaming chat | **ADAPT.** Reuse the UI/runtime integration and simplify unsafe/demo capabilities before project integration. |
| [Cloudflare Agents SDK](https://github.com/cloudflare/agents) | MIT; official stateful agent runtime on Durable Objects; persistent state, scheduling, tools and chat integrations | **REUSE.** Core runtime for the first conversational vertical slice. |
| [OpenHands Agent Canvas](https://github.com/OpenHands/OpenHands) | MIT; broad developer UI and multi-agent integrations, but full remote execution needs a suitable VM/container backend; host execution without sandbox is a high-risk boundary | **DEFER.** Useful future operator/developer surface, not the free serverless execution substrate. |
| [Dify](https://github.com/langgenius/dify) | Open-source license with additional conditions; Docker-heavy deployment and SaaS licensing constraints | **REJECT FOR THIS PATH.** License/deployment complexity is not justified for the first slice. |
| Cloudflare Containers / Sandbox | Current product pricing/availability requires a paid Workers plan for this intended use | **EXCLUDE.** Violates the free-only constraint. |
| Custom scheduler / chat runtime | No advantage over mature upstream primitives at this stage | **BUILD ONLY THE PROJECT-SPECIFIC GLUE.** |

Upstream starter behavior is not automatically accepted as safe: random weather output is demo-only; arbitrary user-supplied MCP server registration is not allowed in the initial product; no unrestricted shell, filesystem or workflow tools are exposed.

## Decision

1. Use Cloudflare Workers + Workers Static Assets for the web application and Cloudflare Agents SDK for the chat agent.
2. Use Durable Objects SQLite for per-agent conversation state and resumable streaming, subject to free-plan/account entitlement and quota verification.
3. Use Workers AI as the initial model candidate only after confirming the account's free entitlement and measuring actual request/quota behavior. Do not claim a live model route before a real successful call and evidence.
4. Begin with a narrow allowlisted tool set (read-only/contextual or deterministic). Any side-effecting tool requires explicit approval and an auditable policy check.
5. Do not expose dynamic MCP server registration, arbitrary URL fetching, shell, filesystem, code execution or workflow dispatch from the chat surface.
6. Keep task admission and privileged execution outside the chat agent. The chat agent may create a proposal; only the separately governed control plane can authorize a task.
7. Use GitHub Actions hosted jobs as bounded, ephemeral executors only after admission, immutable target SHA, repo allowlist, job permissions, concurrency/quota, artifact provenance and recovery contracts are qualified.
8. Preserve the existing Pages observer preview until a deliberate, tested migration to Workers is approved. Do not disrupt or overwrite the preview as part of this ADR.
9. Keep production deployment, paid resources and dispatch disabled until their explicit gates are satisfied.

## Pass 217 implementation update

The first chat-only vertical slice now exists at `cloudflare/jarvis-core/` in draft PR #236. It adapts the MIT starter but does not copy its demo MCP registration or sample tools. It includes a responsive React chat, `AIChatAgent`, Durable Object SQLite message persistence, `maxPersistedMessages = 80`, chat recovery, Workers AI through `createAI`, a pinned package lock and four static contract tests. No auth, public deployment, model request, task execution or privileged tool is included.

A security review of the upstream starter's then-current lockfile found 26 npm advisories (1 low, 5 moderate, 16 high, 4 critical; 18 were in the production dependency tree). The dependency set was upgraded together to `agents@0.35.0`, `@cloudflare/ai-chat@0.12.4`, AI SDK 7 and `@ai-sdk/provider@4`; deprecated `workers-ai-provider` was removed in favor of `createAI`. The regenerated lockfile contains 313 packages and the lock-refresh job reported zero vulnerabilities. PR CI on code head `71821bbd29e0662e25e5e70f68e97c18c3569f81` passed: npm ci and production/full audit reported zero vulnerabilities, 4/4 contract tests passed, oxlint/TypeScript passed, and Vite built both Worker and client bundles. Official upgrade guidance requires Agents 0.35.0 or later with AI Chat 0.12.4 and recommends `createAI` instead of `workers-ai-provider`.

This implementation is still **not deployable to a public endpoint**: owner authentication / Cloudflare Access is not implemented. Workers AI account entitlement, model availability, free quota and a successful live inference remain NOT VERIFIED.

## Non-goals

- No physical server dependency.
- No 20 persistent agents or always-on VMs.
- No Cloudflare Containers/Sandbox or paid fallback.
- No Gemini/Claude/provider key dispatch in this first slice.
- No MediaHub OS / Contour B work.
- No production release or acceptance by virtue of a working chat demo.

## Delivery sequence and DoD

### Slice A — conversational cloud core
- Responsive UI works in current mobile and desktop browsers.
- Owner can open a conversation and send a message.
- A real model response is returned via a verified free route.
- Conversation survives refresh/reconnect using durable state.
- One or more allowlisted tools work with schema validation; no arbitrary execution.
- Error, quota exhaustion and unavailable AI binding fail closed with actionable status.
- Tests cover routing, state/tool contracts and security-negative cases.
- Preview deployment only after CI and explicit environment/permission checks.

### Slice B — authenticated control plane
- Owner-only authentication; server-side session and revocation.
- CSRF/origin, rate limiting, secure headers, no-store, audit and data minimization.
- Read-only status/task APIs before any mutation route.

### Slice C — first executor
- Durable admission and idempotency.
- One allowlisted GitHub Actions executor bound to exact SHA.
- Least privilege, no untrusted PR secrets, bounded runtime and output.
- Immutable artifacts with digest and provenance.
- Recovery/reconciliation and cancellation tests.

### Contour A acceptance
Requires independent evidence for UI on phone/desktop, auth, task routing/admission, qualified executor, live model route, state/recovery, quota isolation, credential boundaries, audit, governance and E2E. No individual slice or demo equals ACCEPTED.

## Risks and controls

- **Workers AI entitlement/limits unknown:** verify account plan and quota without reading secrets; if not free/available, mark model route BLOCKED and do not silently substitute a paid provider.
- **Durable Object limits:** measure storage and request volume; enforce retention and per-owner namespace.
- **Prompt/tool injection:** treat all user/model/tool text as untrusted; strict schemas, allowlists, approvals and no arbitrary network/shell.
- **MCP expansion:** defer until server identity, transport, auth, egress and tool-level capability contracts are defined.
- **Chat UI confused with control plane:** keep task proposal and privileged execution separate.
- **GitHub Actions not a sandbox for arbitrary hostile code:** accept only reviewed, allowlisted repository tasks; use ephemeral runner and no long-lived credentials.

## Reversal

Reconsider only if Cloudflare free entitlements cannot support the conversational slice, Agents SDK lacks a required verified capability, or measured limits make the route infeasible. Any alternative must meet the same no-paid-fallback and security criteria and be recorded as a new ADR.


## Authentication decision correction — 2026-12-07 (Pass 218)

Cloudflare Zero Trust Access is not the selected path. Repository Issue #22 records that Access onboarding required payment details unavailable under the owner's no-card constraint and selected application-level GitHub OAuth instead. The live Cloudflare API check also returned access.api.error.not_enabled; no attempt was made to enable Access.

The Jarvis Worker now implements an owner-only GitHub OAuth path in draft PR #236:

1. Authorization Code flow with PKCE S256, using the MIT-licensed, zero-dependency oauth4webapi 3.8.9 runtime. The vendored ESM is unmodified from upstream panva/oauth4webapi tag v3.8.9; upstream built-entry blob SHA: 73db3349285a33d229c5e49a3dc170d9e7ff0384. The upstream MIT license is retained under cloudflare/jarvis-core/vendor/.
2. Random state and a PKCE verifier are stored server-side. The state record is one-use and expires after 10 minutes.
3. The callback validates state, exchanges the code server-side, requests only read:user, and rejects a token or GitHub API response with any additional OAuth scope. Authorization uses the exact immutable numeric GitHub user ID, not the login string.
4. The GitHub access token is not stored. The app persists only an opaque session-token hash, owner ID/login, issue/expiry time and revocation state in one AuthStore SQLite Durable Object. Cookie lifetime is eight hours.
5. The session cookie is __Host-jarvis_session, Secure, HttpOnly, SameSite=Lax, Path=/, host-only. Static assets execute through Worker auth middleware. Agent routes additionally validate the exact HTTPS Origin. Logout revokes the server-side session and validates Origin.

Required environment: PUBLIC_ORIGIN, GITHUB_OAUTH_CLIENT_ID, GITHUB_OAUTH_CLIENT_SECRET (secret), and GITHUB_ALLOWED_USER_ID. The callback URI must be PUBLIC_ORIGIN + /auth/github/callback. No values or credentials were read, created, or committed in this pass. If any value/binding is absent, the Worker returns AUTHENTICATION_NOT_CONFIGURED.

Security/acceptance limits:
- Synthetic tests do not prove live GitHub OAuth, configured owner identity, hosted Durable Object persistence, browser/mobile behavior or independent security review.
- No Cloudflare Access application was enabled; no paid onboarding was attempted.
- Worker-first static asset protection increases Worker request volume; Workers Free entitlement and request/DO quotas remain NOT VERIFIED. Do not deploy until free-tier eligibility and budget are verified.
- OAuth configuration, exact callback registration, live auth and session revocation remain NOT RUN. Production or public preview deployment is not authorized by this ADR amendment.
- Contour A remains NOT ACCEPTED; Contour B remains BLOCKED.
