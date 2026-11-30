# Pass 156 checkpoint — Zizmor dangerous-triggers (2026-11-30)

- Target PR #188 head `d1ef4d88f2075a58035cb6dd908d04666745801e`; base metadata `565404f...`; canonical default `34e8c055d20874966382a9de1b0c4ed341a667d2`. Preserve discrepancy; no rebase/merge.
- Exact Pool Contract run 46501844861 / job 142141647229 SUCCESS. Zizmor log confirms High `dangerous-triggers` at `.github/workflows/next-event-controller.yml:4:3` (`issue_comment`), Low `adhoc-packages` at dsh-runtime-evaluation.yml:61:11; 7 total / 5 suppressed / 1 low / 1 high. Audit currently `--no-exit-codes`; green job does not clear findings.
- Current controller is tightly gated and read-only, but Zizmor flags the trigger class regardless of owner predicate. Official remediation recommends privileged-user label workflows.
- Preferred redesign: `issues: [labeled]`, fixed `owner-next-requested` label, Issue #96/non-PR, sender numeric owner ID 157891068 and OWNER association, strict idempotency/replay binding; keep read-only scopes, immutable workflow SHA checkout, dispatch=false/executionAuthorized=false.
- workflow_dispatch is safe alternative but degrades owner UX. Reject audit suppression or replacing with another dangerous trigger.
- Pass 156 research/source audit only; no code/workflow changes. High finding remains OPEN; Low finding separate. PR #188 OPEN/DRAFT/UNMERGED; no reviews per latest context. No secrets/provider/dispatch/executor/hosted D1/deploy/merge/paid resources. Actual time NOT MEASURED.
- Report: `docs/reports/2026-11-30-pass156-zizmor-dangerous-trigger-remediation.md`.
- Next: implement owner-added-label migration and adversarial tests on PR branch; run strict pinned Zizmor. No merge or activation.
- Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
