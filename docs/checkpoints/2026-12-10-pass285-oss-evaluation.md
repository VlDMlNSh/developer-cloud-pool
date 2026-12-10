# Pass 285 checkpoint — OSS evaluation

Date: 2026-12-10

- Canonical Cloud Pool branch Основной HEAD: `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Working branch: `ops/agent-browser-runner-setup-2026-12-10`.
- Target SHA before docs pass: `3e835b8fab9b363c255c916b368834cabf46e383`.
- PR #246 OPEN/DRAFT; 89 commits / 46 files; 0 formal reviews; base `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- PR #247 OPEN; head `72addb0c12806b60f48e39920d627696cb7e563f`; base canonical.
- Open Issue #239 remains OAuth abuse / browser response-header qualification blocker.
- ICM Architect (MIT): ADOPT methodology for bounded task workspaces, contracts, evidence and cold-start Walk Test. Do not replace durable scheduler/multi-agent orchestration; no in-place restructure.
- Firecrawl (AGPL-3.0 main project): DEFER. Full self-host stack includes API/workers, Playwright, Redis, RabbitMQ and PostgreSQL; default API auth disabled and Compose baseline has no persistent volumes.
- Decepticon (Apache-2.0): RESTRICTED / NOT INTEGRATED. Autonomous offensive red-team capabilities; Docker socket control over sandbox. No agent install, no offensive execution, no shared credentials.
- Basalt (MIT) v0.7.2: PHASE C ONLY; NVIDIA Blackwell + CUDA 13 hardware requirement; not a cloud-first dependency.
- Obscura (Apache-2.0) v0.2.9: POC CANDIDATE against Cloudflare Browser Run. V8 executes untrusted page JS; upstream security policy requires OS-level isolation and restricted networking. SSRF private-network block must remain enabled. Do not enable stealth/fingerprint/proxy evasion features.
- Proposed allocation: Agent 1 ICM/workspace and Firecrawl assessment; Agent 2 contract and Obscura compatibility tests; Agent 3 defensive security/license/SSRF review (Decepticon read-only architecture only); Agent 4 independent Obscura vs Cloudflare comparison and Basalt Phase C research. All four NOT DISPATCHED.
- Required Cloud Pool Gemini controller workflow was not found by repository code search; no alternate dispatch path used.
- No third-party code installed, vendored, built or executed. No code/runtime changes, no secrets read, no quota used, no tests run.
- Actual time NOT MEASURED; completion % NOT REPORTED; performance change NOT MEASURED.
- Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.
- Report: [Pass 285 OSS evaluation](../reports/2026-12-10-pass285-oss-evaluation.md).
- Next: Pass 286, inspect Obscura v0.2.9 release provenance/security notes and define a no-secret browser qualification matrix; no build/run before OS isolation and egress boundary are proven.
- Canonical MediaHub OS map (reference only): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
