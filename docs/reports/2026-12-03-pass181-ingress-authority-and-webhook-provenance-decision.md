# PASS181 — ingress authority and webhook provenance decision

Date: 2026-12-03
Status: read-only architecture audit VERIFIED; production ingress identity NOT VERIFIED.
Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.

## Frozen target and scope

- Canonical Cloud Pool default branch: `Основной`.
- Canonical HEAD re-read: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Documentation branch: `docs/next-agent-pool-operating-model-2026-12-01`, PR #219; this report is documentation-only and is not canonical default-branch state.
- Current-base event/timeline candidate: PR #221, head `454d89a490f448be83f7ef5045bd9493522ff1e`, based directly on canonical HEAD.
- Legacy owner-controller candidate: PR #188, head `78d9c64ef515e5e36520578028014414daa54fb4`, based on stale SHA `565404f84b6b86afb4dc2d8fa939341f42df6eca`; OPEN/DRAFT/UNMERGED. Its workflow is not present on the canonical default branch.
- Governing owner contract: Issue #96. Integration/reconciliation boundary: Issue #140.
- Scope: compare permitted event semantics, verify current candidate implementation and determine what source provenance is available to GitHub Actions versus a direct HTTP webhook receiver.
- Explicit exclusions: no workflow trigger change, no receiver deployment, no D1 migration/write, no secrets or variables access, no App token, no dispatch, no provider call, no merge, no governance mutation or production action.

## Primary findings

### 1. Keep the owner command on issue_comment

Issue #96 requires a newly created top-level comment whose complete body is exactly `/next`, checks owner identity and owner association, and defines the source comment ID as the durable idempotency key. It explicitly rejects `workflow_dispatch`, `workflow_run`, schedule and issue edits as dispatch authority.

Therefore:
- `workflow_dispatch` is not a valid replacement for the source command, even though GitHub supports manually selecting a ref for a workflow dispatch.
- `issues.labeled` plus timeline correlation is not a valid replacement; it is not the owner-approved command predicate.
- Keep the authoritative source event as `issue_comment.created` on Issue #96 unless the owner contract is formally amended.

GitHub's Actions event reference states that `issue_comment` runs against the last commit on the default branch and only triggers when the workflow file exists on the default branch. The current candidate workflow exists only on PR #188; the canonical default-branch Contents API returns NOT_FOUND. It is not live or activated.

### 2. Existing PR #188 code proves payload/API correlation, not raw webhook HMAC

Read-only inspection of PR #188 found:
- `.github/workflows/next-event-controller.yml` subscribes only to `issue_comment: created`, applies an exact repository/Issue #96/body/owner gate, has read-only `contents`, `issues`, and `actions` permissions, and checks out the pinned workflow SHA with persisted credentials disabled.
- `scripts/owner-next-api-envelope.mjs` validates the Actions event payload and independently reads the repository, Issue #96, source comment by numeric comment ID, workflow run, workflow metadata, default-branch ref and workflow file blob through bounded GitHub REST GET calls.
- The API binder requires first-attempt execution and exact agreement between source comment/run/repository/owner/issue/workflow identities. It separates `GITHUB_SHA` from `GITHUB_WORKFLOW_SHA` and keeps `dispatch=false` and `executionAuthorized=false`.
- `scripts/owner-next-controller.mjs` emits a digest-protected read-only evidence envelope.

This is a meaningful payload-to-API attestation candidate. It does not expose or validate the original HTTP request headers. Neither `X-GitHub-Delivery` nor `X-Hub-Signature-256` is present in the Actions JSON event contract used by this code. No direct webhook receiver, raw-body signature verifier or durable D1 receipt is connected.

### 3. Delivery ID is a transport replay key; comment ID remains the command idempotency key

GitHub documents:
- `X-Hub-Signature-256` as an HMAC-SHA256 signature over the webhook request body when a webhook secret is configured.
- `X-GitHub-Delivery` as a GUID identifying the HTTP webhook delivery.
- A redelivery keeps the original delivery GUID.

Those headers are available to a receiver handling the HTTP POST; they cannot be inferred from the Actions event JSON. If the owner contract's HMAC-mismatch requirement is to be demonstrated, an authenticated raw-webhook receiver or an equivalent independently verified ingress boundary is required.

The durable owner-command idempotency key must nevertheless remain the source `comment.id` required by Issue #96. A raw receiver should additionally record the delivery GUID for transport-level duplicate/redelivery evidence. These identifiers serve different scopes and must not be substituted for one another.

