# Pass 285 — OSS evaluation: ICM Architect, Firecrawl, Decepticon, Basalt, Obscura

Date: 2026-12-10

## Status

**VERIFIED:** repository metadata, default branch HEAD, working branch HEAD, PR inventory, current upstream licenses and published project descriptions/releases for all five candidates. Read the ICM Architect skill, Firecrawl self-hosting contract, Basalt README, Obscura README/security policy/release history, and Decepticon public architecture summary.

**ADOPT (method only):** ICM Architect's small contracts, explicit inputs/outputs/checks, factory/product separation, and cold-start Walk Test for per-task workspaces and engineering evidence. Do not replace Cloud Pool's durable scheduler or multi-agent orchestration.

**POC CANDIDATE:** Obscura v0.2.9 as a Chromium-independent browser engine candidate. Its own security policy explicitly says it executes untrusted page JavaScript through V8 and that in-process hardening is not OS-level isolation. A dedicated OS/container boundary and restricted egress remain mandatory. The v0.2.9 release adds identity/fingerprint/stealth features; do not enable stealth, anti-detection, proxy rotation, or fingerprint manipulation for this project. Test only ordinary authorized browser automation.

**DEFER:** Firecrawl pending a concrete web-ingestion use case, AGPL-3.0 review, and secure service/persistence design. The self-hosted Compose baseline includes API/workers, Playwright, Redis, RabbitMQ and NuQ PostgreSQL; documentation says API authentication is disabled by default and Compose does not define persistence volumes for those services. It is not a free, zero-ops add-on.

**PHASE C ONLY:** Basalt v0.7.2 is a local inference engine requiring NVIDIA Blackwell hardware (sm_120/sm_121), CUDA 13 and substantial RAM. It is not a cloud-first dependency and no compatible GPU was verified.

**RESTRICTED / NOT INTEGRATED:** Decepticon is an autonomous offensive red-team agent. Its published workflow includes exploitation, privilege escalation, lateral movement and C2, and its orchestrator controls a Kali sandbox through the Docker socket. This is not suitable as a general Cloud Pool worker or for broad agent credentials. No offensive engagements or tool execution performed. Defensive architecture ideas such as explicit engagement authorization and separate management/operation networks may be studied independently, without importing offensive capabilities.

No third-party project was installed, vendored, deployed, or executed. No secrets were read. No agent was dispatched. No code or runtime changes were made.

## Target and repository state

