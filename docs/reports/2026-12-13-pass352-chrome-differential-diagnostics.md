# PASS352 — bounded Chrome startup differential diagnostics

Date: 2026-12-13

## Scope and target

One bounded engineering pass to isolate the Chrome startup failure observed after PASS351. Target default-branch SHA: `82e6be4d9caef60d20d5144ea2ac51b543e72a84` (`Основной`). No runtime re-dispatch, enrollment, secret access, host activation, merge, or production mutation.

## Reuse First

- Retain the already pinned upstream Agent Browser `0.45.0` and its installed Chrome binary; no fork, replacement browser, or new dependency.
- Keep the existing upstream-supported `AGENT_BROWSER_SOCKET_DIR` correction from merged PR #271.
- Add only a direct Chrome diagnostic probe to distinguish browser-process startup from Agent Browser launch integration.
- No sandbox weakening; Chrome's default sandbox remains enabled.

## Implementation

- PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/272
- Branch: `diag/chrome-direct-startup-probe`
- Base: `Основной` @ `82e6be4d9caef60d20d5144ea2ac51b543e72a84`
- Exact head: `686873d837b0bc6b10d2c7e05dfb9fd2a34ba93b`
- Changed files: `.github/workflows/sentinelx-ephemeral-runner-dispatch.yml`, `tests/test_sentinelx_ephemeral_runner.py`.
- Direct Chrome probe discovers the installed executable under the Agent Browser browser cache and runs it as `sentinelx` with a fresh mode-0700 profile, loopback-only DevTools, an ephemeral port and a 12-second bound.
- The probe checks `DevToolsActivePort`, then runs Agent Browser `open about:blank` with a 15-second bound using the same HOME, TMPDIR and XDG_RUNTIME_DIR.
- Only allowlisted diagnostic categories and exit/readiness state are printed: `crashpad_connection_reset`, `sandbox_initialization`, `filesystem_permission`, `devtools_active_port`, `unclassified`.
- Raw stdout/stderr are held in a mode-0700 runner-temp directory and removed by an EXIT trap; the direct profile is also removed. No artifact/cache upload is introduced.
- Existing doctor, browser action policy, private socket directory and unconditional SentinelX teardown are preserved.

## Verification

- SentinelX Runner Contract exact-head run [49115491390](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49115491390), job `151084714947`: SUCCESS; 13 tests passed.
- Pool Contract Validation exact-head run [49115491372](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49115491372), job `151084378187`: SUCCESS; YAML syntax and pool security invariants passed.
- `bash -n` on the extracted Chrome diagnostic run block: PASS.
- GitHub read-back verified workflow blob `26e57cf971be67882cc0e62cec2db491136779fa` and test blob `e1596a03e9106871497d61c2139e93bb01dcd0ac`.
- Static checks confirm loopback-only DevTools, bounded launches, matched temp/runtime environment, private profile, allowlisted diagnostics and absence of `--no-sandbox`.
- TDD note: the static contract test was committed before workflow implementation; GitHub CI only ran against the completed PR head, so the intermediate RED state was not observed. Final exact-head tests are green.
- PR #272 is OPEN / READY FOR REVIEW / UNMERGED / mergeable=true. Reviews: 0; review threads: 0.
- Active ruleset `26550182` applies to `refs/heads/Основной`, requires PR and resolved review threads, permits 0 approvals, and has no bypass actors.

## Runtime / security state

- No runtime dispatch was performed by this pass. The differential probe is implemented but has not run on the ephemeral runner.
- Latest runtime remains run [49114564860](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49114564860): install and doctor succeeded; Chrome startup failed before `DevToolsActivePort`; teardown succeeded.
- SentinelX inventory rechecked: Free plan, 0 connected, 1 active slot available, 5 offline enrolled ephemeral records, 3 disabled. No active runner or physical host was used.
- The one-time enrollment value used in the latest runtime is consumed; no secret value was read or changed. A fresh value is needed only for a later approved runtime dispatch after PR #272 is merged.
- Gemini/Claude: NOT RUN. No approved dispatch against this Cloud Pool target SHA was used.
- No paid fallback, secret exposure, policy relaxation, production mutation or Contour B work.

## Status

- Diagnostic implementation: SUCCEEDED.
- Exact-head CI: VERIFIED (2/2).
- Independent review: NOT RUN.
- Runtime differential diagnosis: NOT RUN.
- Full browser lifecycle: NOT VERIFIED.
- Contour A: NOT ACCEPTED.
- Contour B: BLOCKED.

## Next

Owner reviews and merges PR #272 under the active ruleset. After merge, prepare one fresh one-time enrollment value in the existing Actions secret and perform exactly one bounded manual dispatch; then inspect the direct Chrome result versus Agent Browser result, complete open/snapshot/close, verify SentinelX least-privilege capabilities and teardown. Do not retry enrollment with the consumed value.

## Canonical links

- PR #272: https://github.com/VlDMlNSh/developer-cloud-pool/pull/272
- Runtime workflow: https://github.com/VlDMlNSh/developer-cloud-pool/actions/workflows/sentinelx-ephemeral-runner-dispatch.yml
- PASS351 failing runtime: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49114564860
- Active ruleset: https://github.com/VlDMlNSh/developer-cloud-pool/rules/26550182
- Context Window: https://github.com/VlDMlNSh/developer-cloud-pool/blob/docs/pass336-free-tier-evidence-path-master-prompt-3-3/docs/context/GITHUB-CONTEXT-WINDOW.md
- Canonical MediaHub map (reference only; Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md


## Post-PASS352 merge and dispatch capability check

- PR #272 was merged by squash under the active ruleset (no bypass) as commit `a729826030ca26718918e0226c84748c215f9d46`; default branch `Основной` now points to that SHA.
- Post-merge Pool Contract Validation run [49116186497](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49116186497), job `151086871092`: SUCCESS. This was the only push-triggered workflow; the SentinelX runner workflow is explicitly `workflow_dispatch` only and did not auto-run.
- Current connected GitHub tool inventory has read/fetch, workflow log/job inspection and rerun actions, but no workflow_dispatch action and no repository Actions secret write/metadata action. Therefore I cannot initiate a new dispatch or refresh `SENTINELX_ENROLL_CODE` through the connected API. I did not use the metered TinyFish browser automation or any paid fallback.
- The previous one-time enrollment code remains consumed. Runtime differential probe is implemented and merged, but runtime is NOT RUN. No new enrollment code was generated, no secret was read/written, and no runner host was activated.
- Required owner operation (one short GitHub UI sequence): generate a fresh one-time SentinelX enrollment code; replace the value of the existing Actions secret `SENTINELX_ENROLL_CODE` without sharing it in chat; open the [SentinelX Ephemeral GitHub Runner Dispatch workflow](https://github.com/VlDMlNSh/developer-cloud-pool/actions/workflows/sentinelx-ephemeral-runner-dispatch.yml), select branch `Основной`, click Run workflow once. This is the only blocker to obtaining today's live runtime result from this integration.
- Post-merge default HEAD: `a729826030ca26718918e0226c84748c215f9d46`; PR #272 merged. PR #265 remains OPEN/DRAFT/UNMERGED (documentation continuation branch).
- Status remains: Chrome diagnostic implementation SUCCEEDED; post-merge CI VERIFIED; runtime differential NOT RUN; full browser lifecycle NOT VERIFIED; Contour A NOT ACCEPTED; Contour B BLOCKED.
