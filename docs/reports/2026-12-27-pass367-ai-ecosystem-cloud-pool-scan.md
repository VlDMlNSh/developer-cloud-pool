# PASS367 — AI ecosystem and Cloud Pool architecture scan

- Date: 2026-12-27.
- Scope: current AI model, coding-agent, browser-agent, orchestration, protocol, routing, observability and security developments relevant to Contour A.
- Canonical target: `Основной` @ `cfd948133ed52717de0ad82404dba6a405f7961f`.
- Working documentation PR: #279, branch `docs/pass363-current-reconciliation-2026-12-24`, current head at report authoring `c3f274dea92e64dd81328524011afdf5b73ee41c`.
- Runtime remediation PR: #280, branch `fix/sentinelx-verified-teardown-2026-12-24`, head `7955cd9aa4cfae47d9b3e1831819be7f17e8b344`.

## Executive conclusion

The strongest relevant trend is a shift from single-turn model calls toward durable, tool-using agents with long-running reasoning, typed tool surfaces, delegated identities, resumable execution, and standardized telemetry. This supports the Cloud Pool direction but does not justify replacing the current architecture with a new orchestration stack.

**Decision:** preserve the existing GitHub-hosted ephemeral runner + SentinelX control channel + current Agent Browser baseline. Adapt current standards and observability practices incrementally. Do not add a new runtime, model gateway, persistent server, database, cache or paid provider in this pass. There is still no connected SentinelX host, so the real runtime cannot be qualified.

## 1. Model capability changes

### OpenAI

- GPT-6.3 Astra is documented for complex coding, visual design and research. Responses API features include persistent reasoning (up to 24 hours), native audio understanding and video inspection through `video_read`.
- The published model reference specifies a 1.05M context window and 128K maximum output. Standard token pricing is $8 input / $40 output per million tokens.
- **Pool decision — HOLD:** persistent model reasoning is not a substitute for our durable scheduler, task ledger, leases, fencing, cancellation or resumable runtime. The published price is incompatible with the current free-only constraint absent separately verified free quota. Do not route tasks to this model.

Source: https://developers.openai.com/api/docs/models/gpt-6.3-astra
Source: https://developers.openai.com/api/docs/guides/latest-model?model=gpt-6.3-astra

### Anthropic

- Claude Opus 5.6 and Sonnet 5.6 were announced 2026-12-21. Platform references specify 1M context, 128K max output and adaptive thinking; Sonnet 5.6 is positioned for well-scoped coding and agent workloads.
- Current public API pricing is $4/$20 per million input/output tokens for Opus 5.6 and $2/$10 for Sonnet 5.6.
- Claude Code v2.1.358 was released 2026-12-24; recent releases also added workflow resumption and expanded sandbox controls.
- **Pool decision — HOLD:** do not select by benchmark or marketing claim. Candidate models require pinned model IDs, provider-account identity, verified free quota, route-specific limits and task-level evaluations. No API calls or credentials were used.

Sources: https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6
https://platform.claude.com/docs/en/models/opus-5-6/overview
https://platform.claude.com/docs/en/models/sonnet-5-6/overview
https://github.com/anthropics/claude-code/releases

### Google

- Gemini 4 Neon was announced 2026-11-18 for complex software engineering, knowledge work and science workflows.
- Gemini CLI v0.74.0 (2026-12-15) added bounded web-search timeouts and abort handling, modernized its container sandbox, and hardened credential-provider HTTPS and workspace environment handling. Patch v0.74.1 followed on 2026-12-17.
- **Pool decision — ADAPT / NOT DISPATCHED:** cancellation, bounded waits, TLS and sandbox hardening are relevant acceptance criteria for any future Gemini executor. No Gemini controller exists in this repository's default-branch file search, and no controller/credential/quota gate was executed. Do not bypass the separately approved controller or dispatch from this repository.

Sources: https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/
https://github.com/google-gemini/gemini-cli/releases
https://github.com/google-gemini/gemini-cli/blob/main/docs/changelogs/latest.md

## 2. Coding agents and harnesses

- The Codex CLI 0.180 release line adds explicit `--effort`, `--verbosity` and `--reasoning-summary` controls for local exec/review, plus MCP task-return support and more deliberate inspection of intercepted HTTPS requests.
- Claude Code's December updates include resumable workflows and sandbox governance. The latest release listed during this scan was v2.1.358.
- Gemini CLI v0.74.1 is the latest stable patch identified in its official release page; v0.75 preview/nightly builds are not treated as production candidates.
- **Pool decision — REUSE policy, no new install:** these tools remain candidate executor harnesses, not authorities. The control plane must own task state, authorization, retries and audit. Version upgrades require pinned artifacts, reproducible tests, explicit account separation and controller provenance. No CLI was installed or invoked.

Sources: https://github.com/openai/codex/releases
https://github.com/anthropics/claude-code/releases
https://github.com/google-gemini/gemini-cli/releases

## 3. Browser automation

