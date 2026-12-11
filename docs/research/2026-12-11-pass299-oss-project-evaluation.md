# Pass 299 — OSS project evaluation: Hermes Agent, Shannon, OpenOutreach

Date: 2026-12-11
Repository: https://github.com/VlDMlNSh/developer-cloud-pool
Target default branch: `Основной`
Target SHA: `c0ab6a2e610901e3f070c59e895897416416c9a1`
Scope: read-only upstream research and architecture recommendation. No dependency installation, provider calls, dispatch, exploit execution, deployment, secret access, or runtime changes.

## Executive decision

| Project | Upstream snapshot | License | Decision for Contour A | Boundary |
|---|---|---|---|---|
| NousResearch/hermes-agent | main `7e0c21cc20e6498b69ad5e9b7efd98c895cd4b20`; release v1.0.1 (2026-12-10) | MIT (LICENSE verified) | ADAPT patterns; defer runtime PoC | Do not replace Pool Control Plane, scheduler, model router, or approved Gemini controller |
| KeygraphHQ/shannon | main `ccd96a286f635c6d1d7ccab1e353f7146ed81fc0`; release v3.7.0 (2026-12-02) | AGPL-3.0 (LICENSE verified) | ADAPT as optional security qualification tool, after sandbox/gates | Exploit testing only against isolated owned staging with explicit scope; never production |
| eracle/OpenOutreach | main `b010e720a1f241050246a420015623cc996f8f76` | Apache-2.0 (pyproject and LICENCE path verified) | REUSE selected workflow/CLI patterns only | Out of scope for Cloud Pool runtime; no outbound email, lead collection or mailbox integration |

This is a source/documentation review, not a PoC, dependency security audit, runtime qualification, or approval to deploy.

## 1. Hermes Agent

### What it provides
- General-purpose agent CLI/TUI and messaging gateway.
- Persistent memory/session search, user modeling, skill creation and iterative skill improvement.
- Tool system and MCP integration; README advertises 40+ tools.
- Cron/scheduled automations and parallel isolated subagents.
- Pluggable terminal/execution backends: local, Docker, SSH, Modal, Daytona, Vercel Sandbox and plugin backends.
- Multiple model providers and selectable model routes.
- Current upstream release v1.0.1 is dated 2026-12-10. Release notes describe a large release window (~311 merged PRs since v1.0.0), so pin immutable tags/SHAs and do not follow latest automatically.

### Fit
Strongest conceptual fit is the agent-execution/tooling layer and human interaction patterns. It could accelerate a later worker runtime, skill catalog, session UX and sandbox adapter. Its provider-agnostic routing and subagent facilities are useful references for the executor capability contract.

### Risks / incompatibilities
- Hermes is itself a broad agent runtime with its own tools, gateway, memory and automation. Adopting it wholesale would duplicate the Cloud Pool's Control Plane, durable scheduler, model router, quota ledger, audit and authority model.
- Its ability to execute terminal tools and spawn subagents increases blast radius. Must be constrained by per-task sandbox, immutable target SHA, least-privilege capabilities, network policy, filesystem allowlist and explicit approval for side effects.
- Hermes' own provider selection must not bypass the Pool Model Router, quota reservations, account identity boundaries, no-paid-fallback rule, or approved Gemini batch controller.
- No evidence was collected that Hermes' current provider matrix supports our exact approved Gemini-controller path or that its memory persistence satisfies our durability/recovery contracts.
- Nous Portal is a subscription product, not an assumed free route. It is excluded under free-only/no-paid-fallback policy.
- Upstream README/license indicates MIT source license; LICENSE contains an additional notice that forks must use their own Google Cloud OAuth client and cannot reuse Nous Research's OAuth client credentials. No upstream OAuth client IDs/secrets may be copied.

