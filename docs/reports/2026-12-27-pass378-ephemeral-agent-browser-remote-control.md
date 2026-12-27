# PASS378 — ephemeral Agent Browser remote-control qualification boundary

Date: 2026-12-27  
Target canonical SHA: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`  
Working branch: `docs/pass372-current-runtime-and-persistent-host-audit-2026-12-27`  
Scope: reconcile the successful ephemeral GitHub Actions runner with the actual remote-control qualification boundary. Documentation only; no workflow, host, secret, deployment, or production mutation.

## Reuse First

- REUSE: existing GitHub Actions workflow `.github/workflows/sentinelx-ephemeral-runner-dispatch.yml`, SentinelX, Agent Browser 0.45.0 and GitHub-hosted `ubuntu-24.04`.
- No new OSS dependency or hosting component is justified.
- BUILD next: a live, bounded remote-control smoke using the existing SentinelX MCP route while the ephemeral host is connected. Do not duplicate browser installation or build a second runner.

## Verified evidence

- Canonical `Основной` remains `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Workflow source on canonical: blob SHA `89a1c15ff47d071cbd3acb14cbdbfa424cb6bb12`.
- Successful manual workflow run: [52146834363](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52146834363), event `workflow_dispatch`, canonical branch and SHA.
- Security contract job `161248337216`: SUCCESS.
- Ephemeral runner job `161248381058`: SUCCESS. Agent Browser doctor `9 pass / 1 warn / 0 fail`; Chrome DevToolsActivePort became ready; `agent-browser open about:blank` exit 0; `snapshot` and `close` completed; SentinelX service was active; teardown step completed, but the canonical cleanup script suppresses individual cleanup errors and prints only that cleanup was attempted; actual resource removal is NOT VERIFIED.
- The runner held a bounded six-minute window. SentinelX inventory later identified the enrolled ephemeral host as `host_e424813bef668828`, hostname `runnervmdxvd2`, agent `0.23.64`; it disconnected at 17:49:32 UTC with `connection_lost`. It is now offline and cannot be targeted.
- Current SentinelX Free inventory: 0 connected, 8 offline, 3 owner-disabled; one active slot available.

## Qualification boundary / finding

The workflow's browser job currently performs a local browser smoke on the GitHub-hosted runner and then executes `sleep 360` as a remote-control availability window. The completed run logs contain no SentinelX remote `agent-browser` command invocation from an external controller during that window.

Therefore:
- GitHub-hosted ephemeral runner provisioning: VERIFIED.
- SentinelX enrollment and temporary host availability: VERIFIED.
- Local Agent Browser + Chrome lifecycle: VERIFIED.
- Teardown step execution: VERIFIED as a completed step; complete host deregistration/remote cleanup semantics are not independently verified by the workflow log alone.
- Cloud Pool / SentinelX remote command path to Agent Browser while the runner is live: NOT RUN in this pass; NOT VERIFIED.
- End-to-end task dispatch, result capture, audit correlation and artifact return: NOT VERIFIED.

The correct next experiment is not to enable a persistent host. Start the existing workflow again, then while its six-minute window is active: discover the exact connected host ID; inspect its live capabilities/allowlist; execute only a bounded public read-only browser navigation and snapshot via SentinelX `sentinel_exec`; close the browser; verify the host disappears after teardown. No secrets or authenticated websites are needed.

## Governance / adjacent work

- Active canonical ruleset 26550182 remains active: PR required, thread resolution required, no bypass actors; required approval count is 0.
- PR #283 (documentation), #284 (teardown), #285 (Pages observer restoration) and #286 (overlapping observer restoration) remain open/draft and unmerged. No submitted reviews or review threads were found on #283, #285 or #286 in this pass.
- #285 and #286 still overlap; do not merge both. No merge or deployment is authorized by this pass.
- Gemini/Claude agents: NOT RUN. No secrets read, no provider/model dispatch, no deployment, no D1 writes or production mutation.

## Metrics and status

- Actual engineering time: not measured; no estimate assigned.
- CI: ephemeral workflow run 52146834363 SUCCESS; both jobs SUCCESS.
- Defects introduced: 0 (documentation-only pass).
- Critical path: obtain a live ephemeral host window and prove SentinelX remote Agent Browser control end-to-end.
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.

## Next step

Owner generates a fresh one-time SentinelX enrollment code, updates the Actions secret `SENTINELX_ENROLL_CODE`, starts [SentinelX Ephemeral GitHub Runner Dispatch](https://github.com/VlDMlNSh/developer-cloud-pool/actions/workflows/sentinelx-ephemeral-runner-dispatch.yml) on branch `Основной`, then immediately sends `/next` while the six-minute window is open. The next pass should execute the bounded remote browser smoke and verify teardown. Do not enable a persistent host.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md


## PASS378 follow-up — Issue #5 and PR #284 source/CI review

- Open Issue [#5](https://github.com/VlDMlNSh/developer-cloud-pool/issues/5) is the governing scope: GitHub-hosted ephemeral runner only; no persistent VM or physical host. It requires loading `agent-browser skills get core` before browser commands and using an allowlisted public origin.
- Issue #5 still has an open PASS364 finding: canonical teardown uses best-effort commands with suppressed errors and does not prove service/account/runtime-path removal.
- Updated PR [#284](https://github.com/VlDMlNSh/developer-cloud-pool/pull/284) on the current canonical base; new head `b46a441d57c963f0ceb424e136d0e06f64c46d80`. It now combines fail-closed teardown verification with core-skill loading (digest only) before browser commands and an `https://example.com` smoke target present in the browser domain allowlist.
- Exact-head CI: SentinelX Ephemeral GitHub Runner Contract [52152862037](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52152862037) SUCCESS (14/14 tests); Pool Contract Validation [52152861934](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52152861934) SUCCESS. The live Chrome lifecycle job was SKIPPED on the PR event; no live runner/remote browser or teardown test was performed on this PR head.
- PR #284 has no submitted reviews or review threads. It remains OPEN/DRAFT/UNMERGED. Its workflow changes are not canonical until governance permits merge; no merge attempted.
- Thus current canonical runner remains capable of the previously verified local browser smoke, but does not yet include the new core-skill/public-origin and fail-closed teardown improvements.



## Owner prerequisite for the next live window

The successful run consumed a one-time SentinelX enrollment code. Issue #5 explicitly says a fresh one-time code is required for a new ephemeral runner; reuse of the previous code must not be assumed. Before another dispatch, the owner must generate a fresh code in the SentinelX dashboard and replace the GitHub Actions secret `SENTINELX_ENROLL_CODE` at https://github.com/VlDMlNSh/developer-cloud-pool/settings/secrets/actions. Never paste the code into chat or logs. Then start the manual workflow on `Основной` and send `/next` immediately while the six-minute remote-control window is active.

The connected GitHub integration is read-only for Actions dispatch in this session; it can inspect runs/jobs/logs but cannot start `workflow_dispatch` itself.
