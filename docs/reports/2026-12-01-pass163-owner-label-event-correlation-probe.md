# Pass 163 — owner label event identity and replay-correlation proof

Date: 2026-12-01

## Target and scope
- Target base: PR #188 feature SHA 78d9c64ef515e5e36520578028014414daa54fb4.
- Branch: integration/pass155-161-verifier-controller-2026-12-01; code/test head: 6fff81cf33dddb0d235aca9f7a47f45cee907dee.
- PR #218 remains OPEN / DRAFT; no merge or activation.
- Scope: inspect authoritative GitHub Issues timeline event identity and implement a pure fail-closed correlation helper. Active workflow and existing v1 attestation chain remain unchanged.

## Evidence
The advisory Zizmor 1.33.1 scan continues to report HIGH dangerous-triggers at .github/workflows/next-event-controller.yml:4:3 because the active controller trigger is issue_comment. The workflow retains exact repository/Issue #96/non-PR/command/owner predicates, read-only permissions, immutable workflow-SHA checkout, and non-dispatch outputs. Zizmor flags the trigger class independently of these predicate checks. Audit uses --no-exit-codes, so a green job is not a clean security audit.

GitHub REST timeline evidence:
- Issue #96: ID 6408791433, node ID I_kwDOVirI-s8AAAABff5liQ; 30 timeline records were returned and none was a labeled event. It currently has no labels.
- Issue #172 timeline returned actual unrelated labeled events with REST IDs 37163931658 and 37163931270, node IDs, created timestamps, actor ID 157891068, label names architecture/security, and issue identity. These records establish the REST response shape only, not a live Issue #96 request.
- REST event ID can serve as stable future idempotency key once a webhook payload is uniquely correlated to its authoritative timeline event. The webhook payload does not itself contain that REST event ID.

## Reuse First
Reused GitHub Issues REST timeline event representation, existing Actions/API provenance patterns and the repository's Node test workflow. No external package or cryptographic dependency added.

## Implementation
Added scripts/owner-next-label-event-resolver.mjs and scripts/owner-next-label-event-resolver.test.mjs.

The pure resolver requires exact repository, owner, Issue #96 number/ID/node ID, non-PR issue, labeled action, fixed owner-next-requested label, and owner sender. It checks workflow event, path/default branch, actor/repository/run identity, first attempt and SHA shape. It requires caller-confirmed complete REST timeline coverage, matches timeline rows on issue/actor/label, and accepts exactly one event in a bounded five-minute event-to-run window. Missing, stale, future, incomplete, conflicting or ambiguous inputs fail closed. Duplicate copies of the same event ID resolve to the same proposed idempotency key. Output is frozen and fixes dispatch=false and executionAuthorized=false.

Nine adversarial tests cover unique resolution, duplicate replay identity, incomplete history, multiple distinct matches, stale/future/missing events, wrong actor/issue/label/PR, invalid workflow provenance, conflicting duplicate IDs and a real unrelated Issue #172 event. The five-minute bound is an initial conservative design parameter, not yet validated against live Issue #96 operations.

## Exact merge-result CI
Code/test head: 6fff81cf33dddb0d235aca9f7a47f45cee907dee.
Both PR workflows checked out synthetic merge result 0bce4cc56d29e627eb03ff66359c2c7806607b0a, merging this head with PR #188 base 78d9c64ef515e5e36520578028014414daa54fb4.

- D1 Ledger Proof run 46694400110, job 142810265893: SUCCESS; 9/9 files, 145/145 tests.
- Pool Contract Validation run 46694400155, job 142810267255: SUCCESS; resolver adversarial suite 9/9, workflow YAML 7/7, security contract validator PASS, import graph PASS, Docker sandbox smoke PASS.
- Zizmor 1.33.1 still reports 7 findings (5 suppressed, 1 LOW, 1 HIGH dangerous-triggers) because the active issue_comment trigger was deliberately not changed.
- CI is merge-result evidence, not a standalone head-only checkout.

## Explicit non-implementation / safety
This pass does not switch issue_comment to issues.labeled, apply the label to Issue #96, implement the REST timeline paginator or complete-coverage proof, bind label event ID into a new API envelope version, update Worker verifier or D1 receipt schema, alter v1 receipts, dispatch, launch executors, call providers, write hosted D1, deploy, merge or mutate production state. Current Issue #96 has no owner-label event; this helper is not an operational replacement for /next.

## Governance and status
- PR #218 remains OPEN / DRAFT / UNMERGED; formal reviews: 0.
- PR #188 remains OPEN / DRAFT / UNMERGED; its base metadata is stale. Observed default HEAD is 34e8c055d20874966382a9de1b0c4ed341a667d2; PR #188 base metadata is 565404f84b6b86afb4dc2d8fa939341f42df6eca.
- Current-default integration remains open under Issue #140.
- Independent security review: NOT RUN. Live Issue #96 label event: NOT AVAILABLE. Timeline pagination, Node/Workers v2 parity and durable replay receipts: NOT VERIFIED.
- No secret/private-key values read or provisioned; no provider/model calls, dispatch, executor launch, hosted D1 writes, deployment, merge, production mutation or paid resources. Actual time: NOT MEASURED.

## Disposition
Pass 163 resolver: code/test changes SUCCEEDED; source readback VERIFIED; exact merge-result CI VERIFIED. Zizmor HIGH remains OPEN/BLOCKED. Active controller and end-to-end label request path NOT VERIFIED. Contour A remains BLOCKED / NOT QUALIFIED / NOT ACCEPTED. Contour B remains DEFERRED.

## Next
Implement bounded paginated timeline retrieval and prove complete coverage; design versioned Node/Workers/D1 receipt parity with REST event ID idempotency; only then migrate the trigger on a reviewable branch and run Zizmor in strict mode. Obtain independent security review before activation.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md