# Pass 255 checkpoint — Agent initial-message Origin guard (2026-12-09)

- Canonical `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd` unchanged.
- PR #243 remains OPEN/DRAFT/UNMERGED at `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`; PR #244 OPEN/DRAFT/UNMERGED.
- Isolated validation branch `validation/pass252-authenticated-agent-browser-2026-12-09`.
- Source patch: `7d2e7ee1cca9265b726eccfe48938b8c80015347`.
- Runtime regression tests: `f3759f19216517986db191206779faa49355cba4`.
- Validation workflow concurrency adjustment: `327615a50597f00274878f245deb932bb81f1402` (latest observed head).
- Root cause VERIFIED from run [48357053058](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48357053058): initial GET `/agents/chat-agent/default/get-messages` had `Sec-Fetch-Site: same-origin`, omitted Origin, and Worker returned `403 AGENT_ORIGIN_REJECTED`.
- Fix permits only GET + no Upgrade + missing Origin + exact `Sec-Fetch-Site: same-origin`. Explicit Origin still exact-match; WebSocket and mutation paths remain strict.
- Added runtime tests for allowed same-origin initial-message GET and denial when Origin and Fetch Metadata are absent.
- Reuse existing Agents SDK, ai-chat, Vitest/workerd and Agent Browser; no new dependency.
- Latest run [48397493974](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48397493974) on `327615a50597f00274878f245deb932bb81f1402` was PENDING at last check. Exact-head CI NOT VERIFIED; local tests NOT RUN.
- No secret reads, provider calls, dispatch, Cloudflare writes, deployment, merge or production mutation.
- Next: wait/read exact-head workflow; if successful inspect artifact, then consider a separate reviewed PR. No production change.
- Report: [Pass 255](../reports/2026-12-09-pass255-agent-origin-bootstrap-fix.md).
- Context: [GITHUB-CONTEXT-WINDOW.md](../context/GITHUB-CONTEXT-WINDOW.md).
- Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.
