# Pass 164 — four-agent wave contract and resumable Cloud Pool plan

Date: 2026-12-01
Repository: https://github.com/VlDMlNSh/developer-cloud-pool

## Target / bounded scope
- Target branch: `integration/pass155-161-verifier-controller-2026-12-01`
- Immutable code parent: `c510a954207f52f0728a064ccf44f9e7d50f8c2c`
- PR #218 remains OPEN / DRAFT, stacked on PR #188 at `78d9c64ef515e5e36520578028014414daa54fb4`.
- One bounded code pass: add a pure four-child wave-plan contract and adversarial tests; wire tests into Pool Contract Validation. No workflow activation or provider execution.

## Owner direction
The latest request sets a desired operating mode in which each eligible ChatGPT `/next` is supplemented by four independent Gemini roles, while overnight/24-hour work is delivered as bounded resumable campaigns. Later providers may be added through separate adapters. This supersedes the earlier November 17 preference that Gemini was optional, without relaxing any safety, privacy, quota or governance gate.

## Reconciled current state
- PR #107 is only an isolated four-agent candidate with fake-client tests; it is OPEN/DRAFT/UNMERGED and mergeable=true at Pass 164 recheck. It is not approved to merge. No Gemini API request or four-account qualification occurred.
- Approved `.github/workflows/gemini-batch-dispatch-controller.yml` is NOT FOUND on default or current integration branch.
- Secret presence/scope and four Google project/account identities: NOT VERIFIED; no values read.
- Current Issue #94/#96 dispatch gates remain outstanding. Zizmor HIGH `dangerous-triggers` remains on the existing `issue_comment` workflow.
- Therefore Gemini calls and live dispatch remain NOT RUN.

## Reuse First
Used the role/slot design from PR #107 as a reference, but kept this pass provider-independent: no Google SDK, no external dependency and no API call. Reuses existing GitHub Actions contract workflow and the current PR branch. Future SDK version, provider route, live model and account/project quotas must be revalidated before qualification.

## Implementation
Added:
- `scripts/four-agent-wave-contract.mjs`
- `scripts/four-agent-wave-contract.test.mjs`
- Pool Contract Validation invocation for the new test file.

The pure contract:
- requires exactly four distinct non-empty task payloads;
- binds one immutable SHA and one wave ID;
- assigns fixed roles and credential-slot *names* (never values);
- creates distinct child IDs and SHA-256 task digests;
- enforces child timeouts from 60 seconds to 3600 seconds, output budgets, and campaign TTL up to 24 hours;
- rejects credential-shaped task material;
- freezes the resulting plan;
- hard-codes GitHub read/write, secret read, workflow dispatch, shell execution, production mutation, merge, deploy and provider fallback to false;
- returns PLANNED only; it has no network or dispatch function.

## CI / validation
- Local tests: NOT RUN separately; GitHub-hosted CI executed the suites.
- D1 Ledger Proof [run 46696254548](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46696254548), job `142816963494`: SUCCESS; 9/9 files, 145/145 tests; lease-fencing 25/25.
- Pool Contract Validation [run 46696254655](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46696254655), job `142816965612`: SUCCESS; new wave contract 10/10; owner label resolver 9/9; controller admission 6/6; Ed25519 verifier 8/8; executor policy 10/10; YAML 7/7; pool validator/import graph/Docker smoke PASS.
- Both jobs checked out synthetic merge result `cd5f4baf193a098628ced4792a82d115b18b8658`, combining code/test head `c510a954207f52f0728a064ccf44f9e7d50f8c2c` with base `78d9c64...`. This is merge-result evidence, not a standalone head-only checkout.
- Zizmor v1.33.1 still reports 7 findings: 5 suppressed, 1 LOW and 1 HIGH `dangerous-triggers` in the active `issue_comment` workflow. The audit remains advisory/non-blocking; the HIGH finding is unresolved.
- Previous Pass 163 merge-result CI on parent code head: D1 145/145 and Pool Contract resolver 9/9; not reused as evidence for this new contract.

## Long-duration feasibility and controls
- GitHub docs currently cap each standard GitHub-hosted job at 6 hours; public-repository standard GitHub-hosted runners are free/unlimited. A 24-hour campaign must be split into bounded jobs with persisted state, leases, expiry and reconciliation.
- Initial pilot target: 15–30 minutes per child. A campaign may have up to 24 hours TTL after qualification, but does not keep a runner/job open for 24 hours.
- Gemini quotas are per project, not per API key. Four keys within one project share quota.
- Gemini Free-tier requests may be used to improve Google products; until privacy review, free-tier inputs must be public and non-sensitive.
- No automatic fallback, quota bypass, project/key rotation or paid requests.

## Owner scope record
- Issue #94 was updated on 2026-12-01 at 16:56:37Z with the new four-agent per-/next and 24-hour resumable-campaign direction. The 2026-11-17 optional-Gemini note is superseded; all security, privacy, quota, no-secret, no-paid-fallback and independent-review gates remain mandatory.

## Safety / governance
- Provider calls: 0; live dispatch: 0.
- Secret values read: 0; keys provisioned: 0.
- Executor launches, hosted D1 writes, deployment, merge and production mutation: 0.
- Paid resources: 0; new dependencies: 0.
- Independent security review: NOT RUN; formal PR reviews: 0.
- Actual engineering time: NOT MEASURED.

## Status / next
- Four-agent wave-plan contract: IMPLEMENTED; merge-result CI VERIFIED.
- Approved Gemini workflow: NOT FOUND / NOT IMPLEMENTED.
- Four API credentials/account/project quotas: NOT VERIFIED.
- Live four-agent qualification: NOT RUN.
- Resumable long-campaign scheduler: PLANNED / NOT IMPLEMENTED.
- Contour A: BLOCKED / NOT QUALIFIED / NOT ACCEPTED; Contour B: DEFERRED.

Next: rework the PR #107 candidate with pinned SDK, per-child timeout/output caps and cancellation, while keeping provider calls disabled. Continue durable queue/lease/replay work and resolve the Zizmor HIGH before designing activation.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
