# Pass 255 — Agent initial-message origin rejection diagnosis and isolated fix

Date: 2026-12-09. Scope: bounded runtime guard + regression tests on isolated browser-validation branch; no production deployment or merge.

## Target and source evidence

- Canonical `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd` (unchanged).
- PR #243 remains OPEN/DRAFT/UNMERGED; head `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`; PR #244 remains OPEN/DRAFT/UNMERGED.
- Validation branch: `validation/pass252-authenticated-agent-browser-2026-12-09`.
- Isolated source patch commit: `7d2e7ee1cca9265b726eccfe48938b8c80015347`.
- Isolated regression test commit: `f3759f19216517986db191206779faa49355cba4`.
- Validation workflow concurrency update commit: `327615a50597f00274878f245deb932bb81f1402` (latest observed branch head).
- Failing run [48357053058](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48357053058), job `148493059016`, produced decisive request evidence:
  - `GET /agents/chat-agent/default/get-messages`
  - `Sec-Fetch-Site: same-origin`
  - `Origin` header absent
  - Worker response `403`, error code `AGENT_ORIGIN_REJECTED`
  - This matches `defaultGetInitialMessagesFetch` → `useAgentChat` → `TypeError: Failed to fetch`.
- Therefore the immediate root cause is established: Worker requires exact Origin for all Agent requests, while the browser's same-origin, non-navigation initial-message GET omits Origin. This is not a failed WebSocket and is not evidence of auth bypass.
- Existing guard also protects WebSocket upgrades and mutations. The isolated fix permits the narrow missing-Origin shape only when method is GET, Upgrade is absent, and `Sec-Fetch-Site` is exactly `same-origin`. Requests with explicit Origin still require exact configured HTTPS origin. Missing Origin without Fetch Metadata remains rejected.
- Regression tests added for the allowed same-origin initial-message GET and rejection when both Origin and same-origin Fetch Metadata are absent. Existing cross-origin rejection and WebSocket exact-Origin tests remain in place.
- Browser workflow concurrency changed to `cancel-in-progress: false` so rapid validation commits do not cancel the newest bounded run.

## Reuse and security

- REUSE existing `agents@0.35.0`, `@cloudflare/ai-chat@0.12.4`, Vitest/workerd and Agent Browser 0.45.0; no new dependency.
- No auth/session contract was weakened: owner session validation still precedes Agent routing; WebSocket and mutating requests retain exact-Origin enforcement; only safe GET with browser Fetch Metadata receives the exception.
- No secrets read, external provider/model calls, Gemini dispatch, Claude Code, Cloudflare account writes, resource provisioning, deployment, merge or production mutation.

## Validation

- Prior run [48357053058](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48357053058) conclusively failed on `403 AGENT_ORIGIN_REJECTED`; it is diagnostic evidence, not a passing test.
- After source/test changes, intermediate runs were cancelled while commits were pushed in quick succession.
- Latest observed workflow run [48397493974](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48397493974), target SHA `327615a50597f00274878f245deb932bb81f1402`, was PENDING at last read-back. Exact-head test result therefore NOT VERIFIED.
- Local tests were NOT RUN in this pass; no local repository checkout or shell execution was available.
- Browser E2E success, mobile/desktop chat rendering, WebSocket reconnect and exact-head integration tests remain NOT VERIFIED until the latest workflow completes.

## Next bounded action

Read exact-head run `48397493974` to completion. If it fails, inspect the exact failing step/log; do not broaden the Origin exception. If it succeeds, verify artifact evidence and then create a separate PR from the isolated validation branch into the correct feature integration branch only after review of diff and branch ancestry. Do not merge PR #243 or deploy.

Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.


## Validation addendum — follow-up commits

- First exact-head check at `327615a50597f00274878f245deb932bb81f1402` failed static analysis: an over-escaped regex in the route matcher caused oxlint parse errors. This was caught before runtime/browser tests.
- Corrective commit `ec64064b8b92a29676cd3c48752c8647693f9565` replaced the matcher with explicit path-segment checks. On run [48397700441](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48397700441), exact-head static checks/typecheck, Workers runtime integration tests, Node contract tests and production build (no deploy) all reported SUCCESS. Browser qualification remained IN PROGRESS at last read-back.
- Final scope-tightening commit `656ece640805daf80945b12b981bba54f06e81e1` changed the route guard to call `isTrustedAgentRequest`, limiting the missing-Origin exception to the exact `/agents/{agent}/{name}/get-messages` GET shape; explicit Origin still requires exact match.
- Exact-head workflow [48397824782](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48397824782) for `656ece640805daf80945b12b981bba54f06e81e1` was PENDING at last read-back. Therefore final exact-head CI and browser E2E remain NOT VERIFIED.
- No production PR or deployment created. Validation remains isolated.


