# Pass 310 checkpoint — Gemini Agent 4 contract hardening

- Date: 2026-12-12.
- MediaHub canonical base: `main` @ `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`.
- MediaHub PR: #760, OPEN / DRAFT / UNMERGED.
- MediaHub branch: `feat/gemini-fourth-account-agent-2026-12-01`.
- Exact branch HEAD: `428467356d4537fd6b8ec16d6cf833720049a59b`.
- Agent 4 workflow now has only `contents: write`, `pull-requests: write`, `actions: read`; unnecessary `issues: read` removed.
- Provenance validator requires exactly one new Markdown file at dispatch-bound path, 1–200 lines, zero deletions, and checks GitHub PR detail plus changed-file API.
- Added adversarial tests for modified runtime/workflow paths, extra files, wrong path, oversized checkpoint and deletion.
- Exact-head CI SUCCESS: #48942600564 Gemini workflow contracts; #48942600557 AI Factory; #48942600555 provider contract; #48942600554 Astra Verify; #48942600556 Astra Cloud Runtime; #48942600588 controller probe; #48942600547 no-secret caller-context probe.
- Controller readiness and dispatch jobs were SKIPPED; no Gemini child execution took place.
- Reviews: 0. Ruleset active, but required approving reviews = 0. Independent review outstanding.
- Agent 4 secret existence/account identity/quota separation: NOT VERIFIED; no values read.
- Advisory minimums met (run-gemini-cli v0.1.22, Gemini CLI 0.64.0 >= 0.39.1), but CLI 0.73.0 announced 2026-12-08; upgrade requires compatibility test.
- No secrets/config changes, provider calls, dispatch, merge, deployment or production modifications.
- Status: Agent 4 documentation-only provenance gate VERIFIED; Agent 4 live executor NOT RUN; Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.
- Report: [Pass 310](../reports/2026-12-12-pass310-agent4-contract-hardening.md).
- Next: independent security review, then metadata-only credential/account/quota preflight; only after gates may a bounded Agent 4 canary be considered.
- Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md


## Cloud Pool Context Window publication status
- Documentation working PR #249: OPEN / DRAFT / UNMERGED; head `961a804dc844285bfe08586a45a02937f2df5f09`, base `c0ab6a2e610901e3f070c59e895897416416c9a1`, GitHub reports `mergeable=false`.
- No exact-head Actions run was returned for PR #249 head `961a804dc844285bfe08586a45a02937f2df5f09`. This checkpoint is read-back verified on the working branch only, not canonical.
