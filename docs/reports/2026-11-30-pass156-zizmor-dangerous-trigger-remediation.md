# Pass 156 — Zizmor dangerous-triggers root cause and safe event redesign (2026-11-30)

## Target and scope
- PR #188 current head at audit: `d1ef4d88f2075a58035cb6dd908d04666745801e`.
- PR #188 API base metadata: `565404f84b6b86afb4dc2d8fa939341f42df6eca`; canonical default HEAD from Context Window: `34e8c055d20874966382a9de1b0c4ed341a667d2`. Metadata discrepancy retained; no rebase/retarget/merge.
- Scope: reproduce and classify Zizmor High finding; assess safe replacement preserving owner-only invocation. Read-only workflow/source analysis and documentation only.

## Exact evidence
- Pool Contract run [46501844861](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46501844861), job `142141647229`: SUCCESS on current PR head. Log excerpt identifies exactly:
  - High `error[dangerous-triggers]` at `.github/workflows/next-event-controller.yml:4:3`, trigger `issue_comment`.
  - Low `adhoc-packages` at `.github/workflows/dsh-runtime-evaluation.yml:61:11`.
  - 7 findings total, 5 suppressed, 1 low, 1 high. The workflow currently uses `--no-exit-codes`, so audit completion does not mean findings are cleared.
  - The same run's own contract checks pass: YAML syntax and owner /next controller read-only/non-dispatching invariants.
- D1 run [46501845026](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46501845026), job `142141647253`: SUCCESS; latest run metadata shows the isolated Workers-runtime D1 suite completed. This is not relevant evidence that the trigger finding is remediated.
- Workflow source: `.github/workflows/next-event-controller.yml` is an `issue_comment: created` workflow. It has explicit workflow/job read-only permissions, exact repository/Issue #96/non-PR/exact `/next`/numeric owner ID/sender ID/OWNER association checks, checks out only immutable `github.workflow_sha`, disables persisted checkout credentials, pins Node24 actions, and runs the bounded API collector. No PR head checkout or dispatch is present.
- Despite these mitigations, Zizmor flags `issue_comment` by trigger class, independent of the job-level owner predicate. Official rule documentation says it flags `issue_comment` from v1.31.0 and recommends replacing issue-comment developer workflows with workflows requiring a privileged user to add a label: https://docs.zizmor.sh/audits/#dangerous-triggers

## Reuse First / alternatives
1. **Preferred: owner-added label event.** Replace `issue_comment` with `issues: types: [labeled]`; require exact Issue #96, non-PR, exact label `owner-next-requested`, and immutable numeric `github.event.sender.id == 157891068` before any collector step. This follows Zizmor's documented remediation. The label event is not itself among the rule's listed dangerous triggers. Treat label and issue title/body as untrusted input; only fixed label and numeric sender identity are authority signals.
2. **Alternative: workflow_dispatch.** Safe trigger class and explicit owner-operated invocation, but it loses the in-issue command/label experience and requires the owner to open Actions and dispatch manually. Do not grant write permissions or add secrets.
3. **Reject: suppressing the audit, adding an ignore comment, or retaining issue_comment and claiming the actor gate clears the finding.** These hide or reclassify the finding without changing the trigger.
4. **Reject: workflow_run/pull_request_target or a privileged dispatch relay.** These add a trigger class already considered dangerous or introduce an unnecessary trust/permission boundary.

## Proposed migration contract (not implemented in this pass)
- Trigger only on `issues.labeled`; no `issue_comment` or `workflow_run`.
- Fixed label name `owner-next-requested`; issue number 96; issue must not be a PR; sender numeric ID 157891068; require OWNER association as defense in depth.
- A label removal/re-add may produce another event: collector must bind the event delivery, issue node ID, label identity, sender ID, immutable workflow SHA/run ID/attempt, and an idempotency key. Duplicate/replayed label events must not create duplicate admissions.
- Keep permissions limited to `contents: read`, `issues: read`, `actions: read`; checkout only `github.workflow_sha`; persist-credentials false; no PR ref checkout, no secrets, no provider calls, no D1 hosted writes, no dispatch, no executor launch.
- Adapt collector and adversarial tests to the `issues` webhook schema. Prove rejects for wrong issue, PR, wrong/missing label, non-owner sender, mismatched repository identity, stale/replayed delivery, workflow SHA mismatch and API identity mismatch.
- Update operator docs to explain that the owner requests work by adding the fixed label to Issue #96, and removes/re-adds only according to an idempotent, audited request protocol.
- Preserve fail-closed outputs: `dispatch=false`, `executionAuthorized=false`.

## Decision and status
- Root cause reproduced and VERIFIED from exact PR-head CI logs.
- No source/workflow behavior changed; no trigger migration implemented in this pass. This avoids silently changing the owner's /next interaction contract before its replacement protocol is reviewed.
- Zizmor High remains OPEN/BLOCKED. Low `adhoc-packages` remains separate and unresolved.
- PR #188 remains OPEN/DRAFT/UNMERGED; 0 formal reviews/threads per latest Context Window. Base metadata discrepancy remains.
- No secrets, key material, provider calls, dispatch, executor launch, hosted D1 writes, deployment, merge, paid resource or production mutation. Actual engineering time NOT MEASURED.
- Contour A BLOCKED / NOT ACCEPTED; Contour B DEFERRED.

## Next bounded pass
Implement the owner-added-label migration on the PR branch only, with exact issue/label/sender/replay guards and adversarial tests; keep the workflow read-only and non-dispatching. Then run pinned Zizmor in strict mode to verify High `dangerous-triggers` is gone; do not merge or activate while independent review and other governance/runtime gates remain open.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