## Follow-up test and browser diagnosis

- The narrowed helper correctly rejects the earlier test fixture because it contained an extra path segment. The fixture was corrected to the actual SDK route `/agents/chat-agent/default/get-messages` in commit `b93e54e22493495aa885bde49a2359593bce041a`.
- Run [48397824782](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48397824782) at `656ece...` verified static checks but failed the runtime suite on that incorrect fixture (expected 200, received 403); 27/28 runtime tests passed.
- A subsequent run [48398276590](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48398276590) on `5f595b9...` reported static/typecheck, Workers runtime tests, Node contract tests and production build SUCCESS; browser stage remained in progress at last read-back.
- Its browser artifact [16331012194](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48397700441/artifacts/16331012194) and logs show the synthetic session checks pass and the manual same-origin GET returns HTTP 200, but after reload the React chat remains blank and `useAgentChat` still throws `TypeError: Failed to fetch`. No second SDK history GET is visible in the browser request trace. Thus the initial HTTP 403 is one confirmed defect, but it is not the only cause of the blank chat.
- Added a sanitized diagnostic in `src/app.tsx` that records only the resolved Agent HTTP protocol, host and pathname (no query parameters or credentials), commit `9dfab9e20ade6b3e60e5b40933e956de6dbdebd8`.
- Corrected runtime fixture path to `/agents/chat-agent/default/get-messages`, commit `b93e54e22493495aa885bde49a2359593bce041a`.
- Latest exact-head run [48398366406](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48398366406) for `b93e54e...` was PENDING at last read-back. The diagnostic app commit is in its parent history; exact-head run must finish before any qualification claim.
- No production merge/deploy. Contour A remains BLOCKED / NOT ACCEPTED.


## Pass 256 continuation — test fixture route alignment (2026-12-09)

- Re-read exact-head run [48397824782](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48397824782), target `656ece640805daf80945b12b981bba54f06e81e1`: FAILED in Workers runtime integration test. The new positive test expected 200 but received 403. The run output showed 27/28 runtime tests passed; the negative Origin test and existing cross-origin tests passed.
- Diagnosis: the positive and negative fixtures used a six-segment synthetic path `/agents/chat-agent/pass253-owner-session/default/get-messages`, while the real SDK request observed in browser evidence is `/agents/chat-agent/default/get-messages`. The trust helper intentionally accepts exactly five slash-separated path segments (leading slash included), so the fixture did not model the real request.
- An intermediate commit `5f595b9189dc908e7785a82016bea1af400242aa` aligned the fixture to a five-segment path, but the worker run [48398276590](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48398276590) was still IN_PROGRESS at last read-back.
- Follow-up test commit `b93e54e22493495aa885bde49a2359593bce041a` aligns both positive and negative cases with the exact observed SDK URL `/agents/chat-agent/default/get-messages`. Its exact-head workflow [48398366406](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48398366406) was PENDING/queued at last read-back.
- The runtime implementation was not broadened: missing-Origin remains allowed only for GET on `/agents/{agent}/{name}/get-messages` with `Sec-Fetch-Site: same-origin`; requests with explicit Origin require exact HTTPS origin match.
- Current status: root cause and guard scope VERIFIED by source/log inspection; test correction committed; exact-head CI for `b93e54e...` NOT VERIFIED pending run completion. Browser E2E and actual chat UI remain NOT VERIFIED.
- No merge, deploy, production mutation, secret read, provider call or Gemini/Claude dispatch.
- Next: let run [48398276590](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48398276590) finish, then verify queued exact-head run [48398366406](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48398366406) including browser artifact; if test fails, inspect the exact route and fixture, do not widen the trust predicate.


### Pass 256 CI evidence update

- Intermediate run [48398276590](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48398276590) on `5f595b9189dc908e7785a82016bea1af400242aa` failed during browser qualification. Crucial local Worker log captured the real request `GET /agents/chat-agent/default/get-messages`, no Origin, `Sec-Fetch-Site: same-origin`, status 200. The React `useAgentChat` bootstrap still raised `TypeError: Failed to fetch`; therefore the browser-level issue is not yet resolved by the Worker HTTP guard alone. Artifact ID `16332732598`, SHA-256 `fd698cde6c9242ec6b01b425f97a650e05bfedcda69c415a4c3897934a8c0349`.
- Exact-head run [48398366406](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48398366406) on `b93e54e22493495aa885bde49a2359593bce041a`: static/typecheck, Workers runtime integration tests, Node contract tests and production build all SUCCESS. Agent Browser installation was IN_PROGRESS at last read-back; browser qualification remains NOT VERIFIED.
- Next: inspect the b93 browser run logs and artifact. If the same TypeError persists while Worker returns 200, diagnose response payload / SDK transport contract and browser network evidence; do not broaden Origin trust.