- The existing workflow pins `agent-browser@0.45.0`.
- Upstream v0.45.1 was released 2026-12-15 and adds opt-in post-action observation (`--observe`): bounded snapshot deltas after actions/waits, plus surfaced failed HTTP responses and uncaught page errors.
- This is potentially useful for browser-action verification and better diagnostic evidence. The feature is opt-in; its existence does not prove that our workload is compatible or that the current SentinelX host lifecycle works.
- **Pool decision — REUSE 0.45.0 now; ADAPT 0.45.1 only after live canary.** Keep the currently CI-verified version until a SentinelX-managed runner can execute doctor/open/snapshot/close and cleanup. Then evaluate 0.45.1 in a separate pinned canary. Do not bump the baseline in the absence of a live browser test.

Source: https://github.com/vercel-labs/agent-browser/releases

## 4. Runtime and orchestration OSS

### Google Agent Executor (AX)

- Google published AX as an open agentic orchestration runtime. Its concepts include task/workspace/model declarations, isolated sandboxes, actor execution, snapshots and resumption.
- The repository identifies Apache-2.0 licensing, but explicitly warns that AX and several features are in heavy development and breaking changes are likely before a stable release.
- **Pool decision — ADAPT concepts, do not adopt runtime.** Its event-log/snapshot/resume ideas are useful reference material for durable actor execution. Its evolving cluster-oriented substrate is not a low-risk replacement for the existing GitHub-hosted ephemeral compute path and would introduce a new platform surface to qualify.

Sources: https://github.com/google/ax
https://cloud.google.com/blog/products/ai-machine-learning/agent-executor-googles-distributed-agent-runtime

### Temporal

- Durable execution remains the correct conceptual pattern for long-running work: persisted progress, retry policy and recovery belong in a control plane, not in model context or runner memory.
- **Pool decision — ADAPT concepts only.** A self-hosted Temporal service would introduce persistent service and storage operations that are not currently approved within the free-only design. No server or database was provisioned.

Source: https://docs.temporal.io/

### MCP and A2A

- MCP specification `2026-07-28` removes protocol-level HTTP sessions and the initialize handshake from the stateless core; requests carry protocol/client metadata, supports cacheable list results, multi-round-trip requests and header-based routing.
- Its HTTP authorization guidance requires resource-oriented OAuth behavior, resource indicators, issuer validation and strict token audience handling. Access tokens must not be put in URL query strings.
- A2A 1.0/1.0.1 is a standardized agent-to-agent task protocol, but the Cloud Pool currently has no demonstrated interoperability requirement that justifies introducing a second control protocol.
- **Pool decision — ADAPT MCP as a future tool-interop contract; do not replace the internal queue/task API.** Stateless MCP transport is not durable task persistence. Keep task/session IDs and execution state in the control plane. Consider A2A only when a real cross-runtime interoperability case exists.

Sources: https://blog.modelcontextprotocol.io/posts/2026-07-28/
https://modelcontextprotocol.io/specification/2026-07-28/
https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization
https://github.com/a2aproject/A2A/releases

## 5. Model gateway and observability

### LiteLLM

- Stable v1.115.1 (2026-12-25) fixes multi-step Claude tool-call signature errors and restores the pip Admin UI. v1.115.0 introduced Gateway Chat, agent-hosted artifacts and per-key IP limits; the Admin UI issue in v1.115.0 was fixed in 1.115.1.
- These capabilities may help a future model gateway, but the current Cloud Pool lacks an approved persistent PostgreSQL/Redis budget-store deployment and has not qualified LiteLLM's account/tenant isolation against our actual provider credentials.
- **Pool decision — HOLD / RESEARCH ONLY.** Do not deploy or add the proxy. Budget enforcement must remain fail-closed and independent of gateway-side estimates; do not attach policy to moving model aliases.

Source: https://docs.litellm.ai/release_notes

### OpenTelemetry GenAI conventions and Weaver

- OpenTelemetry's 2026 agent-harness guidance standardizes span names/attributes for model calls, token usage, tool calls and agent invocations, and recommends validating emitted telemetry with Weaver against the conventions registry.
- **Pool decision — ADAPT when observability work reaches the critical path.** Define spans for task admission, lease/attempt, agent invocation, tool invocation, model route, artifact creation and cleanup; retain IDs/digests and outcome metadata. Do not export prompts, credentials, raw private content or secret-bearing tool arguments.

Source: https://opentelemetry.io/blog/2026/agent-harness-genai-instrumentation/

## 6. Security developments to fold into existing gates

### OWASP Top 10 for Agentic Applications 2026

The current OWASP categories include goal hijack, tool misuse/exploitation, identity and privilege abuse, agentic supply chain vulnerabilities, unexpected code execution, memory/context poisoning, insecure inter-agent communication, cascading failures, human-agent trust exploitation and rogue agents.

**Cloud Pool mapping:**
- Goal hijack / tool misuse: treat repository files, issues, web pages and model/tool output as untrusted data; no prompt-directed shell or policy changes.
- Identity/privilege abuse: each worker/agent needs a distinct identity and attenuated capabilities; no shared broad credentials.
- Supply chain / unexpected execution: pin Actions, CLIs, browser runtime, installers and model adapters; verify provenance; use least-privilege runner execution.
- Memory/context poisoning: context snapshots are untrusted evidence until refs/SHA and actor provenance are revalidated.
- Inter-agent communication / cascading failure: task IDs, signed or authenticated envelopes, bounded retries, cancellation and fencing; isolate failures.
- Human-agent trust: acceptance claims must cite machine evidence; model confidence is not a verification state.

