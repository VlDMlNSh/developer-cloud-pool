# Pass 157 — owner-label migration compatibility and replay-identity design (2026-11-30)

## Target and scope
- PR #188 head: `873d41c4fc98576cc4bbd3ac4e5cc03d606dae3f`.
- PR base metadata: `565404f84b6b86afb4dc2d8fa939341f42df6eca`; observed default HEAD from exact merge-result CI: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Exact merge-result checked by current PR CI: `03aaddf...` (log confirms merge of PR head into default).
- Bounded scope: assess whether the proposed `issues.labeled` replacement can be safely implemented without breaking the existing API-attested envelope, Workers verifier, D1 ledger and idempotency semantics. Read-only code/CI/docs analysis. No source behavior changed.

## Current exact-head evidence
- Pool Contract run [46502396651](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46502396651), job `142143610102`: SUCCESS on merge-result `03aaddf...`. Contract tests 42/42; Zizmor 1.33.1 audit still reports High `dangerous-triggers` on `issue_comment` and Low `adhoc-packages`. Workflow uses `--no-exit-codes`, so green status is not clean audit.
- D1 run [46502396640](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46502396640), job `142143582847`: SUCCESS on the same merge-result; 9 files / 140 tests passed.
- Combined status contexts endpoint returns empty array; do not treat empty contexts as pass.
- PR #188 remains OPEN / DRAFT / UNMERGED; mergeable currently true; formal reviews 0; inline review threads 0.
- Default-branch Contents read for `.github/workflows/next-event-controller.yml` remains NOT_FOUND. Live controller NOT RUN.

## Reuse First / compatibility findings
Existing code is not a trigger-agnostic collector:
1. `.github/workflows/next-event-controller.yml` subscribes to `issue_comment.created`, gates exact `/next` comment, owner numeric ID, Issue #96 and OWNER association.
2. `scripts/owner-next-api-envelope.mjs` requires `GITHUB_EVENT_NAME=issue_comment`, `action=created`, comment body/node ID, comment user and sender; it API-reads issue, comment, workflow run, workflow metadata, default ref and workflow blob.
3. Node API attestation implementation `scripts/owner-next-api-attestation-envelope.mjs` and Workers verifier `proofs/d1-ledger/src/owner-next-envelope.mjs` freeze schema/version 1 with event name `issue_comment`, action `created`, comment ID/node ID, comment body hash and author association.
4. `scripts/owner-next-controller.test.mjs`, `scripts/owner-next-api-envelope.test.mjs`, D1 test `proofs/d1-ledger/test/owner-next-envelope.test.ts`, `scripts/validate-pool-contract.mjs`, and activation contract all assert the old event shape.
5. D1 integration test currently verifies the v1 issue-comment envelope. Merely changing YAML trigger to `issues.labeled` would fail collector and D1 cross-checks; bypassing or omitting them would break the trust boundary.

## Critical replay/idempotency gap in the label proposal
- GitHub Actions `github.event` is the webhook payload object; documented contexts expose `github.event_path`, event name and payload, not HTTP delivery headers. GitHub's `X-GitHub-Delivery` GUID is documented as a delivery header for direct webhook HTTP POSTs, not as a field in the JSON payload. Therefore do not assume the Actions workflow can bind that delivery GUID.
- The `issues.labeled` payload gives the issue, label and sender (to be validated against exact schema), but the current design report has not established a stable unique label-operation event ID available to the workflow.
- `GITHUB_RUN_ID` is a workflow execution identity, not proof that two runs correspond to different original webhook deliveries. A replay/duplicate may launch a distinct run ID; uniqueness of run ID alone is not exactly-once event identity.
- A static idempotency key such as issue number + label ID + sender would prevent a legitimate later request unless there is a separately defined owner-controlled request generation. A label removal/re-add alone must not be assumed to provide a trustworthy monotonic generation token.
- Thus an immediate trigger swap is not safe to implement yet. First prove an authoritative, unique, replay-detectable event identity or choose an interaction with an explicit owner-supplied unique request nonce that is itself bound to a trusted GitHub event.

## Decision
- **Do not implement a partial `issues.labeled` migration in this pass.** Keep the currently read-only/non-dispatching workflow source unchanged on the PR branch.
- Keep Zizmor High OPEN/BLOCKED; do not suppress it or relax audit behavior.
- Next design gate: test whether the GitHub Issues Events REST/GraphQL timeline exposes a unique label-added event identity that can be correlated unambiguously with the workflow payload using immutable issue ID, label ID, actor ID and timestamp; reject zero or multiple matches. Validate API permissions/rate limits and stale/replay behavior with fixtures. If no authoritative identity can be established, use explicit manual `workflow_dispatch` as an owner-operated request mechanism (read-only, fixed inputs, no task-provided ref, no secrets), or retain NOT RUN until a suitable secure request channel exists.
- Any eventual event migration requires a versioned attestation schema (v2), Node + Workers canonical digest parity, trusted Actions context mapping, D1 receipt/idempotency migration, adversarial replay tests, operator documentation and strict Zizmor run. No v1 field repurposing.

## Safety and governance
- No secrets, key material, provider/model calls, dispatch, executor launch, hosted D1 writes, deployment, merge, production mutation or paid resources.
- No test suite run locally in this pass; evidence is from existing exact merge-result GitHub CI only.
- Actual engineering time NOT MEASURED. Independent security review NOT RUN. Effective governance/ruleset gates NOT VERIFIED.
- Contour A BLOCKED / NOT ACCEPTED; Contour B DEFERRED.

## Next bounded pass
Inspect the supported GitHub Issues Events REST/GraphQL schema and repository API permission scope; design a deterministic correlation test for label-added event IDs. No event migration until the event identity and replay proof are demonstrated.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
