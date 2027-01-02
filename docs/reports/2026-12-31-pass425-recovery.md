# PASS425 Recovery — 2026-12-31

## Status

**SUCCEEDED** for the PASS425 expected-context integration at exact PR head 045441260a52e35ce86a985f33f98496e0cebc97.
**NOT VERIFIED** for the historical root cause of the earlier failure: GitHub job logs for run 53035261644 were not retrievable through the available GitHub connector, so no exact exception/message is asserted.

## Scope and target

- Repository: https://github.com/VlDMlNSh/developer-cloud-pool
- Branch: `security/pass425-authenticated-expected-context-2026-12-31`
- PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/305
- Verified PR head: `045441260a52e35ce86a985f33f98496e0cebc97`
- PASS425 scope only; no PASS426, no signing, no dispatch, no execution authority.

## Recovery evidence

The earlier run 53035261644 (head `acb36618b0907273ba525804be60abdc1141cc58`) showed failure at “Derive attestation context from authenticated GitHub run metadata”; job 164221227223. The job-level logs endpoint was unavailable from the connected GitHub read interface, so the precise exception remains unknown.

Subsequent runs on the current PR head:
- Run [53035274765](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53035274765), pull_request, exact head `045441260a52e35ce86a985f33f98496e0cebc97`: **SUCCESS**.
- Validation job [164221290674](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53035274765/job/164221290674): **SUCCESS**.
- Trusted runner proof job [164221291327](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53035274765/job/164221291327): **SUCCESS**.
- Expected-context derivation, immutable object acquisition, adversarial tests, bounded Git object graph and evidence artifact steps all report **SUCCESS**.
- Run [53035271509](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53035271509), push, same exact head: Pool Contract Validation **SUCCESS**; trusted proof and browser smoke skipped by event conditions.

## Implementation observed at verified head

- Fixed-origin GitHub Actions Runs API endpoint, bearer token, redirect rejection, no-store, strict status/schema handling and generic fail-closed errors.
- Binds run ID/attempt, event, repository identity, workflow path, run status, immutable `head_sha` / `head_branch`, PR number and immutable called-workflow identity.
- Does not compare mutable PR head/base pointers in the Runs API snapshot; the authenticated event payload supplies candidate/base identity.
- Writes expected context under RUNNER_TEMP with exclusive creation and mode 0600.
- Workflow permissions remain actions:read and contents:read; no OIDC/signing permissions.
- Expected context remains non-authoritative; no cryptographic attestation verification or task execution is claimed.

## Governance and remaining limits

- PR #305 remains OPEN, DRAFT, UNMERGED; formal reviews: 0.
- Ruleset #26550182 is ACTIVE, but required approving reviews = 0 and no required status checks are configured in the returned rules.
- No merge performed.
- Historical failure root cause: NOT VERIFIED.
- Exact-head CI for the latest PR head: VERIFIED.
- Independent review and governance qualification: NOT VERIFIED.
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.

## Metrics

- Actual engineering time: NOT RECORDED.
- Estimated remaining time: NOT RECORDED.
- Latest exact-head CI: 1 PR run SUCCESS; 1 push run SUCCESS.
- Defects confirmed in current exact-head CI: 0.
- Critical path: independent security review and governance hardening; later cryptographic attestation verification, replay ledger and real executor authorization remain separate blocked work.

## Next step

Perform a focused PASS425 independent security review of the trusted expected-context adapter and its workflow integration. Do not start PASS426 until this review and the historical failure diagnosis limitation are explicitly dispositioned.
