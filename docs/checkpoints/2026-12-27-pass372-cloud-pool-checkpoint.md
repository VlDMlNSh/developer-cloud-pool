# PASS372 checkpoint — Cloud Development Pool

- Date: 2026-12-27.
- Canonical target: `Основной` @ `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Working documentation branch: `docs/pass372-current-runtime-and-persistent-host-audit-2026-12-27`; not canonical until reviewed/merged.
- Workflow 52146834363 / job 161248381058 SUCCESS: SentinelX ephemeral runner and Agent Browser browser lifecycle passed (doctor 9/1/0; DevToolsActivePort ready; open/snapshot/close success).
- Qualification boundary: canonical teardown only reported “cleanup attempted”; teardown verification is NOT VERIFIED. PR #280 contains stronger checks but remains OPEN/DRAFT/UNMERGED on stale base `cfd948133ed52717de0ad82404dba6a405f7961f`; exact-head CI on its current head and independent review are NOT VERIFIED.
- SentinelX Free: 1 slot, 0 connected, 8 offline, 3 disabled. The just-used ephemeral runner disconnected. Three enrolled hosts are owner-disabled; do not target them while disabled.
- Next: owner re-enable the intended persistent enrolled host in SentinelX Dashboard; then verify host ID, capabilities, allowlist and read-only execution route. Separately reconcile PR #280 to current canonical base and rerun exact-head checks.
- No secrets read/changed; no provider calls; no model dispatch; no deployment or production mutation.
- Contour A NOT ACCEPTED; Contour B BLOCKED.
- Actual time not measured; no estimate assigned. Defects introduced: 0.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md


## PASS375 update — PR and runtime evidence reconciliation (2026-12-27)

- Canonical target remains `Основной` @ `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`; no canonical changes were made.
- PASS372 browser result rechecked from workflow `52146834363`, runner job `161248381058`: SUCCESS. Logs confirm Agent Browser 0.45.0, Chrome 159, doctor 9/1/0, Chrome DevToolsActivePort ready, Agent Browser open/snapshot/close succeeded. This is a real ephemeral GitHub-hosted runner execution.
- SentinelX current inventory: Free plan, one slot available, 0 connected, 8 offline, 3 disabled. `host_e424813bef668828` (the PASS372 ephemeral runner) is offline. No persistent executor is online.
- PR #284 current-base teardown candidate: head `0a5dc00dcc12044fb5de4d58b7c56ed0f9ba7d9a`, base `a831f4a...`, OPEN/DRAFT, mergeable; contract CI `52148816915` SUCCESS (14/14 Python tests), Pool Contract `52148816903` SUCCESS. Browser smoke job was SKIPPED; updated teardown has not yet been exercised in a live browser job. No review submissions.
- PR #285 and #286 are competing current-base Pages observer restoration candidates. PR #286 head `51a7ec16215c8210d09d43c437638ab198be25eb`; run `52149876981` SUCCESS, 9/9 tests plus hosted preview GET health contract and POST=405 check. The hosted preview is read-only and reports dispatch/task admission disabled. PR #285 remains a separate open draft; avoid merging both overlapping restoration candidates.
- PR #283 (this documentation branch) remains OPEN/DRAFT; all updates here are non-canonical until reviewed and merged.
- No secret access, enrollment, persistent host mutation, model/provider dispatch, deployment or production mutation. Contour A NOT ACCEPTED; Contour B BLOCKED.
- Next critical path: owner re-enable one explicitly approved already-enrolled persistent host, then verify exact identity/capabilities/allowlist and bounded read-only execution. In parallel, obtain review and resolve PR #284 / #286 without duplicate merges.
- Actual time not measured; no estimate assigned. No code defects introduced in this pass.


## PASS376 — exact-head observer candidate and governance reconciliation (2026-12-27)

- Canonical HEAD: Основной @ a831f4a76c66ef12474f8ab4a7ea899d751de4fd; unchanged.
- PR #285: OPEN/DRAFT, branch reconcile/pass374-live-preview-source-of-truth, head 865d00d3cf89f72a9e961e1e0971d456802f57cf, base canonical a831f4a..., 23 commits / 19 files. Exact-head CI:
  - https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52149662339 Pages Preview Smoke SUCCESS; validates public preview assets and live read-only EU D1 health contract, dispatch=false.
  - https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52149662303 Pool Contract Validation SUCCESS; SentinelX Chrome lifecycle job SKIPPED.
  - https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52149662296 Observer Validation SUCCESS.
  - Important limit: public smoke checks the existing preview deployment; it does not prove PR #285 was deployed. No PR review submissions or review threads observed.
- PR #286 overlaps the same observer restoration; keep it pending and do not merge both. PR #285 currently appears more complete because it restores the Hono Worker/test harness, package lock, D1 migration, direct Pages Worker tests and validation workflows. Independent review and deployment provenance remain outstanding.
- PR #284 remains OPEN/DRAFT; contract CI passed, but browser lifecycle job was skipped, so live teardown remains NOT VERIFIED.
- Active ruleset 26550182 is verified active for refs/heads/Основной: PR required, zero mandatory approvals, thread resolution required, deletion/non-fast-forward blocked, no bypass actors.
- SentinelX Free inventory: 0 connected, 8 offline, 3 disabled; no persistent executor. PASS372 ephemeral runner is offline. No owner-disabled host was enabled.
- No secrets read/changed, no provider/model calls, no Gemini/Claude dispatch, no deployment or production mutation. Reuse-first retained existing stack; no new component/dependency.
- Actual engineering time not measured; no estimate assigned. Defects introduced: 0.
- Status: exact-head CI for PR #285 VERIFIED within the stated scope; deployed observer preview is read-only; persistent execution BLOCKED; Contour A NOT ACCEPTED; Contour B BLOCKED.
- Next step: obtain independent review and resolve PR #285/#286 overlap into one candidate, then verify actual deployed commit provenance before moving toward authenticated control plane.


## PASS377 — SentinelX runner ID and current PR verification (2026-12-27)

- Fresh SentinelX inventory: Free plan, 1 slot, 0 connected, 8 offline, 3 disabled. Available slots: 1.
- Registered PASS372 GitHub-hosted ephemeral runner ID: `host_e424813bef668828` (hostname `runnervmdxvd2`, agent `0.23.64`). Last connected 17:43:14 UTC; disconnected 17:49:32 UTC with `connection_lost`. Enrollment intact, but currently OFFLINE and not targetable.
- Other offline enrolled host IDs: `host_014daf8a9ba612c6`, `host_32fef1a68c9ba865`, `host_bf1a247051957570`, `host_df724b1367919ad0`, `host_f54b1db134c3c634`, `host_bae3c4a5d183fe21`, `host_1545e4d8abfb9ada`, `host_905dcd3e518982b5`.
- Disabled by owner: `host_5f7264034bdf0b51` (Voktors-Mac-mini.local), `host_58114817a6ab4dd0` (mh-dev-01), `host_5bda3b5006655e9e` (mh-dev-02). No hosts were enabled or targeted.
- PR #285 exact-head CI remains all SUCCESS (52149662339, 52149662303, 52149662296); PR #286 exact-head CI all SUCCESS (52149876948, 52149876981); PR #284 exact-head CI all SUCCESS (52148816915, 52148816903). These runs validate their stated contracts; they do not prove PR #285 is deployed.
- PRs #283-#286 all OPEN/DRAFT, zero submitted reviews and zero review threads. #285/#286 overlap in Worker, migration, workflow, UI and Context Window; #285 is broader (19 files vs 11) and remains the consolidation candidate. Do not merge automatically. #284 browser teardown lifecycle remains NOT VERIFIED (job skipped).
- Canonical HEAD unchanged: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`. Documentation remains non-canonical on PR #283 branch.
- No secrets read, no activation, no dispatch, no deployment, no production mutation. Gemini/Claude NOT RUN. Actual time not measured; defects introduced: 0.
- Status: ephemeral browser smoke previously VERIFIED; persistent runner BLOCKED/OFFLINE; PR #285 CI VERIFIED within exact scope; Contour A NOT ACCEPTED; Contour B BLOCKED.


