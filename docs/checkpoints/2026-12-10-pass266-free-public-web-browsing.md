# Pass 266 checkpoint — Free public web browsing (2026-12-10)

- Canonical target: `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Working branch: `ops/agent-browser-runner-setup-2026-12-10`; Pass 266 implementation/config SHA: `17091ae302eda13dbf02ca2c8a07ea1b27a07f6c`.
- PR #246: OPEN / DRAFT / UNMERGED; no formal reviews or inline threads.
- Config: `.agent-browser/free-web-surfing.json`; action policy: `.agent-browser/public-read-only-policy.json`; workflow: `.github/workflows/agent-browser-public-web.yml`.
- Profile: Agent Browser 0.45.0 + managed Chromium; HTTPS only; curated allowlist (example.com, github.com, wikipedia.org, developer.mozilla.org, cloudflare.com, agent-browser.dev, stackoverflow.com + selected subdomains); output capped at 30,000 chars with content boundaries; no auth state, form fill, eval, upload/download or persistent state.
- Link clicks are allowed for navigation; this is read-focused, not a hard read-only guarantee.
- Public website smoke [48412354007](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48412354007) SUCCESS, job 148691502780: opened https://example.com/ and generated a 1,284-character snapshot after allowlist + public-DNS validation.
- Runner smoke push [48412354087](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48412354087) SUCCESS; PR [48412367445](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48412367445) SUCCESS.
- Pool Contract Validation [48412366835](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48412366835) SUCCESS.
- Doctor: 8 PASS / 1 optional FFmpeg warning / 0 FAIL. Agent Browser 0.45.0; Chrome for Testing 160.0.8195.19.
- First browse attempt #48411872410 failed because policy denied `get title`; fixed by using the already-allowed snapshot. Final workflow passed on final config SHA.
- GitHub-hosted standard runner in this public repository is free per GitHub billing documentation. Runner and browser session are ephemeral; manual dispatch with a user-selected URL remains NOT RUN.
- DNS check is point-in-time; browser domain allowlist is not an OS firewall. No credentials, cookies, secrets, provider calls, model calls, deployments, or SentinelX changes.
- SentinelX: 0 connected hosts; Mac mini OFFLINE; mh-dev-01/mh-dev-02 DISABLED; slot not consumed.
- Active ruleset #26550182 applies to `refs/heads/Основной`; PR required, zero approvals required, review-thread resolution required, no bypass actors.
- Contour A remains BLOCKED / NOT ACCEPTED; Contour B remains BLOCKED.

Full report: [Pass 266](../reports/2026-12-10-pass266-free-public-web-browsing.md).
Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