### Recommendation
ADAPT selected interfaces and patterns, not the whole platform:
1. Map Hermes tools/skills to a declarative, reviewed Pool capability registry.
2. Evaluate one Docker-backed terminal adapter as a worker sandbox candidate, not as the scheduler or authority.
3. Treat subagents as child tasks admitted by Pool contracts; preserve unique task IDs, account references, quotas, leases and artifacts.
4. Keep durable state in Pool-owned storage, never rely on Hermes session state as the system of record.
5. Before any PoC, inspect pinned source tree, dependency lockfiles, security policy, tool permission model, MCP trust boundaries and sandbox escape posture.

## 2. Shannon

### What it provides
- Source-aware security analysis, reconnaissance, attack-path generation, exploitation agents and evidence-based reporting.
- Reports only vulnerabilities with a demonstrated proof of concept; supports Markdown/PDF, JSON and SARIF.
- Resumable workspaces and GitHub/GitLab CI integration.
- Docker worker container; source mounted read-only and worker is ephemeral per README.
- BYOK/provider-agnostic model connectivity, including custom compatible endpoints and local model servers.
- Latest observed release v3.7.0 (2026-12-02); latest main SHA recorded above.
- README explicitly warns that Shannon actively executes exploits, must only target owned/explicitly authorized systems, and must not run against production.
- The documented GitHub Action requires a private repository, Docker + Compose v2, access to a running staging/dev target and a model-provider credential.

### Fit
This is the most directly useful candidate for Contour A's security qualification and future CI security gate. It can complement—not replace—static checks, contract tests, threat modeling and independent review. SARIF output may provide a standardized evidence handoff.

### Risks / incompatibilities
- AGPL-3.0 is a strong copyleft license. Any copying, modification, linking/integration, and network-facing service distribution model requires legal review of the exact use and source-disclosure obligations. Prefer isolated tool invocation with artifacts over embedding code; this is not legal advice.
- Shannon performs active exploitation. Running it against public production endpoints or shared infrastructure is prohibited by this project policy.
- Requires Docker, a reachable target and model-provider credentials; no evidence proves an available free model route, cyber-use eligibility, or zero-cost operation for our accounts.
- Shannon documentation notes provider cyber safeguards can interrupt scans; OpenAI/Anthropic access may require provider-specific clearance. xAI cyber use is documented as unsupported in the observed release.
- The official Action example uses a floating major tag and secret. Any future integration must pin immutable action commit/image digests, constrain permissions, and avoid forwarding broad repository credentials into the worker.
- A clean report is not proof of security; incomplete scans must remain distinguishable from completed zero-finding scans.

### Recommendation
ADAPT only as an opt-in, isolated security assessment job after Contour A's staging target and authorization contract exist:
1. Dedicated disposable staging environment with synthetic data, no production credentials and explicit URL/network allowlist.
2. Manual owner authorization bound to target SHA, staging deployment ID, scope and time window.
3. Read-only source mount; isolated ephemeral worker; egress restricted to the approved staging target and required provider endpoint.
4. Provider route must be explicitly qualified, quota-reserved, account-isolated and no-paid-fallback; otherwise mark NOT RUN.
5. Pin Shannon version, worker image digest, Action commit and all dependencies; generate SBOM and scan for vulnerabilities.
6. Ingest reports as untrusted artifacts; verify hashes, task binding, SARIF schema, provenance and scan completeness before audit ingestion.
7. Initially run manually on non-production staging; only later consider a non-blocking PR workflow, then a severity gate after false-positive/coverage qualification.
8. No Shannon execution in this pass.

## 3. OpenOutreach

### What it provides
- Python/Django CLI orchestration over two standalone packages: OpenOutFind and OpenOutSend.
- A shared configuration wizard and central settings registry.
- Explicit producer/consumer boundary using JSON Lines; separate CLIs can be piped together.
- Persistent local configuration/state and continuation semantics; exports CSV with reason/evidence fields.
- README documents free discovery but paid email resolution, and mailbox-based outbound email.
- Current pyproject declares Apache-2.0, Python >=3.12, exact child pins `openoutfind==1.0.1` and `openoutsend==3.1.0`; no release tags were returned.
- Legal notice describes third-party data services, paid enrichment, personal-data processing, sender compliance responsibilities and a maintainer-operated central contacts store. This requires careful privacy/data-flow review for any use.

