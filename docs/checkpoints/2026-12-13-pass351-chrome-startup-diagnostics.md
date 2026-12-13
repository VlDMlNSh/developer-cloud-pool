# PASS351 — Chrome startup failure after socket fix

- PR #271 merged; runtime target SHA `82e6be4d9caef60d20d5144ea2ac51b543e72a84`.
- Runtime run `49114564860`: contract SUCCESS; runner FAILURE.
- Chrome downloaded and installed; doctor exit 0, 9 pass, 1 warn, 0 fail.
- Socket permission error is absent. New failure: Chrome exits before DevToolsActivePort; Crashpad stderr reports recvmsg connection reset.
- Teardown SUCCESS; bounded remote-control step skipped.
- SentinelX: Free, 0 connected, 1 active slot, 5 offline enrolled ephemeral records, 3 disabled.
- Root cause not proven. Do not weaken Chrome sandbox. Next: diagnostic PR comparing direct Chrome launch and Agent Browser launch with same private profile/temp settings, loopback-only DevTools and sanitized stderr.
- Socket fix VERIFIED at permission/doctor layer; full browser lifecycle NOT VERIFIED. Contour A NOT ACCEPTED; Contour B BLOCKED.
- Report: ../reports/2026-12-13-pass351-chrome-startup-diagnostics.md
