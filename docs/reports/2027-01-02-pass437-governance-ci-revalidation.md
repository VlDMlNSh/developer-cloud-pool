# PASS437 — Exact-head CI and governance revalidation

Date: 2027-01-02
Status: CI VERIFIED; GOVERNANCE BLOCKED; F-02 NOT STARTED.

## Frozen target and scope
- PR #305 head: `5c5dbfe3d228144899f7126202cdbc2f34fab355`.
- Canonical base `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Scope: re-read PR #305, exact-head Actions run 53295177415 and jobs, active ruleset #26550182, formal reviews and review threads. No source/runtime, ruleset, permission, secret, dispatch, merge or production mutation.

## Reuse First
Use native GitHub Actions run metadata, PR reviews and repository rulesets. No third-party dependency is needed or added. The existing PASS422 contract remains the normative design for attestation verification and replay prevention.

## Verified evidence

### Pull request
- PR #305: OPEN, non-draft, mergeable=true, UNMERGED.
- Head branch: `security/pass425-authenticated-expected-context-2026-12-31`.
- Head SHA: `5c5dbfe3d228144899f7126202cdbc2f34fab355`.
- Base SHA: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Formal review submissions: 0.
- Requested reviewers: 0.
- Review threads: 0.

### Exact-head CI
Run: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53295177415
- Run head SHA matches PR head; event: pull_request; conclusion: SUCCESS.
- Chrome lifecycle job 165048331062: SUCCESS.
- Workflow syntax/security invariants job 165048331354: SUCCESS.
- Trusted runner proof job 165048331379: SUCCESS.
- Total: 3/3 jobs SUCCESS, 0 failures, 0 skipped.
- Browser result remains an ephemeral GitHub-hosted runner compatibility proof. It does not establish a persistent SentinelX executor or deployed remote UI.

### Ruleset and review governance
Fresh read of ruleset #26550182:
- Name: `Основной — verified`; enforcement: active.
- Target: `refs/heads/Основной`.
- Pull request required.
- `required_approving_review_count=0`.
- `required_reviewers=[]`.
- `require_code_owner_review=false`.
- `required_review_thread_resolution=true`.
- No bypass actors reported.

Owner authorization to require at least one approval exists in prior project conversation. The connected GitHub integration currently exposes read access but no GitHub ruleset mutation action. No unsupported mutation route was attempted. The previously supplied `[GITHUB_LOGIN]` is a placeholder, not a valid reviewer identity. Reviewer request was therefore not attempted.

## F-02 and qualification boundary
PASS426 F-02 remains HIGH / NOT VERIFIED: the trusted workflow derives expected context, but no demonstrated end-to-end cryptographic consumer verifies the exact context together with artifact subject bytes, signer certificate/SAN, source/run identity and predicate policy, followed by durable atomic replay consumption. PASS422 remains the normative contract; no bespoke crypto implementation is introduced.

F-02 implementation remains BLOCKED until the governance prerequisite and independent review are evidenced. No OIDC/signing permission, attestation production, replay ledger, task dispatch, execution authority, merge or deployment was added.

## Metrics
- Source/runtime changes: 0.
- New dependencies: 0.
- Exact-head CI: 3/3 SUCCESS.
- Formal reviews: 0.
- Required approvals configured: 0.
- Ruleset changes: 0.
- Dispatches / merges / deployments / production mutations: 0.
- Actual engineering time: NOT RECORDED.
- Estimated remaining time: NOT ESTIMATED.
- New code defects: 0 confirmed in this read-only revalidation.
- Critical path: enforce one approval -> identify/request independent reviewer -> formal review of exact SHA -> gated F-02 implementation and qualification -> real executor/UI/state/quota qualification.

## Decision
PR #305 is not ready to merge. Governance remains BLOCKED. F-02 remains NOT STARTED. Contour A NOT ACCEPTED; Contour B BLOCKED.

## Next bounded step
After the ruleset approval count is read back as 1 and a real independent reviewer login is available, request the reviewer and obtain a formal review of the exact PR head. Only then reassess F-02 implementation authorization.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
