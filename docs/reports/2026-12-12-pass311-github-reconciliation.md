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


## Pass 311 follow-up — Agent 4 immutable-target provenance hardening

A separate source-level review of MediaHub PR #760 identified a provenance gap: the signed controller payload carried `target_sha`, and the child checked out that SHA, but the post-run validator did not verify that the generated PR commit descended from it. This did not establish exploitation; it meant that the immutable-target guarantee was not yet enforced on the output commit.

The gap was fixed on the MediaHub PR #760 branch only:
- Workflow now creates the unique output branch with the GitHub REST API at exactly the signed `target_sha` before invoking Gemini. If ref creation fails (including an existing UUID branch), the workflow fails closed and never reuses a branch.
- The model-facing GitHub MCP allowlist no longer includes `create_branch`; the pre-created branch is supplied explicitly to the bounded Agent 4 task.
- Post-run validation now fetches the branch commit and requires the branch ref SHA to match that commit SHA, exactly one parent, and that parent SHA to equal the signed `target_sha`.
- Added adversarial coverage for wrong parent, missing parent, multiple parents, commit SHA mismatch and missing/malformed target SHA, plus workflow contract checks.

MediaHub PR #760 exact head: `a79ee08973e4dba612e826cc0831427ce16e4fb2`; base `main` @ `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`; OPEN / DRAFT / UNMERGED; mergeable=true; 16 files; 29 commits ahead / 0 behind. Pass 311 blobs: workflow `44c68d427670ea684d25845842dda48bfb6eb70f`, validator `f4e5278c257f15c183df755823435da8f298e60c`, tests `87fbedbb38f18a6b2e490f2dfd43af9e159a398d`.

Exact-head CI SUCCESS on `a79ee08973e4dba612e826cc0831427ce16e4fb2`: Gemini workflow contract validation `48948456062`; Astra Verify `48948456043`; Astra Cloud Runtime `48948456055`; provider contract `48948456070`; AI Factory `48948456071`; caller-context probe `48948456081`; controller non-launching probe `48948456105`. The contract validation completed actionlint and all seven contract/test groups (62 tests reported across groups), including the Agent 4 provenance adversarial suite. Controller readiness/admission and `dispatch_and_monitor` were SKIPPED. No child was dispatched.

Formal reviews remain 0; independent security review NOT RUN. Agent 4 live execution NOT RUN; credential presence, account identity and quota separation NOT VERIFIED. No secret values read, provider/model calls, merge or deployment. Contour A remains BLOCKED / NOT ACCEPTED; Contour B remains BLOCKED.

This addendum updates the earlier Pass 311 reconciliation; the report/checkpoint and Context Window remain on the explicit Cloud Pool documentation working branch, not canonical.
