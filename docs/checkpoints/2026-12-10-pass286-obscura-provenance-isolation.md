# Pass 286 checkpoint — Obscura v0.2.9 provenance and isolation

Date: 2026-12-10

- Status: **VERIFIED** read-only upstream review; Obscura remains **POC CANDIDATE ONLY / NOT QUALIFIED / NOT INTEGRATED**.
- Cloud Pool canonical `Основной`: `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Working branch: `ops/agent-browser-runner-setup-2026-12-10`.
- Target before docs-only pass: `ec1cca3f6173304ce4e5665321a8e3a3178f6292`.
- Obscura release `v0.2.9`, published 2026-12-10T13:15:33Z; target commit `96b49561f5682443c560bd602829360d81b7b25f` is GitHub-signature verified.
- Annotated tag `8672589f0e34324ee82082978c8ba3c04275f1e8` is **unsigned**; release `immutable=false`. Asset SHA-256 values are published in GitHub API metadata, but no local re-hash or signed attestation verification was performed.
- Upstream Security Policy states arbitrary JS executes in-process through V8 and requires OS-level isolation plus restricted networking for adversarial input. This does not remove Pass 283's runner sandbox blocker.
- v0.2.9 adds named identities, persistent fingerprint seeds and stealth platform selection; all excluded from Cloud Pool scope.
- No binary downloaded, installed, built or executed. No service, browser session, secrets, model calls or agent dispatch.
- Cloudflare Browser Run published Workers Free limits: 10 minutes/day, 3 concurrent browser sessions, one new browser per 20 seconds, 60-second timeout. Account-specific plan/entitlement/remaining quota/token scope NOT VERIFIED.
- Pre-doc target `ec1cca3f6173304ce4e5665321a8e3a3178f6292` had push smoke run `48566140272` SUCCESS. After Pass 286 docs commits, final docs HEAD has no exact-head push or PR-event runs returned; combined commit status empty; final-HEAD CI NOT VERIFIED.
- PR #246 OPEN/DRAFT/UNMERGED, final docs head `669360ed9865a00c8d2e947ea14789a78523a5fe`, base `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`, 95 commits / 50 files, mergeable=false, formal reviews 0. PR #247 OPEN/UNMERGED.
- Issue #239 OPEN. Gemini controller not found; all agent roles NOT RUN.
- No code/runtime/workflow changes. Actual time NOT MEASURED; completion % NOT REPORTED; no new defects known.
- Report: [Pass 286 Obscura provenance and isolation](../reports/2026-12-10-pass286-obscura-provenance-isolation.md).
- Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.
- Next: Pass 287, read-only verify Cloudflare Workers plan, Browser Run entitlement/usage visibility and token scope; no session creation until verified.
- Canonical MediaHub OS map (reference only): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
