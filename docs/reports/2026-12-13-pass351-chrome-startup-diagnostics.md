# PASS351 — Chrome startup failure after socket fix

Date: 2026-12-13

## Runtime evidence
- PR #271 merged; target SHA `82e6be4d9caef60d20d5144ea2ac51b543e72a84`.
- Workflow run `49114564860`: contract job `151081797027` SUCCESS; runner job `151081846495` FAILURE.
- Chrome 159.0.8154.59 downloaded and installed successfully.
- Agent Browser doctor: exit 0, pass 9, warn 1, fail 0.
- The previous socket-directory permission failure is absent.
- `agent-browser open about:blank` fails because Chrome exits before writing `DevToolsActivePort`; stderr includes Crashpad `recvmsg: Connection reset by peer (104)`.
- Snapshot/close were not reached; teardown succeeded; remote-control step skipped.

## Diagnosis
Chrome is installed, but its process does not complete startup. The supplied stderr is insufficient to distinguish Crashpad database/permissions, Chrome sandbox startup, or Agent Browser launcher behavior. Do not apply `--no-sandbox` or another workaround without evidence.

Next diagnostic PR: run the exact installed Chrome binary directly as `sentinelx` with a fresh private user-data directory, loopback-only DevTools endpoint, bounded wait and sanitized stderr/exit capture; then run Agent Browser against the same controlled environment. This separates Chrome/runtime failure from Agent Browser launch integration.

## SentinelX inventory after teardown
Free plan; 0 connected; 1 active slot available; 5 offline enrolled ephemeral records (latest `host_df724b1367919ad0`); 3 disabled. No active runner remains.

## Status
- PR #271: MERGED.
- Socket directory fix: VERIFIED at doctor/permission layer.
- Chrome installation: SUCCEEDED.
- Chrome startup: FAILED.
- Full browser lifecycle: NOT VERIFIED.
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.

## Evidence
- Runtime: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49114564860
- Merge: https://github.com/VlDMlNSh/developer-cloud-pool/commit/82e6be4d9caef60d20d5144ea2ac51b543e72a84
- PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/271
