# PASS355 — Chrome Crashpad XDG runtime correction

- Date: 2026-12-13
- Scope: one bounded remediation pass for the Chrome startup failure observed after PASS354. No Contour B work.

## Target and runtime evidence

- Runtime target before this pass: default branch `Основной` at `7cc54f21918acdfd6f21b2cccaef9ac614645340`.
- User-dispatched workflow run [49120482984](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49120482984), run number 15, event `workflow_dispatch`, branch `Основной`, exact SHA above.
- Contract job `151100425223`: SUCCESS.
- Ephemeral runner job `151100465638`: FAILURE in browser runtime step.
- Chrome for Testing `159.0.8154.59`: download and installation SUCCEEDED.
- Agent Browser `0.45.0` doctor: exit 0, 9 pass, 1 warn, 0 fail.
- Direct Chrome launch as `sentinelx`: SIGTRAP / exit 133 before `DevToolsActivePort`; stderr category `crashpad_connection_reset`.
- Agent Browser `open about:blank`: exit 1 with the same Crashpad signature.
- Snapshot/close lifecycle was not reached. Teardown job step succeeded.
- SentinelX inventory after teardown: Free plan, 0 connected, 1 active slot available, 7 offline enrolled ephemeral records, 3 disabled. Latest run host `host_32fef1a68c9ba865` is offline. No physical host active.

## Root-cause analysis

The log proves that installation and the offline doctor pass; Chrome itself crashes before DevTools. This is not a download, socket-permission, or browser-policy failure.

The pinned SentinelX installer creates the system account with `useradd --system --home-dir "$INSTALL_DIR"`; the workflow had explicitly set `HOME`, `TMPDIR`, and `XDG_RUNTIME_DIR`, but had not explicitly created writable XDG config/cache directories. Chromium/Puppeteer documentation and reported Linux container failures identify missing or unwritable XDG config/cache paths alongside the same Crashpad startup failure family. The workflow intentionally withholds raw stderr; the observable runtime evidence is the allowlisted `crashpad_connection_reset` category and SIGTRAP exit 133. The `--database is required` text appears in related public reports, but was not exposed in this run's logs. This is a strongly supported remediation hypothesis, not a proven runtime root cause until the next run.

References:
- [Puppeteer troubleshooting — running in read-only containers](https://pptr.dev/troubleshooting#running-in-docker): writable XDG config/cache paths and writable profile paths are required.
- [Playwright issue #34031](https://github.com/microsoft/playwright/issues/34031): same Crashpad `--database is required` and connection-reset signature.
- [Pinned SentinelX installer](https://github.com/pensados/sentinelx-cloud-installer/blob/918fa351cf1c487780e732f1ec50c49f8d0bcfa4/install.sh): service account home is `INSTALL_DIR`.

## Change merged

- PR [#275](https://github.com/VlDMlNSh/developer-cloud-pool/pull/275), base `7cc54f21918acdfd6f21b2cccaef9ac614645340`, exact head `96103b9c99bbac37cd4ce17ea5b7c4211ef2e060).
- Creates `/run/sentinelx-agent-browser/chrome-config` and `chrome-cache` owned by `sentinelx:sentinelx`, mode 0700.
- Exports `XDG_CONFIG_HOME` and `XDG_CACHE_HOME` to both Agent Browser and the direct Chrome diagnostic.
- Adds static contract assertions for both paths.
- No `--no-sandbox`, no permission broadening, no secret changes, no policy relaxation, no production mutation.
- PR merged by squash. Merge commit and default branch `Основной` HEAD: `6beda1903ee9246f5928667afd0d686e09c21412`.

## Verification and governance

- Exact-head SentinelX contract CI: run [49121300546](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49121300546), job `151102992520`: SUCCESS.
- Exact-head Pool Contract Validation: run [49121300549](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49121300549), job `151102992102`: SUCCESS (YAML syntax and security invariants included).
- Post-merge workflow syntax/security validation: run [49121351226](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49121351226), job `151103148651`: SUCCESS.
- Active ruleset `26550182` applies to `refs/heads/Основной`; PR required, resolved review threads required, 0 approvals required, no bypass actors.
- PR #275 review submissions: 0; inline review threads: 0. Exact-head checks passed before merge.
- Workflow trigger remains `workflow_dispatch` only. Connected GitHub actions in this session expose read/inspection but no workflow dispatch or Actions secret-write action. No runtime was launched after this patch.

## Status

- Chrome download/install: SUCCEEDED.
- Agent Browser offline doctor: VERIFIED (9 pass, 1 warn, 0 fail).
- Chrome runtime startup before this patch: FAILED (exit 133).
- XDG remediation: MERGED; CI VERIFIED; runtime NOT VERIFIED.
- Browser open/snapshot/close: NOT VERIFIED.
- SentinelX ephemeral cleanup: SUCCEEDED; 0 connected hosts after run.
- Contour A: NOT ACCEPTED.
- Contour B: BLOCKED.

## Next gate

A new one-time ephemeral dispatch on `Основной` is required to verify the merged XDG correction. Do not reuse the consumed enrollment code from run 49120482984. No owner action is requested in this report; first preserve this checkpoint and then arrange one final runtime verification when the owner is ready. If Chrome still crashes, inspect actual resolved passwd home, XDG directory ownership/writability, Crashpad handler invocation, and kernel coredump metadata before proposing another change. Do not add `--no-sandbox`.
