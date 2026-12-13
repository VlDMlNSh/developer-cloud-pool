# PASS347 — SentinelX runtime failure diagnosis and Agent Browser smoke hardening

Date: 2026-12-13

## Result

- Owner replaced the Actions enrollment secret and manually dispatched run [49111125545](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49111125545) on `Основной` at target SHA `c75baad16fbbbfb8ef082b5018827388213d9127`.
- Static security contract job `151070904954`: SUCCESS.
- SentinelX enrollment and pinned installer completed successfully. Agent Browser `0.45.0` installed and Chrome `159.0.8154.59` downloaded/installed under the service user's home.
- Failure localized to step `Install browser runtime for the SentinelX service identity`; `agent-browser doctor` exited 1. The workflow redirected its output to a temporary file and did not retain an artifact, so the exact failing doctor check is NOT VERIFIED. Do not infer the specific cause from the truncated public log.
- Unconditional teardown job step succeeded. No remote-control window was opened.
- SentinelX inventory after teardown: 0 connected; Free plan, one slot available; newly enrolled host `host_bae3c4a5d183fe21` is offline, along with two older ephemeral hosts. Three disabled hosts remain disabled.
- The one-time enrollment code was consumed by successful enrollment; it must not be reused.

## Investigation

- Read the pinned upstream Agent Browser `v0.45.0` doctor implementation and documentation.
- `doctor --json` returns structured summary and per-check IDs/statuses; `--offline --quick` skips external network probes and its internal browser launch probe.
- The prior invocation did not explicitly pass the service user's custom config and action-policy paths. The actual browser smoke test is now made explicit rather than relying on doctor's hidden launch test.
- No secret values or raw installer/doctor logs were read or exposed.

## Corrective change

Draft PR [#270](https://github.com/VlDMlNSh/developer-cloud-pool/pull/270), branch `fix/sentinelx-agent-browser-doctor-smoke-diagnostics`:
- Head: `112d1a2247cf2a79bda347bf104a967fdedc634b`.
- Base: `Основной` at `c75baad16fbbbfb8ef082b5018827388213d9127`.
- Passes the exact service-user config and action-policy paths to Agent Browser.
- Runs offline/quick JSON doctor preflight and logs only summary counts plus failed check category/ID; raw diagnostics remain private and are removed.
- Performs a real read-only `about:blank` open, snapshot, and close under the same policy.
- Extends static workflow contract assertions.
- Exact-head CI 2/2 SUCCESS:
  - SentinelX Runner Contract run `49111518621`, job `151072159242`.
  - Pool Contract Validation run `49111518665`, job `151072159343`.
- PR #270 remains OPEN / DRAFT / UNMERGED. No runtime retry was dispatched from this change.

## Status

- Runtime enrollment: SUCCEEDED.
- Agent Browser runtime qualification: NOT VERIFIED (previous doctor check failed; corrected diagnostics/smoke path awaits merge and a fresh run).
- PR #270 static CI: 2/2 SUCCESS.
- SentinelX host connected/capabilities/allowlist: NOT VERIFIED.
- Contour A: NOT ACCEPTED.
- Contour B: BLOCKED.

## Next

1. Review and merge PR #270 after governance/review.
2. Replace `SENTINELX_ENROLL_CODE` with a fresh one-time code directly in GitHub Actions Secrets; never paste it into chat.
3. Manually dispatch the workflow from `Основной`.
4. Verify doctor check IDs, real browser smoke, connected host capabilities/allowlist, remote read-only browser smoke, and teardown.
5. Continue independent Contour A qualification only after all acceptance gates pass.

## Evidence

- Runtime run: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49111125545
- PR #270: https://github.com/VlDMlNSh/developer-cloud-pool/pull/270
- SentinelX CI: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49111518621
- Pool CI: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49111518665
- Canonical MediaHub map (reference only; Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
