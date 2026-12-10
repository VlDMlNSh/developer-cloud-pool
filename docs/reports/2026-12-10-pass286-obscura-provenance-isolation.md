# Pass 286 — Obscura v0.2.9 provenance and browser isolation gate

Date: 2026-12-10

## Status

**VERIFIED (read-only upstream review):** Obscura release metadata, tag object, target commit signature status, published artifact digests, release notes, upstream Security Policy, and current Cloudflare Browser Run published Free limits.

**DECISION: HOLD / POC CANDIDATE ONLY — NOT QUALIFIED, NOT INTEGRATED.** No Obscura binary was downloaded, installed, built, or executed. The current GitHub-hosted runner has not demonstrated a portable Chromium-compatible OS sandbox; Pass 283 recorded a fail-closed sandbox launch. Obscura's own Security Policy says in-process V8 hardening is not a substitute for OS-level isolation and restricted networking.

## Target and scope

- Cloud Pool repository: `VlDMlNSh/developer-cloud-pool`.
- Canonical branch `Основной`: `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Working branch: `ops/agent-browser-runner-setup-2026-12-10`.
- Target SHA before this docs-only pass: `ec1cca3f6173304ce4e5665321a8e3a3178f6292`.
- Scope: read-only release provenance/security review; define a bounded future qualification matrix; document findings.
- Explicit exclusions: no artifact download, binary execution, build, service deployment, browser session, secret access, provider call, agent dispatch, merge, or production change.

## Reuse First / upstream evidence

Project: https://github.com/h4ckf0r0day/obscura

- License: Apache-2.0, as declared by upstream workspace manifest.
- Release: `v0.2.9`, published 2026-12-10T13:15:33Z.
- Annotated tag object: `8672589f0e34324ee82082978c8ba3c04275f1e8`; tag verification result: **unsigned**.
- Tag target commit: `96b49561f5682443c560bd602829360d81b7b25f`; GitHub commit verification: **verified=true**, reason `valid`.
- Release metadata says `immutable=false`; release was authored/published by `github-actions[bot]`.
- Linux x86-64 standard archive digest reported by GitHub release API: `sha256:c96b3997f6a9993b113d3f680d4c0799583dace51bc6329803b34d9ec9c71b25`.
- Release also includes `SHA256SUMS` (API digest `sha256:e3c57542291e878a697ff7a0e27a381067c4474177752d6ec1c9c3c30b02597c`). No local download/re-hash was performed. A signed build attestation was not verified; the GitHub connector did not expose the queried attestation endpoint. Do not interpret this as proof that no attestation exists.
- Upstream release notes report successful release matrix / packaging and smoke checks, 3,093 render tests (61 skipped), and hosted policy/core/performance checks. This is upstream evidence only, not independent verification of the binary or Cloud Pool compatibility. Release workflow references: [publish](https://github.com/h4ckf0r0day/obscura/actions/runs/48548454897), [release matrix](https://github.com/h4ckf0r0day/obscura/actions/runs/48539037847), [hosted CI](https://github.com/h4ckf0r0day/obscura/actions/runs/48538964798).
- v0.2.9 adds named browser identities (including saved proxy/browser settings/storage directory), opt-in persistent JS fingerprint seeds, and stealth OS selection. Those capabilities are out of scope and must remain disabled. Do not persist identities, cookies, profiles, proxy credentials, or fingerprints in the Cloud Pool.
- Upstream `SECURITY.md` explicitly states that arbitrary page JavaScript runs in-process through V8; watchdogs/deadlines and default private/loopback egress blocking do not contain native code execution through a V8 exploit. For untrusted/adversarial input it requires OS-level container/VM isolation and restricted networking. Private-network access is an explicit opt-in and must not be enabled for this project.
- Upstream also identifies SSRF/egress, availability, memory safety, cross-session data exposure, and TLS/identity correctness as its security scope.

## Assessment

1. **Tag provenance: PARTIAL.** The commit is cryptographically verified by GitHub, but the release tag itself is unsigned and release immutability is false.
2. **Artifact integrity: PARTIAL.** GitHub provides asset SHA-256 metadata and a SHA256SUMS asset; no independent local hash comparison or signed attestation verification was performed.
3. **Runtime isolation: BLOCKED.** The runner's earlier Docker Chromium sandbox proof failed closed because Chromium could not launch its sandbox. Obscura's V8 watchdog is not an OS isolation boundary.
4. **Network isolation: NOT VERIFIED.** Application-level private-range denial is not an egress firewall. Need a separate OS/VM boundary with deny-by-default egress, DNS and redirect controls.
5. **CDP security: NOT VERIFIED in Cloud Pool.** Upstream documentation/release notes describe bearer-token, Host and Origin controls; they still require exact configuration and negative tests in the intended deployment.
6. **Session separation/state: NOT VERIFIED.** No Cloud Pool integration exists. v0.2.9 identities/persistent state increase the risk and are excluded.
7. **Cost/plan: external baseline only.** Cloudflare Browser Run official documentation lists Workers Free at 10 browser minutes/day, 3 concurrent Browser Sessions, 1 new instance every 20 seconds and 60-second browser timeout. The connected account's actual plan, remaining allowance, entitlement and token permissions remain NOT VERIFIED.

## Future qualification matrix (not executed)

| Gate | Required evidence | Current status |
|---|---|---|
| Source/release pin | reviewed commit SHA, signed tag or independently verified provenance, immutable release reference | PARTIAL |
| Artifact | download only after approval; verify SHA-256 against independently obtained manifest; record artifact digest | NOT RUN |
| Runtime boundary | dedicated non-root process in isolated VM/container; read-only root; no host socket/mount; cap-drop; seccomp/AppArmor; CPU/RAM/PID/deadline limits | BLOCKED |
| Egress | default-deny at OS/network layer; explicit public destination allowlist; DNS answer and redirect revalidation; deny loopback/private/link-local/metadata ranges | NOT RUN |
| CDP endpoint | loopback-only where possible; otherwise strong bearer authentication, Host/Origin allowlist, no public unauthenticated listener | NOT RUN |
| Session isolation | one process/container and ephemeral profile per session; no cross-session cookies/storage/cache; deterministic cleanup | NOT RUN |
| Data handling | no credentials, secrets, personal data, persistent identities, uploads, downloads, or form submission | NOT RUN |
| Availability | bounded navigation, script, response, DOM, screenshot, memory and CPU budgets; kill/recycle on timeout | NOT RUN |
| Compatibility | synthetic public fixture; CDP connect/auth; navigation; frames; events; close/reconnect; Playwright contract | NOT RUN |
| Independent review | reviewer checks exact pinned source, artifact provenance, runtime and network boundary | NOT RUN |

The first future test must use synthetic pages and no credentials. It must prove negative behavior (blocked private destinations, redirect and subresource egress, unauthenticated CDP, cross-session state leakage) as well as ordinary public-page navigation. No stealth, fingerprint manipulation, proxy rotation, private-network opt-in, or anti-detection behavior is permitted.

## Cloud Pool state / governance

- Working branch HEAD before documentation: `ec1cca3f6173304ce4e5665321a8e3a3178f6292`.
- PR #246: OPEN / DRAFT / UNMERGED; after docs commits head `669360ed9865a00c8d2e947ea14789a78523a5fe`; base SHA `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`; 95 commits / 50 files; `mergeable=false`; formal reviews 0.
- Before the docs-only pass, pre-doc target `ec1cca3f6173304ce4e5665321a8e3a3178f6292` had push Agent Browser Runner Smoke run `48566140272` SUCCESS. After the Pass 286 documentation commits, the final docs HEAD has no exact-head push or pull_request runs returned; combined commit status is empty. Final-HEAD CI NOT VERIFIED.
- PR #247 remains OPEN / UNMERGED; it removes two accidental Pass 275 documents from canonical branch.
- Issue #239 remains OPEN; OAuth-start abuse/rate-limit, browser response-header and Worker/AuthStore integration-test acceptance criteria remain unresolved.
- Canonical Gemini controller workflow was not found by repository code search; all four agent dispatches remain NOT RUN. No alternate dispatch path used.
- No code/runtime/workflow changes, no third-party artifacts installed, no secrets read, no model/provider calls, no Cloudflare resource mutation, no merge/deployment/production operation.

## Metrics

- Actual engineering time: NOT MEASURED.
- Completion percentage: NOT REPORTED.
- Tests run in Cloud Pool during this pass: none (documentation/research-only).
- Defects introduced: none known; no code changed.
- Critical path: portable OS isolation and restricted egress; independent review; then decide between a remote managed browser route and an isolated local runtime.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.

## Next step

Pass 287: read-only verify the connected Cloudflare account's Workers plan, Browser Run entitlement/usage visibility and API token scope without reading token values or creating a browser session. If the free allowance is confirmed, prepare a quota-capped, no-secret CDP compatibility PoC plan against the managed browser. If entitlement or scope cannot be verified, keep it NOT VERIFIED and do not create sessions.

Canonical MediaHub OS map (reference only; no Contour B work): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
