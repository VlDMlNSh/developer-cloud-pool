# PASS350 — live state reconciliation and PR #271 governance gate

Date: 2026-12-13

## Scope and target

One bounded pass: restore SentinelX continuity, re-read Cloud Pool Context Window and reconcile default branch, PR #271/#265, Actions evidence, ruleset and host inventory. No runtime dispatch, secret access, host activation, merge, or production mutation.

Target refs:
- Cloud Pool default branch: `Основной` @ `10113315ade4286dcf932911642af3d5ec4822a1`.
- Documentation continuation branch: `docs/pass336-free-tier-evidence-path-master-prompt-3-3`; pre-pass Context Window blob `9393699dfe5fc8f9bf5c7dd8d74f1f0dc8ef63c8`.
- PR #271 feature head: `d397ce43e10768453f04058bbd816f4cf9b41516`.

## Findings

1. SentinelX context `sxc_Q4TBM19D` resumed at revision 25. Live host inventory: Free plan, 1 active slot, 0 connected, 4 offline enrolled ephemeral hosts, 3 disabled hosts. No physical host was activated.
2. Repository metadata confirms the default branch is named `Основной`, not `main`. The user-provided `/blob/main/` Context Window URL is therefore stale/non-resolving for this repository. The actual current Context Window was read from the documented continuation branch; its PASS349 entry is current, while the file's top-level metadata still contains historical November information.
3. Default branch HEAD remains `10113315ade4286dcf932911642af3d5ec4822a1`; branch protection API reports protection disabled, but active repository ruleset ID `26550182` applies to `refs/heads/Основной`. Rules require PR, disallow deletion/non-fast-forward, require resolved review threads, allow 0 approvals, and have no bypass actors.
4. PR #271 remains OPEN, READY FOR REVIEW (not draft), UNMERGED, mergeable=true; head `d397ce43e10768453f04058bbd816f4cf9b41516`, base `10113315ade4286dcf932911642af3d5ec4822a1`, submitted reviews: 0. No merge performed.
5. PR #271 exact-head Actions: SentinelX contract run `49112375722` / job `151074901533` SUCCESS; Pool Contract run `49112375725` / job `151074901512` SUCCESS. The former ran static security contract tests; the latter validated YAML, dispatch-disabled invariant and pool security contracts. Commit status endpoint has zero legacy status contexts and reports pending; the named Actions runs are the positive CI evidence.
6. Runtime run `49112108068` is the latest dispatch observed after PR #270, on old default SHA `10113315...`, before PR #271 merge. Enrollment/install passed; browser install step failed; teardown passed; remote-control step skipped. No workflow_dispatch run exists after PR #271 head/CI in the current 100-run listing. Runtime fix remains NOT VERIFIED.
7. PR #265 remains OPEN / DRAFT / UNMERGED; documentation continuation head `a724a2bf37972ab9ddfe8953a528b8783a1ab422`; its base is a qualification-policy branch, not the default branch. PASS349 documents remain unpublished to default branch.
8. Available GitHub integration exposes read-only Actions fetch and repository file writes, but no workflow_dispatch action and no secrets metadata/write action. SentinelX has no safe path to place a fresh one-time enrollment code directly into GitHub Actions secret storage. Secret values were not read or modified.

## Reuse First

No new implementation was warranted: PR #271 already adopts the upstream-supported `AGENT_BROWSER_SOCKET_DIR` interface and adds a narrow owned runtime directory. Reopening the browser design or adding a workaround would duplicate the existing patch without new failure evidence.

## Status

- PR #271 code change: CI VERIFIED; merge/review gate BLOCKED pending owner review/merge.
- Runtime socket-directory fix: NOT VERIFIED.
- Contour A: NOT ACCEPTED.
- Contour B: BLOCKED.

## Required next step

Owner reviews and merges PR #271 through GitHub. After merge, replace the value of the existing `SENTINELX_ENROLL_CODE` secret with a fresh one-time code and manually dispatch the existing ephemeral-runner workflow on `Основной`. Do not send the code in chat. Then inspect the run and confirm the complete lifecycle: enrollment, host identity/capabilities/allowlist, doctor, explicit socket directory, open, snapshot, close, teardown, and zero remaining active ephemeral hosts.

## Evidence links

- PR #271: https://github.com/VlDMlNSh/developer-cloud-pool/pull/271
- SentinelX contract run: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49112375722
- Pool contract run: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49112375725
- Prior runtime run: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/49112108068
- PR #265: https://github.com/VlDMlNSh/developer-cloud-pool/pull/265
- Context Window: https://github.com/VlDMlNSh/developer-cloud-pool/blob/docs/pass336-free-tier-evidence-path-master-prompt-3-3/docs/context/GITHUB-CONTEXT-WINDOW.md
- Canonical MediaHub map (reference only; Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
