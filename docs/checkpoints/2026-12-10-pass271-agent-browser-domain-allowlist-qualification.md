# Pass 271 checkpoint — Agent Browser domain allowlist qualification (2026-12-10)

- Canonical Cloud Pool `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Starting branch head: `84dd7f88c1cc19027944d4183037785025b4ba7e`.
- Pass 271 code head: `c09f55a53df543706239c743bf10e80260345745`.
- PR #246 remains OPEN / DRAFT / UNMERGED.
- Reuse: Agent Browser `0.45.0` / Apache-2.0; pinned domain-filter source and security guide inspected. Upstream explicitly says allowedDomains blocks navigation/subresources but is not an OS firewall.
- Added `assert_navigation_denied` to public web workflow: `open https://iana.org/` must fail with Agent Browser's explicit domain-filter denial phrase; then approved `https://example.com/` is opened and snapshotted.
- Changed workflow blob: `bf5b5fb7ba4add967428f054aeba335351e3219d`.
- Exact-head public browse [48490400535](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48490400535) / job 148959609099: SUCCESS. Logs: `Domain allowlist denial verified: iana.org`; example.com snapshot 1,284 characters; click/fill/eval denials still pass.
- Exact-head push smoke [48490400513](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48490400513) / job 148959608749: SUCCESS.
- Exact-head PR smoke [48490405309](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48490405309) / job 148959624795: SUCCESS.
- Exact-head Pool Contract Validation [48490405322](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48490405322) / job 148959625057: SUCCESS.
- Runner doctor: 8 PASS / 1 optional FFmpeg WARN / 0 FAIL; local Chromium control PASS.
- Limits: direct off-list navigation verified only. Redirect-chain, subresource/worker/websocket adversarial tests, DNS rebinding, OS/network egress and independent security review NOT VERIFIED / NOT RUN.
- Reviews=0; threads=0; ruleset #26550182 active on canonical branch; required approval count 0. Classic branch protection endpoint 403 / NOT VERIFIED.
- No secrets, provider calls, agent dispatch, merge, deployment, Cloudflare/SentinelX mutation or billing change. Contour A BLOCKED / NOT ACCEPTED. Contour B BLOCKED.
- Report: [Pass 271](../reports/2026-12-10-pass271-agent-browser-domain-allowlist-qualification.md).
- Next: Reuse First assessment of runner/container egress controls; prove they do not disrupt Actions control-plane communication or permit DNS exfiltration; independent review remains required.
- Canonical MediaHub map (reference only): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
