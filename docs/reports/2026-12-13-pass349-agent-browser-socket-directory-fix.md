# PASS349 — Agent Browser socket permission failure isolated and corrected in PR #271

Date: 2026-12-13

## Verified runtime evidence

- PR #270 was merged by owner at merge commit `10113315ade4286dcf932911642af3d5ec4822a1`.
- Runtime workflow run [49112108068](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49112108068) ran on `Основной` at that merge commit.
- Static contract job `151074044231` SUCCESS.
- SentinelX enrollment and pinned installation succeeded. Agent Browser 0.45.0 and Chrome 159 installed.
- Agent Browser doctor returned SUCCESS: 8 pass, 1 warn, 0 fail.
- The next command `open about:blank` failed with `Failed to create socket directory: Permission denied (os error 13)`.
- Unconditional teardown succeeded. Remote-control window was skipped. No connected host remains.
- SentinelX inventory after run: 0 connected; Free plan 1 active slot available; 4 offline enrolled ephemeral hosts; 3 disabled hosts.

## Root-cause analysis

- This is not a Chrome installation or doctor failure. The doctor passed.
- The failing operation is Agent Browser daemon socket-directory creation.
- Pinned Agent Browser 0.45.0 source (`cli/src/connection.rs`) resolves the socket directory in this order: `AGENT_BROWSER_SOCKET_DIR`, `XDG_RUNTIME_DIR/agent-browser`, `$HOME/.agent-browser`, then temp directory. The explicit override is supported in the pinned version.
- Runtime logs do not reveal which fallback path was selected, so the exact resolved directory remains NOT VERIFIED. The evidence establishes that the selected directory was not writable by the `sentinelx` service identity.
- Reuse-first decision: use the upstream-supported `AGENT_BROWSER_SOCKET_DIR` rather than patching Agent Browser or adding another dependency.

## Corrective PR #271

- PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/271
- Branch: `fix/sentinelx-agent-browser-socket-dir`
- Base SHA: `10113315ade4286dcf932911642af3d5ec4822a1`
- Head SHA: `d397ce43e10768453f04058bbd816f4cf9b41516`
- Workflow creates `/run/sentinelx-agent-browser` owned by `sentinelx:sentinelx`, mode `0700`.
- `AGENT_BROWSER_SOCKET_DIR` is passed to doctor, browser open/snapshot/close, and teardown.
- Teardown removes the private runtime directory after disabling the service.
- Static tests assert the directory ownership/mode and consistent use during teardown.
- Read-back confirmed the intended diff and preserved read-only action policy, manual-only workflow dispatch, strict default-branch guard, and unconditional cleanup.

## CI / governance

- Exact-head CI 2/2 SUCCESS:
  - SentinelX Ephemeral GitHub Runner Contract run [49112375722](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49112375722), job `151074901533` SUCCESS.
  - Pool Contract Validation run [49112375725](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49112375725), job `151074901512` SUCCESS.
- PR #271 moved from Draft to Ready for Review; OPEN / UNMERGED / mergeable=true.
- Review submissions: 0. Active branch ruleset continues to require a PR, zero approvals, and resolved review threads. Owner merge required.
- No new runtime dispatch performed by this PR. No secret read/write or new enrollment code minted.

## Current status

- Runtime browser qualification: NOT VERIFIED (specific socket-directory fix has not yet been exercised in a runtime).
- Contour A: NOT ACCEPTED.
- Contour B: BLOCKED.
- Gemini/Claude: NOT RUN.
- No physical host activation, paid fallback, or production mutation.

## Next critical step

Owner reviews and merges PR #271. Then perform one runtime retry using a fresh one-time enrollment code value in the existing Actions secret `SENTINELX_ENROLL_CODE`, and manually dispatch the workflow. The assistant must then inspect the run, confirm socket directory creation, browser open/snapshot/close, SentinelX host capabilities/allowlist, bounded remote read-only browser smoke, and teardown. No additional code change should be made unless the new run supplies new concrete failure evidence.

## Canonical links

- PR #271: https://github.com/VlDMlNSh/developer-cloud-pool/pull/271
- Failed runtime run: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49112108068
- Exact-head CI run 49112375722 and 49112375725.
- Workflow: https://github.com/VlDMlNSh/developer-cloud-pool/actions/workflows/sentinelx-ephemeral-runner-dispatch.yml
- Canonical MediaHub map (Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
