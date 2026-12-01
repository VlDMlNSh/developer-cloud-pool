# Four-agent Cloud Pool operating model and resumable waves

Date: 2026-12-01
Status: OWNER-DIRECTED TARGET / WAVE CONTRACT IMPLEMENTED / LIVE DISPATCH BLOCKED

## Owner direction

The latest owner request sets this target operating mode:
- Every eligible ChatGPT `/next` keeps the primary ChatGPT engineering pass and adds a four-agent Cloud Pool work wave.
- Four fixed Gemini roles: Researcher, Implementation Engineer, Tester, Security Auditor.
- Each agent receives one unique bounded task envelope, its own credential-slot reference, and the same immutable target SHA.
- Agents may work in parallel. Their outputs are untrusted evidence/artifacts; ChatGPT and the trusted controller integrate, test and checkpoint the result.
- Long work may span several hours, overnight or up to 24 hours, but must be a sequence of bounded jobs with durable checkpoint/resume, not one unbounded process.
- Additional API providers can be added later through separate adapters with isolated identities, project quotas and policies.
- Free routes only; no paid fallback, key rotation, quota evasion, automatic provider substitution, or expansion of agent authority.
- Contour A remains the only active contour. Contour B is prohibited until Contour A is ACCEPTED.

This is the newest owner direction and supersedes the older November 17 preference that Gemini was merely optional supplementary work. It does not waive dispatch/security/privacy/governance gates.

## Current reality — the four agents are not deployed

### Existing candidate
- PR #107: https://github.com/VlDMlNSh/developer-cloud-pool/pull/107
- Branch: `feat/four-account-gemini-controller-2026-11-16`
- Candidate head: `027492668e7721a5371b38997bc76a6cd6a50cd4`
- Status: OPEN / DRAFT / UNMERGED; mergeable=true at Pass 164 recheck. This is metadata only, not approval to merge.
- It contains `scripts/gemini-four-agent-controller.mjs` and eight fake-client tests.
- No real Gemini request was made. The tests prove mocked four-client isolation only.
- It has no production Supervisor/Worker caller, approved dispatch workflow, durable wave queue/lease/fencing/recovery or live account/quota qualification.

### Approved controller missing
The required `.github/workflows/gemini-batch-dispatch-controller.yml` is NOT FOUND on the observed default branch or current PR #218 integration branch. Therefore the four-agent controller is not live and Gemini dispatch remains NOT RUN.

### Credential/account state
- Candidate source declares `GEMINI_API_KEY_1` through `GEMINI_API_KEY_4`; those names do not prove GitHub Secrets exist.
- Secret-name presence/scope: NOT VERIFIED. Secret values were not read.
- Four distinct Google identities/projects and quota ownership: NOT VERIFIED.
- Gemini applies rate limits per Google Cloud project, not per API key. Multiple keys from one project share its quota. Four different strings do not create four independent quota pools.
- No cross-account fallback, key rotation or round-robin quota substitution is permitted.

## Desired topology

```text
ChatGPT /next coordinator
  |-- restore context; verify refs, CI, issues, governance and budget
  |-- freeze immutable target SHA and bounded wave envelope
  v
Trusted Cloud Pool controller
  |-- durable idempotency, admission, leases/fencing and checkpoints
  |
  +--> Agent 1: Researcher
  +--> Agent 2: Implementation Engineer
  +--> Agent 3: Tester
  +--> Agent 4: Security Auditor
  |
  v
Child artifacts + SHA-256 digests + run/job IDs
  |
  v
Trusted validation -> tests/CI -> ChatGPT integration/review
  |
  v
Durable checkpoint -> next /next resumes only verified work
```

The agents are evidence producers, not maintainers:
- No child gets GitHub write credentials, workflow-dispatch rights, secrets-management permissions, merge/deploy permissions or production authority.
- Agent 2 may produce a patch/diff artifact in an isolated workspace; only a separate trusted controller can validate and stage it on a feature branch.
- Agents do not share prompts/task payloads or credentials.
- ChatGPT remains the primary integrator and may reject every child output.
- Agent failure or quota exhaustion does not block the primary ChatGPT pass.

