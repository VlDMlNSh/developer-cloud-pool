# Pass 310 — Gemini Agent 4 contract hardening

Date: 2026-12-12 (Europe/Vilnius)

## Target and scope
- MediaHub OS canonical base used by PR #760: `main` @ `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`.
- MediaHub working branch: `feat/gemini-fourth-account-agent-2026-12-01`.
- Exact resulting branch HEAD: `428467356d4537fd6b8ec16d6cf833720049a59b`.
- PR #760 remains OPEN / DRAFT / UNMERGED.
- Scope: harden Agent 4 post-run PR provenance to allow only one dispatch-bound Markdown checkpoint; reduce Agent 4 token permissions; add adversarial tests. No dispatch, provider/model invocation, secret reads, merge or deployment.

## Implementation completed and read back
1. `.github/workflows/gemini-agent-4.yml`
   - Removed unnecessary `issues: read`.
   - Agent job permissions now `contents: write`, `pull-requests: write`, `actions: read`.
   - Prompt pins the sole output path to `docs/checkpoints/agent-4-architecture-oss-research-<dispatch_id>.md`.
2. `scripts/validate_gemini_dispatch_pr.py`
   - Agent 4 live validator fetches PR detail and changed-file manifest.
   - Requires exactly one changed file; it must be newly added at the exact dispatch-ID-bound checkpoint path.
   - Requires 1–200 added lines and zero deletions.
   - All other Agent 1–3 validation behavior remains unchanged by the Agent-4-specific branch.
3. `tests/test_gemini_dispatch_pr_provenance.py`
   - Added positive Agent 4 checkpoint test.
   - Added negative tests for workflow/runtime path mutation, multiple changed files, wrong dispatch path, oversized file and deletions.
   - Added live API manifest-fetch test and least-privilege workflow contract test.

## Exact-head CI evidence
Exact HEAD: `428467356d4537fd6b8ec16d6cf833720049a59b`.

| Workflow | Run ID | Result |
|---|---:|---|
| Gemini workflow contract validation | 48942600564 | SUCCESS |
| AI Factory verification | 48942600557 | SUCCESS |
| Provider contract verification | 48942600555 | SUCCESS |
| Astra Verify | 48942600554 | SUCCESS |
| Astra Cloud Runtime Validation | 48942600556 | SUCCESS |
| Gemini controller non-launching probe | 48942600588 | SUCCESS |
| Non-launching caller-context probe | 48942600547 | SUCCESS |

The Gemini workflow contract job executed actionlint, caller-context contracts, reusable workflow contracts, controller transport contracts, child HMAC contracts, trigger-path coverage and the expanded dispatch provenance adversarial test suite; all steps succeeded.

The controller probe run has the admission and dispatch jobs SKIPPED. It did not launch Gemini children. No Agent 1–4 model run occurred.

## Security / governance review
- HMAC verification remains before the Agent 4 provider credential preflight.
- Agent 4 credential is referenced separately as `GEMINI_API_KEY_4`; its existence, account identity and quota separation remain NOT VERIFIED. Secret values were not read.
- Agent 4 execution remains unqualified: no live Gemini call, actual agent-generated checkpoint, account-specific quota observation or child-run artifact was produced.
- PR #760 has 0 formal reviews and remains Draft. MediaHub ruleset 26108066 is active and requires the five listed required status checks plus PR/thread-resolution constraints; its approving-review requirement is 0. Independent review remains outstanding under project qualification requirements.
- Classic branch protection endpoint returned 403 to the connected read integration: NOT VERIFIED.
- No bypass, merge, secret/configuration mutation, dispatch, external provider call or deployment.

## Reuse First
ADAPT the existing HMAC-authorized Agent 3 child workflow and shared provenance validator. No new runtime dependency, queue, database, broker or runner type was added.

## Technology watch
- Google advisory GHSA-wpqr-6v78-jr5g marks run-gemini-cli versions below 0.1.22 and Gemini CLI versions below 0.39.1 as affected; the Agent 4 branch pins the action at the v0.1.22 commit and CLI 0.64.0. This clears the advisory's minimum patched-version threshold, not a full independent security qualification.
- Official Gemini CLI release notes announce v0.73.0 on 2026-12-08. Current Agent 4 pin is 0.64.0: patched against the cited advisory but behind the current stable release. Do not upgrade without a bounded compatibility test.
- Sources: GHSA https://github.com/google-github-actions/run-gemini-cli/security/advisories/GHSA-wpqr-6v78-jr5g ; releases https://github.com/google-gemini/gemini-cli/blob/main/docs/changelogs/index.md

## Status
- Agent 4 documentation-only PR enforcement: VERIFIED by exact-head CI.
- Agent 4 live execution: NOT RUN.
- Four independent Gemini accounts / quotas: NOT VERIFIED.
- Contour A: BLOCKED / NOT ACCEPTED.
- Contour B: BLOCKED.

## Next
1. Obtain independent security review of PR #760 on its final SHA.
2. Resolve review findings and re-run exact-head CI.
3. Verify required secret/variable configuration without reading values, account identity references and provider quota boundaries.
4. Only then consider an explicitly authorized bounded Agent 4 canary through the trusted-main controller; no child dispatch before gates pass.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md


## Cloud Pool Context Window publication status
- Documentation working PR #249: OPEN / DRAFT / UNMERGED; head `961a804dc844285bfe08586a45a02937f2df5f09`, base `c0ab6a2e610901e3f070c59e895897416416c9a1`, GitHub reports `mergeable=false`.
- No exact-head Actions run was returned for PR #249 head `961a804dc844285bfe08586a45a02937f2df5f09`. Pass 310 report/checkpoint/context were read back on the working branch only; they are not canonical until normal integration succeeds.