## PASS378 — ephemeral Agent Browser remote-control boundary (2026-12-27)

- Canonical target unchanged: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`; no canonical writes.
- Existing workflow run [52146834363](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52146834363) SUCCESS; both security contract and ephemeral runner jobs SUCCESS.
- Verified local runner browser lifecycle: Agent Browser doctor 9/1/0, Chrome ready, open exit 0, snapshot, close, teardown step completed.
- Remote SentinelX command during the six-minute availability window was not invoked in this run; remote browser control and end-to-end Cloud Pool task dispatch remain NOT VERIFIED.
- SentinelX now has 0 connected / 8 offline / 3 disabled; ephemeral host `host_e424813bef668828` is offline after run. No persistent host activation is needed.
- PR #283/#284/#285/#286 remain open draft/unmerged; #285/#286 overlap. No independent review found for #283/#285/#286. Active ruleset 26550182 remains active.
- No secrets, model/provider calls, deployment, D1 writes or production changes. Gemini/Claude NOT RUN. Actual time not measured; defects introduced 0.
- Report: `docs/reports/2026-12-27-pass378-ephemeral-agent-browser-remote-control.md`.
- Status: ephemeral provisioning/local browser smoke VERIFIED; remote Agent Browser control NOT RUN / NOT VERIFIED; Contour A NOT ACCEPTED; Contour B BLOCKED.
- Next: owner starts the existing ephemeral runner workflow on `Основной`, immediately sends `/next` during its six-minute window; run bounded public read-only Agent Browser command through SentinelX and verify teardown.


### PASS378 follow-up — Issue #5 and PR #284

- Issue #5 remains OPEN; PASS364 teardown finding is still applicable to canonical workflow.
- PR #284 current head `b46a441d57c963f0ceb424e136d0e06f64c46d80`, base canonical `a831f4a...`; adds CLI core-skill loading, allowlisted public-origin smoke, and fail-closed teardown verification.
- Exact-head SentinelX Contract run 52152862037 SUCCESS; Pool Contract run 52152861934 SUCCESS. Live Chrome lifecycle job SKIPPED on PR event. PR #284 remains OPEN/DRAFT/UNMERGED with no reviews.
- Canonical remains unchanged; do not claim new PR behavior is live. Remote SentinelX Agent Browser control remains NOT RUN / NOT VERIFIED.


### PASS378 owner prerequisite

- The previous successful ephemeral run consumed a one-time enrollment code. A fresh code must be generated in SentinelX and replace Actions secret `SENTINELX_ENROLL_CODE` before the next dispatch; never paste it into chat.
- Then run the manual workflow on `Основной` and immediately send `/next` within the six-minute window. GitHub Actions dispatch is not writable through the current connected GitHub interface.
- PR #284 exact-head SentinelX contract passed 14/14; Pool Contract passed; live browser lifecycle was skipped.