## Fixed roles

| Child | Role | Required output |
|---|---|---|
| 1 | Researcher | Source-backed facts, Reuse First, license/activity/security fit, assumptions and unknowns |
| 2 | Implementation Engineer | Minimal patch artifact/proposal, interfaces, rollback and DoD; no direct push |
| 3 | Tester | Adversarial test matrix, expected results and verification evidence |
| 4 | Security Auditor | Independent threat review, permissions/provenance/quota/privacy findings and remediation |

Every task envelope binds wave ID, child ID, role, immutable target SHA, task scope, DoD, input allowlist, deadline, token/request budget, output byte cap, stop conditions, credential-slot reference (name only), and expected artifacts/digests.

Statuses: PLANNED, DISPATCHED, RUNNING, SUCCEEDED, PARTIAL, QUOTA_EXHAUSTED, AUTH_FAILED, TIMED_OUT, CANCELLED, FAILED, NOT RUN. Missing output is never success. Secrets, tokens, authorization headers and raw environment dumps are forbidden in prompts, artifacts and logs.

## Per-/next operation

After all qualification gates pass:
1. ChatGPT runs its primary /next pass independently.
2. The controller freezes one wave with four unique tasks on the same target SHA.
3. Four isolated child jobs run in parallel within their respective budgets.
4. Controller reconciles run IDs, job IDs, conclusions, artifact digests, quota metadata and failure reasons.
5. Child output is treated as untrusted. Validated patches go to an isolated feature branch and exact-head CI.
6. ChatGPT reviews the evidence, updates Context Window/checkpoint and selects the next step.

If quotas, credentials, workflow, security or lease gates fail, the agent wave is BLOCKED/NOT RUN and the ChatGPT pass continues. No direct SDK call outside the approved controller is allowed.

## Hours / overnight / 24-hour campaigns

Use a resumable campaign rather than an unbounded process.

Current configured planning limits:
- Initial pilot child: 15–30 minutes.
- Contract default child timeout: 30 minutes; hard child timeout in the plan contract: at most 60 minutes.
- Absolute GitHub-hosted job ceiling: 6 hours.
- Campaign TTL: at most 24 hours, only after qualification and explicit bounded authorization.
- Every child finishes, emits bounded artifacts, checkpoints state and releases its lease before the controller resumes/schedules another slice.
- The controller stops on TTL expiry, cumulative request/token budget, quota exhaustion, repeated failures, missing artifact, stale target SHA or security/governance change.
- Ambiguous workflow responses must be reconciled before retry. A duplicate child is never dispatched just because the previous response timed out.

GitHub documents a 6-hour maximum execution time for each standard GitHub-hosted job and a 35-day workflow-run ceiling. Standard GitHub-hosted runners are free/unlimited for public repositories. Therefore 24 hours is implemented as multiple durable jobs, not one 24-hour hosted job. Self-hosted runners are not used because no approved host is currently verified.

## Free-tier, quota and data policy

- Use only an owner-approved Gemini Developer API Free-tier project/model and read current active limits from AI Studio before qualification.
- Rate limits are per project, not per key. All keys in one project share quota.
- 429/RESOURCE_EXHAUSTED, 401/403, model unavailable, or spend/billing ambiguity stops the affected child. No key rotation, paid fallback, cross-account retry or automatic provider switching.
- Google's current pricing documentation says Free-tier inputs/outputs may be used to improve Google products. Therefore free-tier agents receive only public, non-sensitive, explicitly approved input; never send secrets, credentials, private data or sensitive source by default.
- No billing-enabled project, prepaid balance or paid-tier key is accepted for the free-only lane.
- Additional providers require separate provider allowlists, terms/privacy review, credential scopes, account/project identity and quota limits.

## Required gates before live dispatch

