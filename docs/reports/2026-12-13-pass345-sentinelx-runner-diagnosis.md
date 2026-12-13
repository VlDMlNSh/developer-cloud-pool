# PASS345 — SentinelX runner dispatch diagnosis and Agent Browser path fix

Date: 2026-12-13

## Result

- Runtime qualification remains BLOCKED / NOT VERIFIED.
- Root cause of the first live run's post-install failure was identified from Actions logs: the SentinelX install step succeeded, but the service-user browser setup failed because `agent-browser` was not on the `sentinelx` user's PATH.
- A follow-up run attempted to reuse the same one-time enrollment code. The pinned upstream enrollment helper explicitly documents that codes work once; the second run failed during enrollment. This is consistent with the first run having consumed the code.
- PR #269 opened as DRAFT against `Основной` to fix absolute executable invocation and add safe failure-category diagnostics.

## Evidence

- First live dispatch: [run 49088054572](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49088054572), job `150998076007`.
  - SentinelX installation step SUCCESS.
  - Browser runtime step FAILED with `env: agent-browser: No such file or directory`, exit 127.
  - Unconditional teardown step SUCCESS.
- Follow-up dispatch: [run 49088119446](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49088119446), enrollment failed at installer line 520. No raw installer output or secrets were exposed.
- Pinned upstream `enroll.py` at `918fa351cf1c487780e732f1ec50c49f8d0bcfa4` documents one-time enrollment codes and explicit already-used/expired error categories.
- PR #269: https://github.com/VlDMlNSh/developer-cloud-pool/pull/269
- PR head: `7528191dc6cc3308adf4fa45b7ef3b3c6315269e`
- Changed workflow blob: `a12195d571683dc3fbe28deeae97fb77949495a2`
- Changed test blob: `482ce08cf5cd5dfdf3376046bd9f95bdeb8de3fe`
- Exact-head PR CI:
  - SentinelX Runner Contract [49088433966](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49088433966) — SUCCESS; job `150999204917`.
  - Pool Contract Validation [49088433965](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49088433965) — SUCCESS; job `150999204970`.
- Read-back confirmed absolute path usage for install/doctor/close and allowlisted failure categories. Tests assert the service-user path contract and non-sensitive diagnostics.

## Scope and safety

- Runtime step resolves `agent-browser` as the runner user and passes the absolute executable path to the `sentinelx` service identity. Cleanup uses the same guarded absolute-path strategy.
- Installer diagnostics now emit only fixed allowlisted categories (already used, invalid/expired, host disabled, empty input, unclassified); raw installer output remains withheld and deleted.
- Manual-only dispatch, strict default-branch guard, pinned upstream revisions, masked one-time secret, deny-by-default browser policy, bounded window and unconditional teardown remain unchanged.
- No secret values read or logged. No physical host enabled. No paid fallback, production action, Gemini dispatch or Claude Code run.

## Status and next

- PR #269: OPEN / DRAFT / UNMERGED; mergeability and reviews must be rechecked before integration.
- Exact-head CI: 2/2 SUCCESS.
- Runtime browser qualification: NOT RUN on the corrected code.
- SentinelX connected host state: recheck before any next attempt; ephemeral runner is expected to be gone after job cleanup.
- After PR #269 is merged, generate a fresh one-time enrollment code and replace the Actions secret directly in GitHub; never reuse the consumed code. Dispatch once from `Основной`, then verify host capabilities/allowlist, read-only browser smoke and teardown.
- Contour A NOT ACCEPTED; Contour B BLOCKED.
