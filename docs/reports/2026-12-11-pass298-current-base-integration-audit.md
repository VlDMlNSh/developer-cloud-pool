# Pass 298 — current-base integration audit for D1 admission, controller and lease

Date: 2026-12-11  
Target canonical base: `Основной` @ `c0ab6a2e610901e3f070c59e895897416416c9a1`  
Working branch: `docs/pass298-current-base-integration-audit-2026-12-11`  
Scope: read-only GitHub reconciliation; no runtime source or migration changes.

## Decision and sequencing

The owner has explicitly chosen not to wait for an external independent reviewer before continuing engineering or launching the first controlled preview. External review is therefore not a prerequisite for this integration pass.

After the owner-authenticated preview becomes operational, the Cloud Pool itself must run an isolated, read-only internal review against an exact SHA using a separate ephemeral job/worktree and fresh model context. It must not inherit implementation scratch state, secrets, write/merge/dispatch/deploy authority, or unrestricted credentials. Record job/run IDs, route identity, target SHA, diff digest, tests, findings, verdict and timestamp. If model/quota identity is not separate, call it a second-pass review, not independent. This internal review remains a prerequisite to final Contour A ACCEPTED, but is deferred until after preview.

## Canonical ref and governance

- Default branch: `Основной`, HEAD `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Branch API reports `protected=false` and classic protection disabled.
- Active repository ruleset `26550182`, name `Основной — verified`, enforcement `active`, applies to `refs/heads/Основной`.
- Ruleset requires PRs, review-thread resolution, forbids deletion and non-fast-forward updates; required approving review count is 0; no bypass actors; current user cannot bypass.
- Do not describe the branch as ungoverned: the classic branch-protection field and active ruleset are separate mechanisms.
- The canonical README's previous dispatch rationale incorrectly attributed the disabled state to missing branch protection. Corrected in this Pass 298 branch: it now distinguishes active ruleset 26550182 from disabled classic protection and states that runtime qualification—not branch protection alone—controls dispatch. Dispatch remains disabled until D1/controller/lease/executor gates are integrated and qualified.

## PR ancestry reconciliation against canonical HEAD

GitHub compare API results, with canonical HEAD as base:

| PR | Purpose | Head SHA | Ahead | Behind | Compare status |
|---|---|---|---:|---:|---|
| #181 | D1 receipt/admission proof | `453d74ff70a67d3091d920281f6471a721f1808d` | 115 | 6 | diverged |
| #188 | read-only owner /next controller + D1 composition | `78d9c64ef515e5e36520578028014414daa54fb4` | 437 | 6 | diverged |
| #215 | backend attestation lease gate | `1faaaeca0327d05b2815b3602637c2f268610f3c` | 450 | 6 | diverged |
| #217 | trusted-time verifier binding | `c7557ebb68663d6fe2abde0d2e0c8f7b828713fe` | 446 | 6 | diverged |
| #218 | verifier/controller/four-agent integration | `cebf5091e377fddf5243e300c892f4dcafe85810` | 457 | 6 | diverged |
| #248 | Cloudflare Jarvis OAuth/runtime work; separate stack | `c0d5c67b0041b7cdc57d1208968ee70da046e310` | 154 | 2 | diverged |

All six PRs remain OPEN / DRAFT / UNMERGED at observation. None is a clean current-base integration candidate. The historical CI on these branches is not evidence for the current canonical merge result.

### Path and schema findings

- PRs #181, #188, #215, #217 and #218 all introduce the same `proofs/d1-ledger/` subsystem and the migration series `0001`–`0018`; these are not independent additive schema packages. Their repeated path ownership means selecting a PR wholesale risks importing stale revisions and duplicate documentation/CI.
- PR #181 is the earliest D1 receipt base, but does not contain later controller/backend attestation and trusted-time hardening.
- PR #188 contains the read-only `.github/workflows/next-event-controller.yml` and the controller collector, but the workflow is not present on canonical default branch in the last recorded check; a workflow existing only on a PR branch cannot be relied on as the active default-branch issue_comment controller.
- PR #215 and #217 are both based on the old PR #188 controller SHA. #217 contains the later trusted-time verifier revision; #215 and #217 must not be combined by cherry-picking whole branches.
- PR #218 contains additional controller composition and four-agent wave contract work, but its ancestry and file set are broader still. It is not a minimal integration branch.
- D1 atomic admission, immutable attempts, fencing, backend attestation, trusted time and source-comment receipts must be treated as one ordered proof chain. Do not copy isolated migrations without their matching adapters, tests, migration-upgrade checks and source provenance.
- Issue #140 remains OPEN and describes the current-base D1 admission/lease proof chain. Its contract states that the isolated D1 proof is NOT QUALIFIED and dispatch must remain disabled.
- PR #248 is a distinct Cloudflare Jarvis runtime/OAuth path and does not resolve D1 admission/controller/lease ancestry. Its exact-head CI success recorded separately does not qualify the pool executor.

## Selected integration strategy

1. Preserve canonical `Основной` unchanged.
2. Start a fresh current-base integration branch; do not merge or rebase the old PR stacks wholesale.
3. Port the smallest source/test/migration set in dependency order, preserving a single canonical migration sequence:
   - owner event/API envelope and independently derived Actions context;
   - route-evidence verifier and immutable qualification binding;
   - atomic D1 admission and source receipt;
   - immutable attempt and lease fencing using trusted time;
   - backend attestation binding to issuer, executor identity, capability, lease and fencing token;
   - read-only controller composition and exact default-branch activation contract.
4. For each vertical slice, port implementation, tests, migrations, package/lock changes and CI together; run fresh local tests and exact-head CI on the current base.
5. Keep `dispatch=false` and `executionAuthorized=false`. Preview is read-only/observer-only until explicit qualification gates are met.
6. Only after owner-authenticated preview works, execute the isolated internal review described above. No production dispatch/deploy is authorized by this report.

## Reuse First

The prior Pass 297 assessment remains applicable:
- ECC (MIT) — selective reuse of skills/agents only; pin source, disable hooks initially, no bulk MCP enablement.
- Free Claude Code proxy candidate FCC (AGPL-3.0-only) — ADAPT candidate only, NOT QUALIFIED; no install or provider calls; single provider/account/quota, no fallback, loopback and scoped credential requirements remain.
- Claude Code-first executor harness remains owner-approved in Issue #172. No new dependency is introduced in Pass 298.

## Verification and limitations

- Verified GitHub default branch HEAD, PR metadata, compare ancestry/file statistics, Issue #140 state/body, README, Context Window and active ruleset. Corrected and read back the stale README governance sentence on this branch.
- Current-base comparison shows PR #181: 115 ahead / 6 behind; #188: 437 / 6; #215: 450 / 6; #217: 446 / 6; #218: 457 / 6; #248: 154 / 2.
- Source code changes: 0. Migrations changed: 0. Tests run locally: NOT RUN. New CI: NOT RUN (documentation-only audit).
- No secrets read, provider calls, hosted D1 writes, dispatch, executor launch, merge or deployment.
- No conclusion that D1 is deployed or qualified. No conclusion that the current default branch has an active issue_comment controller workflow.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: DEFERRED.

## Metrics

- Engineering elapsed/active time: NOT INSTRUMENTED.
- Progress metric: integration ancestry and migration/path ownership mapped for six relevant PRs.
- Defects confirmed in this pass: 0 runtime defects; one stale README governance statement identified.
- Critical path: clean current-base D1 admission + controller + lease/fencing vertical slice, then read-only preview, then internal isolated review and qualification.

## Next bounded step

Pass 299: create a clean current-base code branch and port the first cohesive D1 proof slice (migration chain + matching admission/receipt adapters and tests) from the latest trusted-time source, resolving migration baseline and test/runtime compatibility before any controller activation. Keep all execution/dispatch gates false.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