1. Approved `gemini-batch-dispatch-controller.yml` exists on trusted default branch and has a reviewed least-privilege contract.
2. Owner source-event provenance is resolved. Existing `issue_comment` trigger has a HIGH Zizmor finding; safe trigger migration requires a versioned replay-proof event design.
3. Node and Workers validators agree on envelope v2; D1 records a single-use event receipt and enforces idempotency.
4. Durable wave queue, one-time admission, leases, monotonic fencing, heartbeats, expiry, partial-dispatch reconciliation and crash recovery pass adversarial tests.
5. Four secret slots exist and have intended scopes, checked by metadata only. Account/project ownership is confirmed out-of-band. No secret values are read.
6. Free-tier eligibility, model-specific quotas, project identity, privacy/data-use terms and no-paid-fallback are verified.
7. No-secret dry-run proves four exact task envelopes and no provider request.
8. Exact-head and merge-result CI pass; strict pinned Zizmor has no unresolved HIGH; permissions/provenance are reviewed.
9. Independent security review and formal PR review complete.
10. A single low-cost four-child live qualification is separately authorized and reconciled; a repeated wave demonstrates reliability before continuous /next operation.

Until every gate passes: Gemini API calls NOT RUN; live dispatch NOT RUN; production qualification NOT VERIFIED.

## Implementation sequence

| Order | Work package | State |
|---|---|---|
| A | Four-agent owner intent and role model | DOCUMENTED |
| B | Pure four-child wave envelope / budget contract | IMPLEMENTED IN PASS 164; CI VERIFIED |
| C | Rework PR #107 client candidate (pinned SDK, timeout/output caps, cancellation) | PLANNED |
| D | Approved Gemini workflow controller | NOT FOUND / NOT IMPLEMENTED |
| E | Safe owner invocation v2, replay receipt and D1 integration | BLOCKED |
| F | Durable wave queue, leases, fencing, checkpoint/resume | NOT VERIFIED |
| G | Credential/project/quota/privacy qualification | NOT VERIFIED |
| H | Independent review and four-agent live pilot | NOT RUN |
| I | Four agents on every eligible /next | NOT RUN |
| J | Resumable overnight/24-hour campaign | PLANNED |

## Pass 164 exact merge-result CI

Code/test head: `c510a954207f52f0728a064ccf44f9e7d50f8c2c`.
GitHub Actions checked out exact synthetic PR merge result `cd5f4baf193a098628ced4792a82d115b18b8658` (base PR #188 head `78d9c64ef515e5e36520578028014414daa54fb4`).

- D1 Ledger Proof [run 46696254548](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46696254548), job `142816963494`: SUCCESS, 9/9 files and 145/145 tests; lease-fencing 25/25.
- Pool Contract Validation [run 46696254655](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46696254655), job `142816965612`: SUCCESS; four-agent wave contract 10/10, owner label resolver 9/9, controller admission 6/6, Ed25519 verifier 8/8, executor policy 10/10; workflow YAML 7/7; `POOL_CONTRACT_VALIDATION=PASS`; import graph PASS; Docker smoke PASS.
- Advisory Zizmor v1.33.1 still reports 7 findings (5 suppressed, 1 LOW, 1 HIGH `dangerous-triggers`). CI is non-blocking; HIGH remains an activation/security blocker.
- The CI above validates code/test head `c510a954207f52f0728a064ccf44f9e7d50f8c2c` via merge result `cd5f4baf193a098628ced4792a82d115b18b8658`; following docs-only commits are not included in that test result.

## Decision

The four-agent /next operating model and resumable long-campaign target are recorded. Pass 164 implements a pure fail-closed wave-planning contract only. No Gemini/provider API call or dispatch was made.

Contour A: BLOCKED / NOT QUALIFIED / NOT ACCEPTED.
Contour B: DEFERRED.

Canonical MediaHub map (separate project): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md

## Sources
- GitHub Actions limits: https://docs.github.com/en/actions/reference/limits
- GitHub Actions runner selection: https://docs.github.com/en/actions/how-tos/write-workflows/choose-where-workflows-run/choose-the-runner-for-a-job
- Gemini API rate limits: https://ai.google.dev/gemini-api/docs/rate-limits
- Gemini API pricing and Free-tier data-use note: https://ai.google.dev/gemini-api/docs/pricing
