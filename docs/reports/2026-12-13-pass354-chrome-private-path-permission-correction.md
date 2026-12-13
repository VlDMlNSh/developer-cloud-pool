# PASS354 — Chrome private-path permission correction — 2026-12-13

## Scope and target
- One bounded corrective pass after runtime attempt PASS353.
- Starting canonical HEAD: `2da495495af4dc3ac23f28b718b33389af9b13a3`.
- Final canonical HEAD: `7cc54f21918acdfd6f21b2cccaef9ac614645340`.
- Goal: make all Chrome executable and DevTools readiness checks execute under the same unprivileged service identity that owns the private browser paths.

## Runtime evidence that triggered the correction
- Runtime run [49116453941](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49116453941) reached SentinelX enrollment and Agent Browser installation.
- SentinelX connected on ephemeral host `host_bf1a247051957570`; browser install succeeded; doctor reported exit 0, 9 pass, 1 warn, 0 fail.
- The diagnostic then failed with `find: '/opt/sentinelx-cloud-core/.agent-browser/browsers': Permission denied`.
- This was a permissions-context error before Chrome startup, not proof of a Chrome binary defect.
- Teardown completed; the runner disconnected.

## Root cause and corrective change
- PR #273 moved Chrome discovery to `sudo -u sentinelx find`, but left `[[ -x "$chrome_bin" ]]` in the GitHub runner's identity context. The service home/browser cache is intentionally private, so that check could still fail even after the service user found the executable.
- The same identity mismatch existed in the direct probe's `[[ -s "$direct_profile/DevToolsActivePort" ]]` check: `/run/sentinelx-agent-browser` is mode 0700 and owned by `sentinelx`, so the runner cannot inspect it.
- PR #274 changes both checks to run as `sentinelx`:
  - `sudo -u sentinelx test -x "$chrome_bin"`
  - `sudo -u sentinelx test -s "$direct_profile/DevToolsActivePort"`
- Added static contract assertions for both conditions.
- No permissions were broadened, no `--no-sandbox` flag was introduced, no secret handling changed, and browser action policy remains default-deny/read-only.

## Reuse First
- Continue reusing upstream Agent Browser 0.45.0 and the existing pinned Chrome for Testing runtime.
- No new browser dependency, fork, paid service, or alternate runtime was introduced.
- Change is a narrow correction to filesystem identity checks.

## Verification
- PR [#274](https://github.com/VlDMlNSh/developer-cloud-pool/pull/274) merged by squash under active ruleset.
- PR exact-head CI for `5309db96e7cf5938882ca0e989fbe1188255faec`:
  - SentinelX Runner Contract run [49116886829](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49116886829), job `151089078954`: SUCCESS.
  - Workflow syntax/security invariants run [49116886845](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49116886845), job `151089078744`: SUCCESS.
- Post-merge workflow syntax/security validation on final SHA: run [49116935196](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49116935196), job `151089236904`: SUCCESS.
- Default branch `Основной` read-back confirms HEAD `7cc54f21918acdfd6f21b2cccaef9ac614645340`.
- Workflow file blob after merge: `a6a302d2944c8573a3060ebee7ef144321ebac95`.
- Static contract test file blob after merge: `4bb6cc91a609585d59c091f461bcfc7998e615f7`.

## Live SentinelX inventory
- Free plan; one active slot; 0 connected, 1 available.
- 6 offline ephemeral enrollment records; 3 disabled hosts.
- No active runner remains. No physical host was activated.

## Status
- PR #274: MERGED.
- Static contract tests and workflow syntax/security checks: VERIFIED.
- Browser binary discovery and DevTools readiness checks now use the service owner identity: VERIFIED at source/CI level.
- Runtime browser open/snapshot/close after PR #274: NOT RUN.
- Chrome startup on the ephemeral runner: NOT VERIFIED.
- Contour A: NOT ACCEPTED.
- Contour B: BLOCKED.

## Next single runtime gate
The previous one-time enrollment code has been consumed by run 49116453941. A fresh one-time value must replace the existing Actions secret `SENTINELX_ENROLL_CODE` before the next manual dispatch. The connected GitHub integration cannot update Actions secrets or invoke `workflow_dispatch`; owner UI action is required. Do not share the code in chat. Dispatch the workflow once on branch `Основной`, then inspect direct Chrome readiness, Agent Browser open/snapshot/close, SentinelX service health, capabilities and teardown. No additional code changes are planned unless the next run supplies new failure evidence.

## Links
- PR #274: https://github.com/VlDMlNSh/developer-cloud-pool/pull/274
- Final merge: https://github.com/VlDMlNSh/developer-cloud-pool/commit/7cc54f21918acdfd6f21b2cccaef9ac614645340
- Failed diagnostic run: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49116453941
- Next runtime workflow: https://github.com/VlDMlNSh/developer-cloud-pool/actions/workflows/sentinelx-ephemeral-runner-dispatch.yml
- Active governance ruleset: https://github.com/VlDMlNSh/developer-cloud-pool/rules/26550182
- Canonical MediaHub map (reference only; Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
