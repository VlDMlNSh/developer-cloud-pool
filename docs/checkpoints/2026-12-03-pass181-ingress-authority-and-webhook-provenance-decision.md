# PASS181 checkpoint — ingress authority and webhook provenance decision

Date: 2026-12-03
Status: read-only architecture audit VERIFIED; trusted ingress NOT VERIFIED.
Canonical target: `Основной @ 34e8c055d20874966382a9de1b0c4ed341a667d2`
Docs branch: PR #219, `docs/next-agent-pool-operating-model-2026-12-01`
Candidate controller: PR #188 @ `78d9c64ef515e5e36520578028014414daa54fb4` (stale base, unmerged)
Current-base resolver: PR #221 @ `454d89a490f448be83f7ef5045bd9493522ff1e0`

## Findings
- Issue #96 requires a new exact `/next` top-level comment on Issue #96; source `comment.id` is the durable command idempotency key.
- Issue #96 rejects `workflow_dispatch` as command authority. The PR #221 `issues.labeled` timeline correlation candidate is also not the approved command predicate.
- PR #188 has a read-only `issue_comment.created` workflow candidate. It verifies event payload against GitHub REST repository/issue/comment/run/default-ref/workflow metadata and keeps dispatch/execution false.
- The candidate workflow is absent from default branch `Основной`; it cannot receive live issue_comment events until approved integration.
- The Actions event JSON/API binder does not receive raw webhook HTTP headers. It cannot itself verify `X-Hub-Signature-256` or inspect `X-GitHub-Delivery`.
- For HMAC proof, a trusted raw webhook receiver or equivalent boundary is needed. It should record delivery GUID for transport redelivery evidence while keeping source `comment.id` as the command idempotency key. Any relay is transport only, not a new authority source.
- Zizmor `dangerous-triggers` treats `issue_comment` as fundamentally dangerous. HIGH remains unresolved; no suppression/waiver applied.

## Evidence and governance
- PR #221 exact-head Pool Contract run `46981809531`: SUCCESS; 31/31 combined timeline/resolver tests.
- PR #219 and #221: 0 formal reviews at inspection.
- Ruleset #26550182 active, but required approval count 0 and no explicit required status contexts.
- Issue #96 and #140 remain OPEN.
- No code/runtime changes, workflow activation, HMAC receiver, D1 migration/write, secret access, provider calls, dispatch, deployment, merge or production mutation.
- New dependencies 0; local tests NOT RUN (documentation-only pass); time/cost NOT MEASURED.

## Decision
Keep `issue_comment.created` and exact Issue #96 semantics. Do not replace it with `workflow_dispatch` or `issues.labeled`. Design a minimal HMAC-verifying receiver and fail-closed receipt relay before implementing or provisioning credentials. Resolve the Zizmor HIGH finding through independent review, not suppression.

Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.

Report: ../reports/2026-12-03-pass181-ingress-authority-and-webhook-provenance-decision.md
Context Window: ../context/GITHUB-CONTEXT-WINDOW.md
Canonical MediaHub OS map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
