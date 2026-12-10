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


## Validation addendum

- `327615a50597f00274878f245deb932bb81f1402` failed oxlint due over-escaped route regex; corrected in `ec64064b8b92a29676cd3c48752c8647693f9565`.
- Run [48397700441](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48397700441): static/typecheck, Workers runtime tests, Node contract tests and production build all SUCCESS at the time read; browser E2E still in progress.
- Final guard tightened in `656ece640805daf80945b12b981bba54f06e81e1` to call the exact path/method/FMetadata helper.
- Final exact-head run [48397824782](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48397824782) was PENDING at last read. Final CI/browser qualification NOT VERIFIED.


## Follow-up browser and test diagnosis

- Route fixture corrected to exact `/agents/chat-agent/default/get-messages` in `b93e54e22493495aa885bde49a2359593bce041a`.
- Run [48397824782](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48397824782): static checks passed; Workers runtime 27/28, one failed due to fixture's extra path segment.
- Run [48398276590](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48398276590): static/typecheck, Workers runtime, Node contract and build steps SUCCESS at last read; browser stage still in progress.
- Browser evidence confirms manual authenticated same-origin history GET is now HTTP 200, but React chat still blank; `useAgentChat` throws `TypeError: Failed to fetch`, and no SDK GET is visible after page reload. Root cause not fully resolved.
- Sanitized Agent HTTP address diagnostic added in `9dfab9e20ade6b3e60e5b40933e956de6dbdebd8` (protocol/host/path only).
- Latest run [48398366406](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48398366406) on `b93e54e...` was PENDING at last read. No qualification claim.
 

## Pass 256 — test fixture route alignment (2026-12-09)

- Run [48397824782](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48397824782) on `656ece640805daf80945b12b981bba54f06e81e1` FAILED: 27/28 Workers runtime tests passed; positive missing-Origin test got 403 because fixture path had six segments, not the actual SDK five-segment route.
- Actual browser request observed: `/agents/chat-agent/default/get-messages`. The predicate intentionally accepts only GET + exact `/agents/{agent}/{name}/get-messages` path + `Sec-Fetch-Site: same-origin`.
- Intermediate fixture alignment commit `5f595b9189dc908e7785a82016bea1af400242aa`; its run [48398276590](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48398276590) was IN_PROGRESS at last check.
- Final fixture correction commit `b93e54e22493495aa885bde49a2359593bce041a` now uses exact observed SDK path in positive and negative tests. Exact-head run [48398366406](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48398366406) was PENDING/queued at last check.
- No widening of trust logic, no secrets/provider calls, no merge/deploy. Browser E2E remains NOT VERIFIED.
- Next: finish both workflows in order, inspect browser artifacts, then independent security review. Report: [Pass 255/256](../reports/2026-12-09-pass255-agent-origin-bootstrap-fix.md).


### Pass 256 follow-up evidence (2026-12-09)

- Run [48398276590](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48398276590) failed in browser E2E after Worker log showed real SDK request `GET /agents/chat-agent/default/get-messages`, absent Origin, same-origin Fetch Metadata, HTTP 200. React `useAgentChat` still raised `TypeError: Failed to fetch`; root transport response contract remains under investigation. Artifact 16332732598, SHA-256 `fd698cde6c9242ec6b01b425f97a650e05bfedcda69c415a4c3897934a8c0349`.
- Final fixture correction `b93e54e22493495aa885bde49a2359593bce041a` now matches the observed SDK URL. Exact-head run [48398366406](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48398366406): static/typecheck, Workers runtime, Node contracts and no-deploy production build SUCCESS; Agent Browser installation still IN_PROGRESS. Browser E2E NOT VERIFIED.
- Next: inspect browser network/response body from run 48398366406. Preserve narrow origin guard; do not merge/deploy.


## Pass 257 — explicit secure Agent transport scheme (2026-12-09)

- Run [48398366406](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48398366406) failed browser E2E: HTTPS page, but SDK `getHttpUrl()` resolved to HTTP on loopback; Worker history probe itself returned 200. React chat bootstrap failed fetch.
- Reuse/source finding: PartySocket deliberately defaults loopback hosts to ws/http unless its `protocol` option is explicit; Cloudflare Agents `useAgent` forwards PartySocket options. 
- Source fix `de4dd3e7917b05d8e9db153546e22585d36f4b99`: pass `protocol: window.location.protocol === "https:" ? "wss" : "ws"` to `useAgent`.
- E2E workflow assertion `9d4cb11649bdcbc3136b14b2a2e2c561fef11a14` requires HTTPS history URL on HTTPS page.
- Run [48399098588](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48399098588) for implementation SHA `de4dd3e...` was IN_PROGRESS at last read. Exact-head/browser result NOT VERIFIED.
- Next: inspect combined-head run after workflow assertion commit, verify HTTPS URL, connected state, reload and artifact digest. No merge/deploy.


## Pass 258 — response-shape diagnostic follow-up (2026-12-09)

- Branch `validation/pass252-authenticated-agent-browser-2026-12-09`, target `9d4cb11649bdcbc3136b14b2a2e2c561fef11a14`; test-only workflow commit `68e8e4a890b7defcd16890d8b2cfddb32a7a00fc`.
- Exact-head run [48399113929](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48399113929) FAILED. Artifact [16331652763](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48399113929/artifacts/16331652763) digest `e7b7590bb6235244c47b0b8006172f5620918f8f5a2f827e4f58e3802c730a39`: HTTPS page and HTTPS Agent history URL; synthetic owner session and direct history GET succeed (204/200); SPA body remains empty and chat shell not rendered. Mixed-content is no longer the supported remaining hypothesis.
- Workflow diagnostic commit `68e8e4a...` adds metadata-only initial history response diagnostics (content type, byte length, JSON top-level keys/shape, messages count, error code). It does not log transcript content or credentials.
- Run [48399990966](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48399990966) on exact SHA `68e8e4a...` was IN_PROGRESS at last read. Do not claim pass.
- Reuse research: official Cloudflare AI Chat docs expose `getInitialMessages: null` to skip HTTP history fetch; package v0.12.4 release (2026-12-04) requires agents >=0.35.0; project pins agents 0.35.0 and ai-chat 0.12.4. This is a candidate isolation technique, not yet implemented.
- Next: read exact-head run and response-shape probe. Determine whether failure is malformed initial history payload or hook lifecycle; then isolate HTTP loader vs WebSocket path without relaxing origin/CSP controls.
- Contour A BLOCKED / NOT ACCEPTED. Contour B remains blocked.
