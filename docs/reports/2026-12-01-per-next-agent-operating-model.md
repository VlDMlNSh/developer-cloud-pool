# Pass — per-/next agent operating model and dispatch gate review

**Date:** 2026-12-01  
**Status:** source/documentation review VERIFIED; Gemini dispatch NOT RUN / BLOCKED  
**Contour:** A only

## Target and scope
- Cloud Pool base/default branch: Основной @ 34e8c055d20874966382a9de1b0c4ed341a667d2.
- Documentation branch: docs/next-agent-pool-operating-model-2026-12-01, created from that exact SHA.
- Scope: inspect the MediaHub Gemini controller and Cloud Pool operating constraints; document a repeatable per-/next orchestration model and blockers. No runtime, secret, deployment, or product-scope changes.

## Evidence read
- MediaHub main: 1694cde38c7b7d69baf9676b4908c1bb6e197fbe.
- Gemini controller workflow blob: 7799f0fc713c5bd772ce6820df40a926a83445c8.
- MediaHub Bootstrap on docs/mediahub-chat-tree-map-20261012, blob 2bf4e71fa5ad9b0c0f6abcc908659b6b1f0c5611.
- Issue #301: OPEN; last updated 2026-11-16; 285 comments at read time.
- Cloud Pool supervisor architecture blob: 3ac28f2f105a20a4eed5d93168bbe84d2d5273b8.
- Cloud Pool default branch API read-back: protected=false; built-in branch protection disabled. Effective ruleset details NOT VERIFIED.

## Findings
1. Controller source contains three Gemini child roles: implementation (Agent 1), contract/test verification (Agent 2), and security/provenance audit (Agent 3). ChatGPT is coordinator/integrator; a fourth Gemini executor is not established by the current controller.
2. The /next bridge is an owner-authored exact /next comment on non-PR Issue #301. Duplicate-comment suppression is present. One immutable target SHA is used for signed child dispatch.
3. Controller timeout is 40 minutes. GitHub-hosted jobs are ephemeral with a six-hour hard boundary. This is not a 24-hour daemon. General automatic checkpoint/resume remains unimplemented/not qualified.
4. Agent dispatch remains fail-closed on MEDIAHUB_GEMINI_BATCH_ENABLED, trusted main, and required controller secrets. Bootstrap additionally requires independent security review, exact-main CI, secret/variable metadata and least-privilege scope, governance, and trusted-main no-secret probe acceptance.
5. Required gates were not all verified closed in this pass. No /next trigger comment was posted and no controller/child runs were started. Secret values were not read.
6. Reuse-first: retain GitHub Actions + Issues and existing signed controller/child workflows. Do not add another orchestrator/database/broker/always-on host before qualification.

## Operating model adopted
After gates close, each /next cycle should refresh both repositories and exact-head evidence; freeze one immutable Contour A target SHA; dispatch exactly one bounded three-role batch through the approved controller; inspect child run/job IDs, conclusions, logs, artifacts and digests; continue primary Cloud Pool work in the coordinating chat; then update Context Window/checkpoint/report. Longer work is checkpointed and resumed in later bounded runs, not represented as a continuous daemon.

## Validation and outcome
- Source read-back: VERIFIED.
- Documentation changes: prepared on a dedicated branch; PR and final commit SHA to be recorded after write/read-back.
- Unit/integration tests: NOT RUN (documentation-only pass).
- Gemini dispatch: NOT RUN / BLOCKED by unverified security/governance gates.
- Deployment/provider calls/secret reads/merge/qualification/acceptance: NOT RUN.

## Next
Refresh Cloud Pool open PRs/issues and exact-head CI; verify effective rulesets and the latest Cloud Pool Context Window; then select the next bounded Contour A engineering slice. Separately close the MediaHub controller dispatch gates before any owner /next bridge trigger.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md

## Addendum — fourth Gemini role implementation and exact-head CI (2026-12-01)

- In response to the owner confirming four Gemini keys from distinct accounts, a fourth role was added as a candidate in MediaHub PR #760: https://github.com/VlDMlNSh/mediahub-os/pull/760.
- Agent 4 is Architecture & OSS Reuse Research and maps only to `GEMINI_API_KEY_4`. The workflow includes HMAC authorization, a secret-presence preflight, a unique dispatch-ID-bound branch, and the same PR provenance validator. The role is restricted to research/evidence/checkpoint output; no runtime edits, provider fan-out, merge or deployment.
- PR #760 head `56bfc1b9ef324e100b4b9bd6d770d0247e8301ed` exact-head CI is SUCCESS: Gemini workflow contract validation run `46698173987` (actionlint + 53 tests, no failures/errors); no-secret controller probe `46698174049` (dispatch jobs skipped); Astra Verify `46698174088`; provider contract `46698174173`; AI Factory `46698174152`; Astra runtime validation `46698174305` — all SUCCESS.
- PR #760 remains OPEN/DRAFT/UNMERGED with zero formal reviews. No Gemini child dispatch, provider calls, secret reads, deployment, merge, or Contour A qualification occurred.
- The owner reports four different-account API keys. `GEMINI_API_KEY_4` Secret existence, account identity and quota separation remain NOT VERIFIED; no secret values were read. Existing Controller admission gates remain blocking.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
