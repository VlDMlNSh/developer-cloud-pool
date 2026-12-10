# PASS180 — owner label/timeline correlation candidate resolver

Date: 2026-12-03
Status: pure resolver + adversarial tests VERIFIED on exact PR HEAD; production ingress identity NOT VERIFIED.
Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.

## Frozen target and scope

- Canonical Cloud Pool default branch: Основной.
- Canonical HEAD: 34e8c055d20874966382a9de1b0c4ed341a667d2 (rechecked before implementation).
- Code branch: feat/pass167-owner-next-timeline-pagination-proof-2026-12-01 (PR #221), based on canonical HEAD above.
- Final implementation/test HEAD: 454d89a490f448be83f7ef5045bd9493522ff1e0.
- Documentation branch: docs/next-agent-pool-operating-model-2026-12-01 (PR #219), separate from canonical code.
- Scope: add a pure read-only resolver candidate and adversarial Node tests; run the resolver alongside the existing timeline-reader tests in Pool Contract Validation.
- Explicit exclusions: no trigger switch, D1 migration/write, controller composition, workflow dispatch, provider/model call, secret read, hosted resource, deployment, merge or production action.

## Implementation

Added:
- scripts/owner-next-label-event-resolver.mjs
- scripts/owner-next-label-event-resolver.test.mjs

Updated:
- .github/workflows/pool-contract-validation.yml to run both timeline-reader and resolver test files.

The resolver validates:
- Exact repository name/numeric ID, Issue #96 numeric/node identity, owner sender, issue-not-PR and open issue state.
- Exact owner-request label name and valid webhook label ID.
- A complete timeline snapshot scoped to the exact Issue #96 endpoint, bounded page/event counts and non-dispatching flags.
- Exactly one matching timeline labeled event by owner actor, label name, optional REST label ID (when present), and a bounded timestamp comparison.
- A bounded age/future-skew policy for the issue snapshot timestamp.
- Already-consumed event IDs supplied by a trusted primary-read adapter; duplicate delivery is stable on the same timeline event key and can be rejected by the durable receipt state.

The result is explicitly named CORRELATED_CANDIDATE. It always has dispatch:false and executionAuthorized:false, and states requiresDurableUniqueReceipt:true and requiresIndependentTimestampQualification:true. It is not an admission decision and does not authorize a workflow.

## Critical trust limitations

1. The resolver uses webhook issue.updated_at only as a correlation hint. The GitHub documentation does not define that issue snapshot field as a unique event timestamp or guarantee it exactly equals the timeline event created_at. The 5-second match window is a conservative test parameter, not a platform guarantee.
2. The documented REST timeline labeled event properties include unique id/node_id, actor, created_at and label[name]/color. They do not guarantee label numeric ID in the timeline response. The resolver compares a timeline label ID if present; if absent, it can only bind by label name plus actor/time window.
3. GitHub documents X-GitHub-Delivery as a GUID header on HTTP webhook POST deliveries. This is not a property of the JSON webhook payload used by the current Actions workflow. No direct receiver or trusted delivery-header path is implemented here.
4. The consumedEventIds argument is trusted only if populated from a primary read of a durable receipt store. No such v2 receipt adapter or migration is connected by this pass.
5. The public Issue #96 API snapshot at audit time reported labels: [] and 34 timeline entries; none was a labeled event. Therefore live webhook-to-timeline correlation could not be exercised against a real label event. All positive/negative resolver behavior is fixture-based.
6. No independent security review was performed. No trigger change is authorized by this result. The Zizmor HIGH issue_comment trigger finding remains open.

## Exact-head CI

- Pool Contract Validation run 46981809531: SUCCESS on exact PR #221 head 454d89a490f448be83f7ef5045bd9493522ff1e0.
- Job 143824667387: SUCCESS.
- Resolver tests: 15/15 passed.
- Existing timeline-reader tests: 16/16 passed.
- Combined Node test output: 31 passed, 0 failed.
- POOL_CONTRACT_VALIDATION=PASS; YAML/security contract step PASS; dispatch gate was disabled or unset.
- Local test invocation was not run in this environment because the local clone attempt could not resolve github.com. GitHub Actions exact-head CI is the executed test evidence.

## Reuse First

- Reused PR #221's fixed-scope paginated timeline reader and its Node built-in node:test style.
- No new runtime or development dependencies.
- BUILD only one pure candidate resolver; no D1/controller/network/dispatch layer added.

## Governance and metrics

- PR #221 remains OPEN / DRAFT / UNMERGED, base Основной at 34e8c055d20874966382a9de1b0c4ed341a667d2.
- Formal reviews: 0.
- Ruleset #26550182 remains active, but configured approval count is 0; independent review is still absent.
- Canonical default SHA unchanged.
- Dispatch and execution authorization remain false in the resolver. No provider/agent calls, secrets read, hosted D1 writes, deployment, merge or production mutation.
- Qualified executors added: 0. Successful live tasks evidenced: 0. Throughput, queue latency, cost and engineering time: NOT MEASURED.

## Decision and next step

The candidate matching algorithm and fixture tests are VERIFIED. A production-safe identity/replay contract is NOT VERIFIED because webhook timestamp semantics, durable delivery identity, authoritative consumed-event read and the current label's live event shape remain unproven.

Next bounded pass:
1. Establish whether an authenticated webhook receiver can preserve and verify X-GitHub-Delivery plus signature and capture an ingress timestamp; do not infer those headers from GitHub Actions payload context.
2. Verify empirically whether issue.updated_at and timeline labeled.created_at are sufficiently bound across multiple controlled test events; otherwise require an explicit event identity from the trusted receiver.
3. Define a versioned D1 receipt uniqueness key on the timeline event ID only after event identity is independently qualified.
4. Keep issue_comment workflow disabled/inactive and do not switch to issues.labeled until all above gates and Zizmor remediation are independently reviewed.

## Evidence

- [PR #221](https://github.com/VlDMlNSh/developer-cloud-pool/pull/221)
- [Exact-head Pool Contract run 46981809531](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46981809531)
- [Issue #96](https://github.com/VlDMlNSh/developer-cloud-pool/issues/96)
- [Issue #140](https://github.com/VlDMlNSh/developer-cloud-pool/issues/140)
- [GitHub REST issue event types — labeled](https://docs.github.com/en/rest/using-the-rest-api/issue-event-types)
- [GitHub webhook payloads and delivery headers](https://docs.github.com/en/webhooks/webhook-events-and-payloads)
- [Canonical MediaHub OS map](https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md)
