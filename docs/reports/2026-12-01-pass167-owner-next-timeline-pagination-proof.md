# Pass 167 — fail-closed Issue #96 timeline pagination proof

Date: 2026-12-01
Status: IMPLEMENTED / READ-BACK VERIFIED / EXACT-HEAD CI VERIFIED / NOT WIRED TO LIVE CONTROLLER

## Frozen target and scope
- Target default branch: `Основной` @ `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Clean feature branch: `feat/pass167-owner-next-timeline-pagination-proof-2026-12-01`, created directly from that default SHA.
- PR: [#221](https://github.com/VlDMlNSh/developer-cloud-pool/pull/221), OPEN / DRAFT / UNMERGED.
- Exactly three code/workflow files; 3 commits ahead / 0 behind default at exact-head CI.
- This is Pass 167; the draft PR #220 opened during the initial branch naming collision was superseded and is being closed. No code change was made during the clean-branch transfer.

## Finding
The Pass 163 `owner-next-label-event-resolver` candidate on stacked PR #218 requires `candidate.issue.id` and `candidate.issue.node_id` on each timeline event. Real GitHub REST timeline rows do not contain this nested `issue` property. Issue identity comes from the fixed endpoint used to fetch the timeline; event rows provide their own event identity, actor, label and timestamp. The previous resolver shape would therefore fail to match actual labeled timeline rows.

## Live REST observations
The public GitHub API was read directly (GET only; no authentication token):
- Issue #96 returned 31 events on this read. They were chronological, from `2026-11-15T20:04:15Z` through `2026-12-01T16:47:08Z`. No event row contained a nested `issue` property. No `labeled` event currently exists on Issue #96.
- Issue #172 returned actual `labeled` events:
  - REST ID `37163931270`, node ID `LE_lADOVirI-s8AAAABiLI9os8AAAAIpySWhg`, actor ID `157891068`, label `security`.
  - REST ID `37163931658`, node ID `LE_lADOVirI-s8AAAABiLI9os8AAAAIpySYCg`, actor ID `157891068`, label `architecture`.
  - Neither row contains an `issue` property.
- Authoritative API contract: https://docs.github.com/en/rest/issues/timeline. The API documents `per_page` maximum 100 and page-based pagination. Event variants differ: https://docs.github.com/en/rest/using-the-rest-api/issue-event-types.

## Reuse First
- Reused the existing public GitHub REST timeline endpoint, its Link pagination contract, native Node `URL` / Fetch `Response`, and `node:test`.
- No third-party package, framework, database or provider was added.
- AI ecosystem delta: LangGraph 1.2.24 is a current signed release (2026-11-20); OpenAI Agents SDK Python 0.26.0 is a current signed stable release (2026-11-24) and its notes include sandbox and guardrail changes; the MCP stable specification remains 2026-07-28. These are WATCH/EVALUATE only; no package was installed. Sources: https://github.com/langchain-ai/langgraph/releases ; https://github.com/openai/openai-agents-python/releases ; https://microsoft.github.io/mcp-azure-security-guide/whats-new/.
- LiteLLM remains DEFER / SECURITY WATCH following the 2026-10-21 supply-chain compromise; no route or dependency was adopted.
- Zizmor documents that `issue_comment` is a `dangerous-triggers` finding since v1.31.0. The issue_comment trigger in PR #188 was not changed by this pass and remains an activation blocker. Source: https://docs.zizmor.sh/audits/#dangerous-triggers.

## Implementation
Added `scripts/owner-next-timeline-client.mjs`:
- Fixed repository and Issue #96 endpoint; no caller-supplied URL.
- GET only; no Authorization header, no secret, no writes.
- Requires a controller-owned fetch adapter; webhook, task or agent inputs cannot supply it.
- Validates exact `https://api.github.com` origin, repository/issue path, `per_page=100`, sequential page numbers and allowed query parameters on every Link target.
- Bounds reads to 25 pages / 2,500 events.
- Validates response type/status, event shapes, timestamps, labeled-event actor/label fields, chronological ordering and duplicate event IDs.
- Conflicting duplicate IDs, missing pagination metadata on a full page, malformed Link metadata, skipped pages, later-page failures and page-cap exhaustion fail closed. No partial timeline is returned.
- Returns complete issue scope separately from raw event rows; it does not fabricate `event.issue`.
- Output freezes the scope and event payload and hard-codes `dispatch=false` and `executionAuthorized=false`.

Added `scripts/owner-next-timeline-client.test.mjs`, 16 tests covering native Fetch Response, one/multiple pages, actual REST event schema shape, fixed endpoint and issue scope, malicious host/path, skipped/repeated pages, last-page consistency, incomplete pagination, HTTP failure, malformed/oversized rows, chronological ordering, duplicate ID conflicts/replay, page cap, and adapter/limit validation.

Wired the suite into `.github/workflows/pool-contract-validation.yml`.

## Exact-head CI — VERIFIED
- Tested clean current-default PR head: `51d9736c75582c85bc19d4a8fd60e19d01db21f2`.
- [Pool Contract Validation run 46705601117](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46705601117), job `142850750307`: SUCCESS.
- Timeline suite: 16/16 passed, 0 failed.
- Existing pool security validator: PASS; `POOL_CONTRACT_VALIDATION=PASS`.
- Workflow YAML parsing: all five configured workflow YAML files parsed successfully.
- Local tests: NOT RUN separately; GitHub-hosted CI executed the new suite.
- CI emitted a non-failing warning that the pinned `actions/checkout@11bd719...` action targets Node.js 20 and is being forced onto Node.js 24. Record this as a separate maintenance item; this pass did not change the pinned action.
- Zizmor was NOT RUN in this PR's default-branch validation workflow; this run is not evidence that the `issue_comment` finding is resolved.

## Explicit non-actions and remaining gates
- This is a current-default-based primitive, not an active controller or trigger migration.
- No `issues:labeled` trigger, owner-label event, timeline consumer, event-to-webhook correlation, durable source-event receipt, Node/Workers schema parity, D1 write, live workflow, or production caller was added.
- Issue #96 currently has no owner `labeled` event, so a real owner-labeled end-to-end resolution was not available.
- The stacked PR #218 resolver must be corrected to consume this endpoint-scoped result before it can be considered for future integration.
- The existing `issue_comment` trigger in PR #188 remains a Zizmor HIGH activation blocker; no suppression, remediation, or independent disposition is claimed.
- PR #221 formal reviews: 0 at report creation. PR is draft and unmerged.
- No secret values read, no provider/model calls, no Gemini dispatch, no executor launch, no hosted D1 writes, no deployment, merge or production mutation. New dependencies: 0. Paid resources: 0. Actual engineering time: NOT MEASURED.

## Disposition
- Timeline reader: IMPLEMENTED.
- Source read-back: VERIFIED.
- Exact-head CI: VERIFIED.
- Live trigger migration: NOT RUN.
- End-to-end owner event correlation: NOT VERIFIED.
- Zizmor HIGH: OPEN / BLOCKED.
- Contour A: BLOCKED / NOT ACCEPTED.
- Contour B: DEFERRED.

## Next bounded step
Address the existing Pass 166 finding F-166-01: clip each four-agent child `timeoutSeconds` to the remaining campaign TTL and add negative/short-TTL regression tests, keeping wave output `PLANNED` and all authority flags false. Then reconcile the event resolver to consume endpoint-scoped timeline records and prove exactly-one synthetic webhook-to-event resolution. Keep dispatch disabled.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
