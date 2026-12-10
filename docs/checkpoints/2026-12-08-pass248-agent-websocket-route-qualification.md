# Pass 248 checkpoint — authenticated Agent WebSocket route

- Canonical `Основной` remains unchanged; no merge/deployment.
- PR #243 branch `feat/pass238-turnstile-oauth-gate-2026-12-08`, current HEAD `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`.
- Added authenticated same-origin positive WebSocket route integration test and ChatAgent binding in the Vitest/workerd config.
- Correct SDK route is `/agents/chat-agent/{name}` for `ChatAgent`; Cloudflare docs: https://developers.cloudflare.com/agents/runtime/routing/authentication/ and https://developers.cloudflare.com/agents/getting-started/testing-your-agent/.
- First CI run 48102509188 FAILED because the test used `/agents/chat/{name}`, which did not match the binding. Corrected route to kebab-case path in commit `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`.
- Exact-head CI run [48102720733](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48102720733) completed SUCCESS. Logs: Workers runtime 23/23; Node 41/41; dependency audit 0 vulnerabilities; lint 0 warnings/errors; TypeScript and both production builds passed. Local tests NOT RUN.
- Files changed: `cloudflare/jarvis-core/runtime-tests/worker-http.test.ts`; `cloudflare/jarvis-core/vitest.runtime.config.ts`.
- PR #243 OPEN/DRAFT/UNMERGED; formal reviews 0; threads 0; independent security review NOT RUN.
- Issue #239 OPEN. Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.
- No secrets, provider calls, dispatch, Cloudflare writes, deployment, merge or production changes.
- Report: [Pass 248](../reports/2026-12-08-pass248-agent-websocket-route-qualification.md)
- Context: [GITHUB-CONTEXT-WINDOW.md](../context/GITHUB-CONTEXT-WINDOW.md)
- Next: poll run 48102720733; verify positive WebSocket handshake, then browser CSP/build artifact; independent security review remains required.