### Pass 257 — HTTPS/WSS Agent transport protocol correction

- Browser run [48398366406](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48398366406) failed on exact head `b93e54e22493495aa885bde49a2359593bce041a`. Diagnostic showed page at HTTPS but `agent.getHttpUrl()` resolved to `http://127.0.0.1:4173/agents/chat-agent/default`; React `useAgentChat` failed with `TypeError: Failed to fetch`. A separate same-origin Worker probe returned 200, isolating failure to browser transport scheme rather than the narrow Origin gate.
- Reuse/source investigation: Cloudflare Agents `useAgent` forwards PartySocket connection options; PartySocket `getPartyInfo` deliberately defaults loopback hosts to `ws/http` unless `protocol` is explicitly set. See [Cloudflare Agents client SDK](https://developers.cloudflare.com/agents/agent-class/communication-channels/chat/client-sdk/) and [PartySocket URL construction](https://github.com/cloudflare/partykit/blob/main/packages/partysocket/src/index.ts).
- Implementation commit `de4dd3e7917b05d8e9db153546e22585d36f4b99` now sets `protocol` from `window.location.protocol`: HTTPS page → WSS (and therefore HTTPS history fetch); HTTP page → WS. No security bypass; same-origin routing and session checks remain unchanged.
- Workflow commit `9d4cb11649bdcbc3136b14b2a2e2c561fef11a14` adds a browser regression assertion that the Agent history URL protocol is HTTPS when the page is HTTPS.
- Run [48399098588](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48399098588) for implementation SHA `de4dd3e...` was IN_PROGRESS at last read-back. Exact-head CI/browser qualification NOT VERIFIED.
- Next: complete latest workflow on combined branch head, confirm secure Agent URL and connected state across reload; inspect artifact/network evidence. No merge/deploy.


## Pass 258 — Browser bootstrap response-shape diagnostics (2026-12-09)

### Target and scope
- Working branch: `validation/pass252-authenticated-agent-browser-2026-12-09`.
- Target before this pass: `9d4cb11649bdcbc3136b14b2a2e2c561fef11a14`.
- One-file scope: `.github/workflows/jarvis-browser-e2e.yml`; test-only diagnostics. No Worker trust logic, application behavior, production configuration or credentials changed.

### Evidence and diagnosis
- Exact-head run [48399113929](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48399113929) failed browser qualification. Its artifact [16331652763](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48399113929/artifacts/16331652763), SHA-256 `e7b7590bb6235244c47b0b8006172f5620918f8f5a2f827e4f58e3802c730a39`, confirms:
  - HTTPS browser page and Agent HTTP URL both resolve to `https://127.0.0.1:4173/agents/chat-agent/default` after explicit protocol mapping.
  - Synthetic owner session seed and cookie check return 204.
  - Direct authenticated `GET /agents/chat-agent/default/get-messages` returns 200, no JSON error.
  - Browser document loads JS/CSS assets, but the React app body remains empty; chat shell is not rendered. Thus the earlier mixed-content hypothesis is no longer supported as the remaining blocker.
- Official Cloudflare Agents docs for `@cloudflare/ai-chat` describe `useAgentChat` as WebSocket transport and support `getInitialMessages: null` to skip the initial HTTP fetch; package `@cloudflare/ai-chat@0.12.4` requires `agents >=0.35.0`, matching the pinned `agents@0.35.0`. This is research evidence, not yet a selected code change.
- Remaining likely fault domain: the initial history response contract or client-side hook/bootstrap lifecycle; response body was deliberately not captured in the previous artifact.

### Change
- Commit `68e8e4a890b7defcd16890d8b2cfddb32a7a00fc` extends the synthetic browser probe to record only response metadata: content type, byte length, JSON top-level shape/keys, message count, HTTP status and error code. It does not record message content, cookies, tokens or other personal data.
- Exact-head run [48399990966](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48399990966) on that SHA was IN_PROGRESS at last read; no result claimed.

### Gates and next
- Worker integration/unit checks passed on earlier candidate SHA `b93e54e...`; exact-head browser gate remains NOT VERIFIED.
- No merge, deploy, Cloudflare writes, provider calls, secret reads or Gemini/Claude dispatch.
- Next: inspect run 48399990966 and the new response-shape evidence. If payload shape is invalid, compare it with pinned SDK contract and fix at the narrowest boundary. If valid, isolate `useAgentChat` bootstrap with the documented null/custom loader option and verify WebSocket separately. Do not relax Origin or CSP policy.
