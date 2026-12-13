# ADR-002 — Agent Browser on ephemeral GitHub Runner with SentinelX control bridge

**Date:** 2026-12-13  
**Status:** ACCEPTED AS TARGET ARCHITECTURE; implementation NOT RUN  
**Scope:** Contour A only. No physical compute and no persistent browser host.

## Context and verified existing work

- Issue [#5](https://github.com/VlDMlNSh/developer-cloud-pool/issues/5) already establishes GitHub-hosted ephemeral runners as the browser compute target and rejects physical hardware as a runtime dependency.
- PR [#246](https://github.com/VlDMlNSh/developer-cloud-pool/pull/246) contains a pinned Agent Browser 0.45.0 implementation on `ubuntu-24.04`, a curated public-domain allowlist and default-deny action policy. It is OPEN/DRAFT/UNMERGED and based on a stale canonical SHA.
- PR #246 latest observed head: `f95e34bd2839e455209f26122a18bf65fb8d5192`. Exact-head runner smoke run `48598807321` succeeded. The public-page browse run `48412354007` succeeded on an older SHA `17091ae302eda13dbf02ca2c8a07ea1b27a07f6c`; it is not latest-head evidence.
- The browser workflow is not yet on default branch `Основной`; therefore its `workflow_dispatch` path is not yet available from the default branch.
- SentinelX live inventory: Free plan, one active-host slot, 0 active and 1 available. Previously enrolled physical hosts are offline/disabled. No GitHub runner is currently connected.
- TinyFish browser execution is unavailable because its wallet balance is negative. Cloudflare Browser Run entitlement and usage are NOT VERIFIED.

## Decision

1. **Compute:** run Agent Browser only inside a standard ephemeral GitHub-hosted `ubuntu-24.04` Actions job. Reuse the pinned upstream Agent Browser release; do not build a custom browser runtime.
2. **Control:** use SentinelX as a temporary remote command/control channel to the active GitHub-hosted runner, by enrolling the runner agent during that same bounded Actions job. The SentinelX Free one-host slot is the intended single active host. Do not use the Mac mini or any physical server.
3. **Lifecycle:** the runner and SentinelX connection are ephemeral. The SentinelX enrollment code is one-time. The job must remain alive while the assistant uses SentinelX commands; when the job ends, the runner is destroyed and the host disconnects. Do not represent this as a persistent server or reusable host identity.
4. **Credential boundary:** pass the one-time enrollment code only through a dedicated GitHub Actions secret/environment, never through workflow inputs, command-line literals, logs, artifacts, caches, browser environment, or prompts. Mint the code only when the workflow is ready to run. Never persist the enrolled host's private credential across runner jobs unless SentinelX documents and verifies a supported lifecycle.
5. **Session limits:** one workflow at a time; one active SentinelX host; hard timeout below the GitHub-hosted runner limit; clean browser profile per task; bounded output and artifact retention; no repository write token in the browser process.
6. **Capability verification:** before using SentinelX, require the exact GitHub runner to appear online, inspect full capabilities and allowlist, verify only the required browser/runtime commands are allowed, and test a harmless command. If the runner is not online or policy is broader than required, do not use it.
7. **Browser policy:** public-page browsing only by default, with the existing curated domain allowlist and default-deny action policy. No cookies, authenticated profiles, secret access, uploads, downloads, arbitrary shell, or unrestricted navigation. Do not use Chromium `--no-sandbox` as a workaround.
8. **Fallback:** if SentinelX enrollment cannot be safely injected or its agent cannot run on the ephemeral runner, use the direct GitHub Actions Agent Browser workflow for bounded public browsing. Do not fall back to physical hosts, TinyFish, Cloudflare Browser Run, paid services, or a persistent external VM.

## Why this resolves the previous loop

- Agent Browser itself is already implemented and smoke-tested on GitHub-hosted runners; do not repeat package/OSS discovery or rebuild it.
- TinyFish is a closed route until positive wallet evidence changes; never retry or request payment.
- Cloudflare Browser Run is not needed for this route and remains unverified for cost/quota; do not use it as a fallback.
- SentinelX currently has an available Free slot, but no runner is enrolled. The only approved target is a temporary GitHub-hosted runner session, not an owner device.
- The SentinelX bridge is a separate implementation task. It is not complete merely because the Agent Browser smoke passed.

## Implementation Definition of Done

- A dedicated workflow runs on a GitHub-hosted runner and serializes access with concurrency=1.
- The one-time SentinelX enrollment code is consumed without appearing in logs or artifacts.
- SentinelX inventory shows exactly one active GitHub-hosted runner for the session; no physical host is activated.
- Full SentinelX capabilities/allowlist prove least privilege for the Agent Browser task.
- SentinelX can execute a bounded browser command against an approved public test domain and return a bounded snapshot.
- Browser profile and temporary files are removed at task completion.
- Runner job terminates within its configured hard timeout; SentinelX host becomes offline afterwards.
- Exact-head CI, policy tests, redaction checks and evidence digests pass.
- No paid usage, Cloudflare Browser Run session, TinyFish call, production mutation or physical host use occurs.

## Current status and next action

**NOT RUN:** SentinelX runner enrollment bridge, because no one-time enrollment code has been minted and no GitHub Actions secret has been configured. This is intentionally deferred until the workflow is implemented and ready for one bounded run. No host is currently connected.

Next: implement the workflow and static tests on a small branch based on the live canonical `Основной` SHA; then request the one-time owner action only when the exact workflow and code are ready.