- Repository: `VlDMlNSh/developer-cloud-pool`.
- Canonical/default branch `Основной` HEAD: `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Working branch: `ops/agent-browser-runner-setup-2026-12-10`.
- Working target SHA: `3e835b8fab9b363c255c916b368834cabf46e383`.
- PR #246: OPEN / DRAFT; head `3e835b8fab9b363c255c916b368834cabf46e383`; base `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`; 89 commits / 46 changed files; 0 formal reviews. It remains stale against canonical HEAD.
- PR #247: OPEN; head `72addb0c12806b60f48e39920d627696cb7e563f`; base canonical `c0ab6a2e610901e3f070c59e895897416416c9a1`; removes two Pass 275 docs.
- Other open PRs include #244, #243, #242, #241, #240, #238, #237, #236 and older stacked work; do not merge or rebase as part of this OSS review.
- Open issue #239 remains the OAuth abuse / browser response-header qualification blocker.
- Active ruleset #26550182 protects canonical branch with PR required and review-thread resolution. The last known ruleset snapshot had 0 required approvals; independent review is still missing.
- Latest canonical commit from default-branch commits API: `c0ab6a2e610901e3f070c59e895897416416c9a1` at 2026-12-10T08:22:18Z.
- Cloud Pool controller search for `.github/workflows/gemini-batch-dispatch-controller.yml` returned no indexed match; no four-agent dispatch was attempted. Agent runs: NOT RUN.

## Candidate evaluation

### 1. RinDig/icm-architect — ADOPT methodology

- Repository: https://github.com/RinDig/icm-architect
- License: MIT; latest observed push 2026-10-24; no GitHub release published in the queried release list.
- Current repository metadata at review: 10,814 stars, 1,031 forks, 31 open issues. Popularity is not a quality/security proof.
- Skill is plain-file Agent Skills content with `SKILL.md`, references, templates and optional Python scripts.
- Useful invariants: one folder/one job, small entry catalog, numbered sequencing, explicit folder contracts, factory/product separation, bounded context loading, status-on-disk, templates, and cold-start Walk Test.
- Its own guardrails state it is not a replacement for framework code when real-time multi-agent collaboration, high concurrency or automated mid-pipeline branching are required.
- Decision: ADOPT the methodology for bounded task workspaces, research dossiers, evidence manifests and per-agent output contracts. Do not restructure the existing repository or giant Context Window in-place; ICM's own restructure process requires inventory, referrer analysis and owner approval before moves.
- Integration status: NOT INSTALLED. No skill was copied to runner/agent directories.

### 2. firecrawl/firecrawl — DEFER

- Repository: https://github.com/firecrawl/firecrawl
- Main project license: AGPL-3.0; some SDKs/UI components are MIT. Component-specific licensing must be checked before redistribution or embedding.
- Repository metadata at review: pushed 2026-12-10; 218,866 stars; 11,542 forks; 920 open issues.
- Supports Firecrawl Local, hosted Firecrawl Cloud, and self-hosting. Local advertises no signup/API key for basic local use; Cloud adds managed scale and features.
- Self-host Compose stack includes API, workers, Playwright, Redis, RabbitMQ, NuQ PostgreSQL and optional FoundationDB. Self-host documentation explicitly says the baseline disables API authentication by default and does not define persistent volumes for core state stores.
- Decision: DEFER the full service. Reconsider Firecrawl Local as an isolated research adapter only if native browsing/retrieval is insufficient and a repeatable ingestion requirement is approved. For any service deployment, require authentication, TLS, private dependency ports, persistent storage, backup/restore, rate limits, robots.txt/ToS compliance, prompt-injection isolation, PII controls and an AGPL review.
- Do not introduce Firecrawl Cloud or any paid fallback. Free quota and current service terms were not verified.

### 3. BitterSecurity/Decepticon — RESTRICTED / NOT INTEGRATED

- Repository: https://github.com/BitterSecurity/Decepticon
- License: Apache-2.0; latest queried release v2.2.2 (2026-10-28); repository pushed 2026-12-09.
- Public README describes a 16-agent autonomous red-team system with exploitation and post-exploitation phases, including privilege escalation, lateral movement and C2.
- Published architecture separates management and sandbox networks, but the orchestrator controls sandbox workloads through Docker socket access.
- Decision: do not install as a generic worker, do not expose Docker socket to Cloud Pool agents, and do not attach shared GitHub/Cloudflare/model credentials. The offensive workflow and broad tool authority are incompatible with the current least-privilege worker boundary.
- Safe reuse limited to high-level defensive design concepts: explicit target authorization, engagement scope, separation of management and test networks, immutable audit records and human approval. No offensive execution or exploit guidance was performed.

### 4. jesdga95/basalt — PHASE C ONLY

- Repository: https://github.com/jesdga95/basalt
- License: MIT; latest queried release v0.7.2 (published 2026-12-09); repository pushed 2026-12-10.
- Local inference server exposes OpenAI- and Anthropic-compatible APIs.
- Requirements include NVIDIA Blackwell GPU (sm_120 or supported sm_121 systems), CUDA 13, CMake/Ninja toolchain and enough host RAM for model experts not resident in VRAM.
- Decision: do not add to Cloud Pool's critical path. Cloud-first baseline must not depend on a physical Blackwell GPU. Re-evaluate only in Phase C after Contour A ACCEPTED and compatible hardware is explicitly available. Any later model qualification must include license review for each model pack, reproducible benchmark, API auth, quota accounting and isolation.

### 5. h4ckf0r0day/obscura — POC CANDIDATE

- Repository: https://github.com/h4ckf0r0day/obscura
- License: Apache-2.0; latest release observed v0.2.9 published 2026-12-10; repository pushed 2026-12-10.
- Rust workspace exposes V8 JavaScript, CDP, Playwright/Puppeteer-compatible control, MCP, renderer and a dedicated SSRF crate.
- Security policy: page JavaScript is untrusted and runs through V8; in-process hardening is not a substitute for OS-level isolation. The project calls for container/VM isolation and restricted networking when processing adversarial input at scale. It has no published security advisories in the inspected policy, which is not proof of absence of vulnerabilities.
- Default network policy blocks private and loopback ranges; explicit opt-in can disable that guard. Never enable private-network access in shared agent runtime.
- v0.2.9 adds persistent browser identities and stealth/fingerprint features. These are out of scope; use a standard build and ordinary browser identity only. No stealth mode, fingerprint alteration, proxy rotation or detection-evasion behavior.
- Decision: POC candidate to compare against Cloudflare Browser Run. Do not assume it can safely run directly on the hosted runner: it still executes untrusted JS and requires OS-level isolation, egress controls, process deadlines, resource limits, CDP auth and cross-session isolation. The current runner's AppArmor/user-namespace restrictions are not solved merely by replacing Chromium.
- Required PoC: pinned signed release and checksum; reproducible build; license/dependency audit; isolated non-root process/container; no Docker socket or secrets; restricted egress with DNS/IP rebinding controls; CDP bearer authentication; no private-network opt-in; strict CPU/memory/time caps; per-task profiles and storage; cross-session isolation tests; browser compatibility suite against known synthetic pages; cleanup and artifact provenance. Run only after an approved safe runtime boundary exists.

## Proposed agent allocation (assignment design only; NOT DISPATCHED)

| Role | Proposed project/method | Bounded responsibility | Excluded authority |
|---|---|---|---|
| Agent 1 — Research & Implementation | ICM Architect; Firecrawl (deferred) | Build task workspace contracts; assess web-ingestion adapter and source provenance | No broad credentials; no external crawling until policy gate |
| Agent 2 — Testing & Quality | ICM contracts; Obscura PoC | Create cold-start walk tests, browser compatibility and session-isolation test plans | No offensive testing; no secret access |
| Agent 3 — Security & Governance | ICM evidence contracts; Obscura security policy; Decepticon architecture (read-only) | Threat model, SSRF/egress review, supply-chain and license checks | Do not run Decepticon or grant Docker socket |
| Agent 4 — Independent Architecture & Performance | Obscura vs Cloudflare Browser Run; Basalt (Phase C research only) | Independent architecture comparison and cost/performance methodology | No deployment, GPU dependency or paid fallback |

Dispatch status for all four: **NOT RUN**. The Cloud Pool repository did not return a match for the required approved Gemini controller workflow; no alternate dispatch path used.

## Architecture decisions

1. ICM is a documentation/workspace discipline, not the task engine. Durable queue, scheduler, claims, leases, fencing, retries, state store and four-agent controller remain code-level responsibilities.
2. Obscura is a candidate browser engine, not an assumed Chromium drop-in. Evaluate it alongside Cloudflare Browser Run. Neither is qualified yet.
3. Firecrawl is a potential ingestion adapter, not a browser runtime or durable scheduler.
4. Decepticon must not be connected to general-purpose worker credentials or Docker control.
5. Basalt remains a future physical-resource provider and cannot be a cloud-first prerequisite.

## Evidence / tests

- GitHub repository metadata fetched for all five candidates.
- ICM SKILL.md and MIT license read.
- Firecrawl SELF_HOST.md read.
- Basalt README and latest release v0.7.2 inspected.
- Obscura README, Cargo workspace, SECURITY.md, release history and v0.2.9 release metadata inspected.
- Decepticon README, Apache-2.0 license and release metadata inspected.
- No third-party binaries built or run. No test suites run. No deployment. No quota consumption. No agent dispatch.
- Code changes: 0. Runtime changes: 0. Secrets read: 0.

## Metrics, risks and blockers

- Actual engineering time: NOT MEASURED.
- Completion percentage: NOT REPORTED.
- Performance change: NOT MEASURED.
- New defects: none introduced by this documentation-only pass.
- Risks: Obscura V8/SSRF isolation; Firecrawl AGPL and unauthenticated/non-persistent baseline; Decepticon offensive scope and Docker socket; Basalt hardware dependence; ICM over-structuring risk.
- Critical path remains Cloud Pool browser runtime qualification, owner admission/security boundaries, durable execution, state recovery, agent controller and independent acceptance.
- Contour A: BLOCKED / NOT ACCEPTED.
- Contour B: BLOCKED.

## Next mission

Pass 286: run a bounded, non-deploying Obscura qualification review against the current browser runtime contract and compare it with Cloudflare Browser Run. First verify pinned v0.2.9 artifact digest/signature and inspect the latest release security notes. Then define a test matrix for CDP auth, SSRF deny-by-default, resource deadlines, no-secret execution and per-session isolation. Do not build or run the binary until the runner OS-isolation and restricted-egress boundary is proven.

Canonical MediaHub OS map (reference only; Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
