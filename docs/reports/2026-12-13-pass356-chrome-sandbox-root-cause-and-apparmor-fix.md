# PASS356 — Chrome sandbox root cause and scoped AppArmor fix

- Date: 2026-12-13
- Scope: isolate and resolve the Chrome startup failure in Contour A. No Contour B work.
- Default branch: `Основной`
- Initial target: `6beda1903ee9246f5928667afd0d686e09c21412`
- Final default HEAD: `cfd948133ed52717de0ad82404dba6a405f7961f`

## Correction to PASS355 runtime chronology

- User-dispatched run [49120482984](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49120482984) ran on SHA `7cc54f21918acdfd6f21b2cccaef9ac614645340`.
- PR #275 containing the XDG config/cache correction was merged afterward, producing SHA `6beda1903ee9246f5928667afd0d686e09c21412`.
- Therefore run #15 did **not** exercise the XDG correction. It must not be used as evidence that the XDG patch failed.

## Root cause — VERIFIED

A secret-free GitHub-hosted Ubuntu 24.04 integration test reproduced the startup failure under a temporary `sentinelx` system account, the same service HOME, private socket directory, and XDG paths.

- First diagnostic run [49122330050](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49122330050) failed with Chrome stderr:
  `FATAL: ... No usable sandbox!`
- Chrome explained that Ubuntu 23.10+ AppArmor restrictions blocked unprivileged user namespaces.
- The following Crashpad CPU-frequency file warnings were secondary; they were not the startup blocker.
- The test also proved that `agent-browser install --with-deps` successfully installed system dependencies and Chrome for Testing 159.0.8154.59.

Authoritative references:
- [Ubuntu 24.04 release notes — unprivileged user namespace restrictions](https://documentation.ubuntu.com/release-notes/24.04/)
- [Chromium — AppArmor user namespace restrictions](https://chromium.googlesource.com/chromium/src/+/main/docs/security/apparmor-userns-restrictions.md)
- [Chromium Linux sandbox design](https://chromium.googlesource.com/chromium/src/+/HEAD/sandbox/linux/README.md)

## Reuse-first remediation — VERIFIED in integration smoke

Reused Agent Browser 0.45.0 and its Chrome for Testing runtime; no browser fork or replacement.

- The Chrome directory is staged at `/opt/sentinelx-browser`, owned by root and made non-writable.
- A dedicated AppArmor profile grants `userns` only to `/opt/sentinelx-browser/chrome-*/chrome`.
- Agent Browser uses the staged executable through `AGENT_BROWSER_EXECUTABLE_PATH`.
- Chrome's internal sandbox remains enabled.
- No `--no-sandbox`, no global AppArmor sysctl change, no SUID helper in the final implementation, and no SentinelX sudo grant.
- The profile is unloaded and the staged browser/profile directories are removed during unconditional teardown.

Smoke PR [#276](https://github.com/VlDMlNSh/developer-cloud-pool/pull/276), exact head `441c22a0e209988a83deec31e49e93e228c58005), run [49122907982](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49122907982): SUCCESS.
- Full `agent-browser doctor --offline --json`: 8 pass, 1 warn, 0 fail.
- Launch + `about:blank`: 2.76 seconds.
- Agent Browser `open about:blank`, `snapshot`, URL verification, and `close`: PASS.
- Temporary AppArmor profile and test identity/files were cleaned up.
- No SentinelX enrollment secret or runtime dispatch was used.

A SUID sandbox-helper alternative was also smoke-tested successfully, but was not selected for production; the narrower path-scoped AppArmor approach avoids adding a setuid-root helper.

## Merged changes and verification

1. PR [#276](https://github.com/VlDMlNSh/developer-cloud-pool/pull/276) — opt-in, secret-free service-user browser smoke job.
   - Merge SHA: `6b20143896bd7d81f215cccc8131fdcd11185101`.
   - Post-merge Pool Contract Validation run [49123404988](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49123404988): SUCCESS.

2. PR [#277](https://github.com/VlDMlNSh/developer-cloud-pool/pull/277) — production SentinelX workflow uses root-owned Chrome staging and scoped AppArmor profile.
   - Exact head before merge: `29ef0173ab19756929d9fb45b609e5f9438b75f5`.
   - Exact-head Pool Contract Validation run [49123428432](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49123428432): SUCCESS.
   - Exact-head SentinelX static contract run [49123428476](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49123428476): SUCCESS.
   - Merge SHA and final `Основной` HEAD: `cfd948133ed52717de0ad82404dba6a405f7961f`.
   - Post-merge Pool Contract Validation run [49123543866](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49123543866): SUCCESS. Its opt-in browser-smoke job was correctly skipped on the push event; browser lifecycle evidence is from PR #276 run #49122907982.

## Governance, provenance, and limits

- Active ruleset `26550182` targets `refs/heads/Основной`; requires PRs and resolved review threads; requires 0 approvals; has no bypass actors; current user cannot bypass.
- PR #276 and #277 had 0 submitted reviews and 0 review threads. No unresolved threads.
- Classic branch-protection API returned 403 for this integration: classic branch protection details are NOT VERIFIED. The active repository ruleset was independently read and confirmed.
- Gemini and Claude roles: NOT RUN. No approved-controller dispatch was performed.
- GitHub integration can inspect files, PRs and Actions runs, but exposes no `workflow_dispatch` action and no Actions secret-write action. The generic GitHub fetch action is GET-only.
- No secret values were read or changed. No enrollment code was generated. No physical SentinelX host was activated. No paid fallback was used.
- Chrome for Testing version observed in the smoke run: 159.0.8154.59. Agent Browser is pinned to 0.45.0; Chrome itself is still resolved by the installer rather than an explicit repository version pin. Record this as a reproducibility/provenance follow-up.

## Status

- AppArmor/user-namespace root cause: VERIFIED.
- Browser launch on stock Ubuntu 24.04 with the final scoped AppArmor approach: VERIFIED in GitHub-hosted smoke.
- `open` / `snapshot` / URL / `close` lifecycle: VERIFIED in GitHub-hosted smoke.
- Production SentinelX workflow fix: MERGED; exact-head and post-merge CI VERIFIED.
- Actual SentinelX ephemeral enrollment/runtime after the final merge: NOT RUN / NOT VERIFIED.
- Full Cloud Development Pool acceptance: NOT ACCEPTED.
- Contour B: BLOCKED.

## Next gate

One final SentinelX runtime verification is still required. The previous one-time enrollment code was consumed by run #49120482984. Because the connected GitHub integration cannot update Actions secrets or call `workflow_dispatch`, owner action is required once: create a fresh one-time enrollment code, replace the existing `SENTINELX_ENROLL_CODE` secret without sharing the value, and dispatch the workflow on `Основной`. Inspect the result once: Chrome startup, Agent Browser open/snapshot/close, remote-control window, capability boundaries, and unconditional teardown. Do not schedule repeated launches before analyzing the first result.

Workflow: https://github.com/VlDMlNSh/developer-cloud-pool/actions/workflows/sentinelx-ephemeral-runner-dispatch.yml

Canonical MediaHub map (reference only; Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
