# Pass 311 — GitHub governance and recovery reconciliation

Date: 2026-12-12 (Europe/Vilnius)

## Target and scope
- Cloud Pool repository: `VlDMlNSh/developer-cloud-pool`.
- Canonical branch: `Основной` @ `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`.
- Documentation working branch: `docs/pass298-current-base-integration-audit-2026-12-11`; pre-write head observed in PR #249 at `e9dc3905e574fa9026102c2b5da94fda41732916`.
- Scope: read-only reconciliation of canonical HEAD, PR #254 recovery, PR #249 documentation integration, active rulesets, MediaHub PR #760 exact-head CI and Issue #301; publish this report/checkpoint and refresh the Context Window on the explicit working branch only.
- No canonical writes, merge, dispatch, provider calls, secret reads, deployment or infrastructure changes.

## Cloud Pool canonical recovery
- Canonical `Основной` HEAD confirmed by GitHub as `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b`.
- PR #254: OPEN / DRAFT / UNMERGED; head `78b1ea9a2c92e92c7869d84f1d84fd7bf943173b`; base is canonical HEAD above; mergeable=true at read-back.
- PR #254 changes exactly three documentation paths: restores `docs/context/GITHUB-CONTEXT-WINDOW.md` to pre-incident blob `d8580c147ef3ed25e2fa3aa42c5706bfe3d83a01`, removes the Pass 310 checkpoint and report. Total: 0 additions / 121 deletions.
- PR #254 exact-head workflow runs: 0 returned. Docs-only CI: NOT RUN.
- Formal reviews: 0; inline threads: 0.
- This is a recovery proposal, not a completed recovery. Canonical remains at the incident-containing SHA until PR #254 is integrated.

## Documentation PR #249
- OPEN / DRAFT / UNMERGED; pre-refresh head `e9dc3905e574fa9026102c2b5da94fda41732916`; base `c0ab6a2e610901e3f070c59e895897416416c9a1`; mergeable=false.
- Compare from current canonical `cc8d2d1aaabc791e279cc0ec76fba620f2a9af9b` to PR #249 head: `diverged`, 30 commits ahead, 6 behind, merge base `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Exact-head Actions runs for the pre-refresh head: 0 returned. Documentation CI: NOT RUN.
- The Pass 311 documentation artifacts and Context Window refresh are published only on this working branch, with explicit branch targeting. This does not resolve ancestry divergence or make the branch canonical.

## Governance
- Cloud Pool ruleset #26550182 is active for `Основной`: PR required, deletion and non-fast-forward prohibited, review-thread resolution required, required approvals=0, no bypass actors; current connected identity can_bypass=never.
- The ruleset does not require an approving review, but this recovery remains draft and has no independent review. No merge was performed.
- Classic branch protection endpoint remains NOT VERIFIED where the connected read integration lacks administration permission.

## MediaHub Agent 4 cross-repository gate
- MediaHub PR #760: OPEN / DRAFT / UNMERGED; exact head `428467356d4537fd6b8ec16d6cf833720049a59b`; base `main` @ `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`; mergeable=true at read-back.
- Exact-head workflow runs all SUCCESS: Gemini workflow contract validation `48942600564`; AI Factory `48942600557`; provider contract `48942600555`; Astra Verify `48942600554`; Astra Cloud Runtime `48942600556`; controller non-launching probe `48942600588`; caller-context probe `48942600547`.
- Controller readiness and dispatch jobs were SKIPPED. No child execution or Gemini provider call occurred.
- Formal reviews=0; review threads=0. Active MediaHub ruleset #26108066 has five strict required status contexts, PR and thread-resolution rules, and 0 required approving reviews.
- Agent 4 credential presence, identities of four upstream accounts and separate quota domains remain NOT VERIFIED. No secret values were read.
- Issue #301 remains OPEN and describes planning/source evidence; queue CAF-Q-001…015 is documentary, not a live scheduler. It states this issue does not itself authorize credentials, provider calls, dispatch, merge or deployment.

## Reuse First
- ADAPT the existing recovery-PR pattern and existing Cloud Pool documentation working branch; no new dependencies or runtime components introduced.
- No OSS component was required for this state-reconciliation/documentation-only pass.

## Status and next gates
- Recovery PR #254: review/merge decision pending; canonical recovery NOT COMPLETE.
- PR #249: ancestry divergence BLOCKED; exact-head CI NOT RUN.
- Agent 4 contract suite: VERIFIED by exact-head CI; live execution NOT RUN; credential/account/quota qualification NOT VERIFIED.
- Contour A: BLOCKED / NOT ACCEPTED.
- Contour B: BLOCKED.
- No secrets, dispatch, provider invocation, merge, deployment or production mutation.

## Evidence
- PR #254: https://github.com/VlDMlNSh/developer-cloud-pool/pull/254
- PR #249: https://github.com/VlDMlNSh/developer-cloud-pool/pull/249
- PR #760: https://github.com/VlDMlNSh/mediahub-os/pull/760
- Issue #301: https://github.com/VlDMlNSh/mediahub-os/issues/301
- Cloud Pool ruleset: https://github.com/VlDMlNSh/developer-cloud-pool/rules/26550182
- MediaHub ruleset: https://github.com/VlDMlNSh/mediahub-os/rules/26108066
- Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md

## Next bounded mission
1. Owner reviews the three-file recovery diff in PR #254 and decides whether to merge it.
2. After integration, re-read canonical HEAD and re-evaluate PR #249 ancestry; rebuild/rebase the documentation integration branch safely if needed.
3. Obtain independent security review of MediaHub PR #760, then complete credential metadata/account/quota checks without reading secret values. Do not dispatch before gates pass.
