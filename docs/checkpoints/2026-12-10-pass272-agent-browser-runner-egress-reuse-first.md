# Pass 272 checkpoint — Agent Browser runner egress architecture (2026-12-10)

- Pass: 272
- Scope: Reuse First architecture assessment only; no runtime or workflow changes.
- Repository: `VlDMlNSh/developer-cloud-pool`
- Working branch: `ops/agent-browser-runner-setup-2026-12-10`
- Starting HEAD: `cf172007dbde55c39a4ffc4b555297902ffd8fce`
- Canonical `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`
- PR #246: OPEN / DRAFT / UNMERGED; 0 formal reviews, 0 review threads.
- Exact-head CI on `cf172007dbde55c39a4ffc4b555297902ffd8fce`: push runner smoke #48490627411 SUCCESS; PR contract validation #48490633127 SUCCESS; PR runner smoke #48490633219 SUCCESS.
- Active ruleset #26550182: PR required; 0 approving reviews configured; review thread resolution required; no bypass actors. Classic branch protection NOT VERIFIED.
- Reuse decision: retain Agent Browser 0.45.0; prototype Squid 7.8 as the local HTTPS CONNECT forward proxy; consider Bubblewrap 0.12.0 only for additional process/filesystem isolation; do not adopt Envoy DFP for this narrow runner profile because it still needs the same network boundary.
- Required enforcement: separate browser identity/network namespace; default-deny IPv4/IPv6 browser egress; allow only local proxy and proven CLI/CDP path; proxy domain/port ACLs plus kernel public-IP restrictions for proxy; DNS only from proxy; preserve GitHub runner control-plane identity.
- NOT VERIFIED: root/sudo, iptables/nftables, cgroup v2, user namespaces, Bubblewrap, Squid install/version, CDP port/path, DNS rebinding, redirects/subresource/WebSocket/WebRTC isolation.
- No firewall/network rules changed. No secrets or tokens read. No provider calls, Gemini/Claude dispatch, SentinelX/Cloudflare mutation, merge, deployment or billing changes.
- Overall Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.
- Next: Pass 273 read-only runner capability probe; then decide whether a constrained proxy prototype is viable on free standard hosted runners.
- Report: ../reports/2026-12-10-pass272-agent-browser-runner-egress-reuse-first.md
- Context Window: ../context/GITHUB-CONTEXT-WINDOW.md
- Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md


## Post-run correction — dispatch gate

- Exact-head Pool Contract Validation run [48491384576](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48491384576), job `148962894740`, read the Actions environment and reported `POOL_DISPATCH_ENABLED: false` at 2026-12-10 06:56 UTC; result SUCCESS.
- `POOL_DISPATCH_ENABLED`: **VERIFIED FALSE (timestamped)**. Re-read immediately before any future dispatch; this does not authorize dispatch.