### Fit
Not a Cloud Pool agent platform. Limited reusable ideas:
- Separate producer and consumer contracts with machine-readable JSONL.
- Explicit CLI exit semantics and resumable/idempotent operations.
- Human-readable reasons attached to decisions.
- One onboarding surface translating configuration into narrowly scoped child-process environment variables.

### Risks / incompatibilities
- B2B lead generation and outbound email are unrelated to Contour A; do not introduce these dependencies or data flows.
- Paid enrichment provider and mailbox SMTP credentials conflict with free-only scope and create personal-data, deliverability and legal obligations.
- The documented central contacts store is an external data-sharing boundary; no connection to our platform is justified.
- Persistent local config is not a substitute for Cloud Pool's durable shared workspace, encrypted credential vault or audit ledger.

### Recommendation
REUSE only the generic interface patterns (typed producer/consumer artifacts, JSONL contract, explicit status/exit codes, resumable idempotent CLI). Do not install OpenOutreach or its child packages in Cloud Pool.

## Cross-project architecture decisions

1. Cloud Pool remains the authority for task admission, scheduling, claims/leases/fencing, model routing, quota, credentials, permissions, audit and artifact provenance.
2. Hermes may become a constrained worker/tool runtime behind the Cloud Pool Resource Provider Interface; it cannot own admission or select credentials/providers independently.
3. Shannon may become an opt-in security executor behind a separate authorization capability and isolated staging resource class.
4. OpenOutreach is not a Contour A dependency; its contract patterns may inform artifact/CLI design without importing its business workflow.
5. No dependencies were added. No upstream code was copied. No credentials were accessed. No model calls, external outreach, exploits, dispatch, deployment, or paid services were used.

## Reuse-first decision register

| Candidate | Decision | Scope | Reason |
|---|---|---|---|
| Hermes Agent | ADAPT / PoC deferred | Tool/skill adapter, isolated worker backend patterns | Broad feature fit, but overlaps control plane and introduces large tool/permission surface |
| Shannon | ADAPT / gated evaluation | Optional staging security qualification | High value for security evidence; active exploit capability and AGPL require strict isolation/legal review |
| OpenOutreach | REUSE patterns only | JSONL producer/consumer, CLI idempotency/status | Core domain and paid services do not fit Cloud Pool |

## Qualification gates before any implementation
- Pin exact upstream commit/tag and verify signatures/provenance where available.
- Inspect full dependency manifests/lockfiles and license notices.
- Produce SBOM; run dependency and static security scans.
- Build a no-secret offline PoC first.
- Add contract tests for authority, account isolation, quota, cancellation, timeout, retry, lease fencing and artifact provenance.
- Verify free resource and provider eligibility; no paid fallback.
- Obtain security review; for Shannon, also obtain legal review of AGPL implications and explicit staging-only authorization.
- Keep production deployment and live provider calls disabled until separate authorization.

## Sources
- Hermes repository: https://github.com/NousResearch/hermes-agent
- Hermes LICENSE: https://github.com/NousResearch/hermes-agent/blob/main/LICENSE
- Hermes v1.0.1 release: https://github.com/NousResearch/hermes-agent/releases/tag/v1.0.1
- Shannon repository: https://github.com/KeygraphHQ/shannon
- Shannon LICENSE: https://github.com/KeygraphHQ/shannon/blob/main/LICENSE
- Shannon v3.7.0 release: https://github.com/KeygraphHQ/shannon/releases/tag/v3.7.0
- Shannon README (architecture, requirements, safeguards): https://github.com/KeygraphHQ/shannon/blob/main/README.md
- OpenOutreach repository: https://github.com/eracle/OpenOutreach
- OpenOutreach pyproject: https://github.com/eracle/OpenOutreach/blob/main/pyproject.toml
- OpenOutreach legal notice: https://github.com/eracle/OpenOutreach/blob/main/LEGAL_NOTICE.md