Source: https://genai.owasp.org/top-10-for-agentic-applications-2026/

### NIST agent identity design tenets

NIST's 2026 guidance highlights cryptographically distinct agent identities and cryptographic linking of initiator, agent and delegated work, with downstream authority attenuation.

**Cloud Pool decision — ADAPT:** preserve the separation between user, logical agent, workflow run, ephemeral runner, provider credential/account and quota domain. Child agents must not gain broader capabilities than the parent task. Credentials rotate independently of logical agent identity; audit/provenance should continue to verify after rotation or retirement.

Source: https://www.nist.gov/blogs/cybersecurity-insights/design-tenets-agent-identity-management-systems

## 7. Reuse-first disposition

| Component / standard | Decision | Reason |
|---|---|---|
| Agent Browser 0.45.0 | REUSE | Existing pinned path; static contracts pass. Do not change before live smoke. |
| Agent Browser 0.45.1 `--observe` | ADAPT later | Better action diagnostics; needs a real runner canary. |
| Google AX | ADAPT concepts | Useful event-log/snapshot/resume model; early development and breaking changes. |
| Temporal | ADAPT concepts | Durable execution pattern; no approved persistent service. |
| MCP 2026-07-28 | ADAPT future edge | Standard tool protocol and hardened auth; not internal task persistence. |
| A2A 1.0 | HOLD | No current cross-runtime interoperability requirement. |
| LiteLLM 1.115.1 | HOLD | DB-backed gateway/tenant/quota qualification not complete. |
| OTel GenAI + Weaver | ADAPT later | Strong common telemetry validation model; no telemetry backend selected. |
| Codex / Claude Code / Gemini CLI | REUSE only via approved routes | Harness candidates; no installation, credentials, dispatch or usage asserted. |

## 8. Current Cloud Pool operational state and engineering decision

- Canonical `Основной` HEAD: `cfd948133ed52717de0ad82404dba6a405f7961f`.
- PR #280 current head: `7955cd9aa4cfae47d9b3e1831819be7f17e8b344`; OPEN / DRAFT / unmerged.
- Exact-head PR checks: SentinelX contract run `52136067946` SUCCESS (14/14 static contract tests); Pool Contract Validation run `52136067930` SUCCESS. The Chrome lifecycle integration job was SKIPPED because these were pull-request events, not manual dispatch.
- PR #280 has zero formal review submissions and zero review threads. Static source review can confirm the cleanup accumulator and postconditions; it cannot establish a real SentinelX teardown or independent review.
- SentinelX Free inventory read-back: 0 connected, 7 offline, 3 disabled, 1 slot available. No connected host exists for capability/allowlist validation.
- Workflow `.github/workflows/sentinelx-ephemeral-runner-dispatch.yml` is ACTIVE, manual-dispatch only, and the runner job is guarded to `refs/heads/Основной`.
- No fresh enrollment code issued or submitted; no Actions secret values read; no workflow_dispatch; no model/provider calls; no production mutation or paid fallback.
- **No runtime dependency or model pin changed in PASS367.** The current blocker is a real one-time enrollment followed by live browser/service/cleanup qualification. Changing the browser pin or introducing AX/MCP/LiteLLM now would add unqualified moving parts before the existing runtime path has passed.

## 9. Next gates

1. Revalidate PR #280 at its latest head and retain it DRAFT until source review/governance requirements are resolved.
2. Owner-controlled fresh one-time SentinelX enrollment code must replace the existing Actions secret through GitHub Settings; never paste it into chat or logs.
3. Manually dispatch the active workflow once on `Основной`; verify the runner is the sole connected host and inspect capabilities/allowlist before remote operations.
4. Verify Agent Browser doctor/open/snapshot/close, SentinelX service health and capabilities, then teardown assertions on the actual host.
5. Only after runtime evidence, run a separate Agent Browser 0.45.1 `--observe` canary and evaluate telemetry additions.
6. Continue durable scheduler/persistence, model/quota isolation, Console and independent qualification. Contour B remains blocked.

## Sources reviewed

- OpenAI model/API docs: GPT-6.3 Astra, persistent reasoning and multimodal inputs.
- Anthropic model docs/releases: Opus 5.6, Sonnet 5.6, Claude Code.
- Google Gemini model announcement and Gemini CLI release notes.
- Vercel Agent Browser release notes.
- Google AX repository and Agent Executor announcement.
- MCP 2026-07-28 specification, authorization section and A2A releases.
- LiteLLM December 2026 release notes.
- OpenTelemetry GenAI semantic conventions / Weaver guidance.
- OWASP Agentic Applications Top 10 2026 and NIST Agent Identity design tenets.

No providers were invoked and no paid quota was consumed by this scan.
