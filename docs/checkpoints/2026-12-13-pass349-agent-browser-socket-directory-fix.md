# PASS349 checkpoint — Agent Browser socket-directory fix

- Date: 2026-12-13.
- Runtime run `49112108068` on default SHA `10113315ade4286dcf932911642af3d5ec4822a1`: enrollment/install SUCCESS; doctor 8 pass / 1 warn / 0 fail; browser open failed with socket directory permission denied; teardown SUCCESS.
- Exact socket path selected by Agent Browser remains NOT VERIFIED because the runtime log did not print it. Pinned Agent Browser 0.45.0 source confirms `AGENT_BROWSER_SOCKET_DIR` is a supported highest-priority override, before XDG/HOME.
- Corrective PR #271: https://github.com/VlDMlNSh/developer-cloud-pool/pull/271
- Branch `fix/sentinelx-agent-browser-socket-dir`; base SHA `10113315ade4286dcf932911642af3d5ec4822a1`; head SHA `d397ce43e10768453f04058bbd816f4cf9b41516`.
- Patch creates `/run/sentinelx-agent-browser` as sentinelx:sentinelx mode 0700, explicitly passes `AGENT_BROWSER_SOCKET_DIR` to doctor and browser commands, uses same path for teardown close, and removes it during unconditional cleanup.
- Exact-head CI 2/2 SUCCESS: SentinelX run `49112375722`/job `151074901533`; Pool Contract run `49112375725`/job `151074901512`.
- PR #271 OPEN / READY FOR REVIEW / UNMERGED / mergeable=true; reviews 0. Owner merge required.
- SentinelX Free inventory after runtime: 0 connected, 1 slot available, 4 offline enrolled ephemeral hosts, 3 disabled.
- No secrets read/written; no new enrollment code minted; no further runtime dispatch; no physical hosts activated; no paid fallback; no production action; Gemini/Claude NOT RUN.
- Runtime qualification NOT VERIFIED. Contour A NOT ACCEPTED; Contour B BLOCKED.
- Next: owner merges PR #271, then one bounded runtime retry using a fresh value in the existing `SENTINELX_ENROLL_CODE` secret. Do not make further code changes without new failure evidence.
- Report: [PASS349](../reports/2026-12-13-pass349-agent-browser-socket-directory-fix.md)
- Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