No receiver design was implemented in this pass. Before implementation, its trusted receipt must be bound to the exact repository/issue/comment/owner tuple, and the Actions/worker relay must consume that receipt fail-closed. A `repository_dispatch` or other relay must be transport only, never a new authority source; the owner contract must explicitly define the relay before it is introduced.

### 4. Zizmor HIGH cannot be declared resolved by the current owner gate

The current Zizmor release notes state that the `dangerous-triggers` audit treats `issue_comment` as fundamentally dangerous. The owner condition and least-privilege job permissions are useful mitigations, but they do not make the static HIGH finding disappear. This pass did not suppress, ignore or waive it.

The safe decision is to keep the finding open and dispatch disabled until an independent security review establishes a contract-preserving design or the owner explicitly approves a revised ingress contract. Do not silently replace the event with `workflow_dispatch`, `issues.labeled` or another weaker command surface.

## Reuse First

- REUSE the existing PR #188 bounded GitHub REST API reader, event-to-API binder, source-comment identity and Node built-in WebCrypto/Node test patterns as candidate material only.
- REUSE the current PR #221 timeline reader only for read-only inspection; do not make its timestamp heuristic an authority predicate.
- BUILD no new runtime component in this pass.
- No new third-party dependencies or OSS components introduced.

## Verification and governance

- Canonical branch API read-back: `Основной @ 34e8c055d20874966382a9de1b0c4ed341a667d2`.
- PR #188 remains OPEN/DRAFT/UNMERGED on an obsolete base; its issue_comment workflow is absent from canonical default.
- PR #221 remains OPEN/DRAFT/UNMERGED on the current canonical base. Exact-head Pool Contract Validation run `46981809531` completed SUCCESS on `454d89a490f448be83f7ef5045bd9493522ff1e0`; 31/31 combined resolver/timeline tests passed. This run validates the pure candidate code, not the ingress architecture in this report.
- PR #219 documentation branch remains OPEN/DRAFT/UNMERGED. No formal independent reviews were present on PR #219 or #221 at inspection.
- Ruleset #26550182 is active, but requires 0 approvals and has no explicit required status contexts. This is not sufficient independent review governance.
- Issue #96 remains OPEN; Issue #140 remains OPEN.
- No default-branch mutation or workflow activation occurred.

## Metrics and execution boundaries

| Metric | Pass181 result |
|---|---:|
| Runtime/code files changed | 0 |
| New dependencies | 0 |
| New tests executed in this pass | 0 |
| Exact-head CI for the pre-existing PR #221 candidate | 46981809531 — SUCCESS |
| Secret or variable values read | 0 |
| Provider calls / agent dispatches | 0 |
| Hosted D1 writes / deployments / merges | 0 |
| Newly qualified executors | 0 |
| Live tasks evidenced | 0 |
| Engineering time / cost / throughput | NOT MEASURED |

No local test run was needed for this documentation-only audit. No secrets, tokens, private keys or account values were read.

## Decision and next step

Decision:
1. Preserve `issue_comment.created` and Issue #96's exact owner-comment semantics as the only source-command contract.
2. Do not use `workflow_dispatch` or the PR #221 label/timeline resolver as admission authority.
3. Treat the PR #188 payload/API binder as a useful candidate but not complete ingress qualification.
4. Design one minimal authenticated receiver/receipt/relay boundary that can verify raw-body HMAC and delivery GUID, while preserving `comment.id` as the durable command idempotency key. Define exactly how the trusted receipt is consumed by the controller before adding code or credentials.
5. Keep Zizmor HIGH open. Require independent security/governance review and exact-current-base integration before activation.

Required future evidence: raw signature positive/negative tests, duplicate delivery and duplicate comment behavior, receipt primary-read verification, relay authenticity, current-base exact-head CI, and an independent disposition of `dangerous-triggers`. No live dispatch or hosted D1 is authorized by this report.

## Sources

- Owner contract: https://github.com/VlDMlNSh/developer-cloud-pool/issues/96
- Current-base integration requirement: https://github.com/VlDMlNSh/developer-cloud-pool/issues/140
- PR #188 candidate: https://github.com/VlDMlNSh/developer-cloud-pool/pull/188
- PR #221 read-only resolver: https://github.com/VlDMlNSh/developer-cloud-pool/pull/221
- GitHub Actions events: https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows
- GitHub webhook payloads/headers: https://docs.github.com/en/webhooks/webhook-events-and-payloads
- GitHub webhook signature validation: https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries
- GitHub webhook best practices and redelivery: https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks
- Zizmor release notes: https://docs.zizmor.sh/release-notes/
- Canonical MediaHub OS map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
