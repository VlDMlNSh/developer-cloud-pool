# Proposed contract — authenticated owner /next webhook ingress v1

Date: 2026-12-03
Status: PROPOSED / NOT IMPLEMENTED / NOT QUALIFIED
Scope: Contour A Cloud Development Pool only.
Authority source: Issue #96 remains the sole owner command contract.

> This document is an architecture proposal. It does not authorize creating a GitHub App, configuring a webhook, provisioning a Worker/D1/Queue, creating secrets, enabling a workflow, dispatching an executor, or changing production state.

## 1. Non-negotiable authority semantics

The source command remains one newly created top-level comment on the exact Cloud Pool Issue #96:

- Repository: `VlDMlNSh/developer-cloud-pool`, repository ID `1445644538`.
- Owner: numeric ID `157891068`, login `VlDMlNSh`.
- Issue: `96`, and it must not be a pull request.
- Webhook event: `issue_comment`, action `created`.
- Comment body: byte-for-byte semantic value `/next`; no prefix/suffix/extra line/whitespace.
- Comment author and sender must match the repository owner; `author_association` must be `OWNER`.
- Command identity / durable idempotency key remains `(repository_id, comment_id)`.

No label, issue edit, manual user workflow run, workflow run, schedule or caller-provided command is a source of authority.

### Workflow dispatch is transport only

A future `workflow_dispatch` event may be used solely as a notification from the authenticated ingress controller after it has written a verified D1 inbox record. It MUST NOT authorize work by itself.

A manual or forged workflow run without a matching, unconsumed, HMAC-verified inbox receipt must fail closed. The worker must redeem the exact receipt using an authenticated GitHub Actions OIDC identity and a single-use D1 claim. The expected workflow identity, repository ID, default-branch ref, run ID and receipt key must all match. A workflow input is only an opaque receipt locator; it must never carry prompts, commands, refs, job matrices, model choices, credential identifiers or permissions.

This is a proposed clarification to Issue #96, not an amendment already accepted by the owner. Until the owner contract is clarified and independently reviewed, the existing trigger/controller must remain inactive.

## 2. Reuse First decision

### REUSE — Cloudflare Workers Web Crypto

Use native `crypto.subtle.importKey` and `crypto.subtle.verify` with HMAC/SHA-256 over the exact raw request bytes. Cloudflare Workers documents support for HMAC sign/verify. This avoids a custom constant-time comparison and avoids an added cryptography dependency.

The verifier must:
1. Read the HTTP body as bounded raw bytes before parsing JSON.
2. Reject an absent/malformed `X-Hub-Signature-256` header.
3. Require the `sha256=` prefix and exactly 32 digest bytes.
4. Import the webhook secret as a non-extractable HMAC key with SHA-256.
5. Call `crypto.subtle.verify("HMAC", key, signatureBytes, rawBodyBytes)`.
6. Parse UTF-8 JSON only after successful signature verification.
7. Never log the secret, signature, raw payload, OIDC token or installation token.

GitHub's published interoperability vector must be in tests:
- Secret: `It's a Secret to Everybody`
- Payload: `Hello, World!`
- Expected header: `sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17`

### EVALUATE / DO NOT ADD — Octokit webhook packages

`@octokit/webhooks-methods` is MIT-licensed and exposes `verify()`; `@octokit/webhooks` provides a Node-oriented receiver abstraction. These are useful reference implementations and event documentation, but the existing target is Cloudflare Workers, whose native Web Crypto already supplies the required primitive. Adding a Node-focused package would add supply-chain surface without an identified capability gap. No Octokit dependency is proposed.

### REUSE — current local D1/Workers test harness

The candidate D1 line already includes:
- Cloudflare Workers Vitest/Miniflare integration.
- Migrations 0017 and 0018 for the append-only `pool_source_comment_receipts` canonical command/admission receipt.
- Primary-first receipt readback and complete admission tuple checks.
- Existing synthetic replay, lost-acknowledgement and partial-readback integration tests.
- An intentionally inert Worker entrypoint returning 404.

Do not introduce a second task-admission ledger or merge duplicate D1 packages. The existing `pool_source_comment_receipts` stays the canonical task/admission receipt keyed by `source_comment_id`.

## 3. Proposed deployment topology

Only after the D1 code lineage is reconciled onto one current-default integration branch:

1. **GitHub App webhook** — one App installed only on `developer-cloud-pool`, subscribed only to `issue_comment`.
2. **Cloudflare Worker ingress** — HTTPS endpoint receives the webhook, checks required headers, verifies HMAC on raw bytes, enforces a bounded body size, and validates the static event predicate.
3. **D1 ingress inbox** — persist one immutable, minimal, authenticated delivery record. This is an ingress transport inbox, not an alternate task/admission authority.
4. **Cloudflare Queue** — enqueue only the opaque delivery ID after the D1 inbox write is confirmed. Queue consumers process asynchronously; duplicate messages are expected and must be idempotent.
5. **Worker reconciliation** — use a short-lived GitHub App installation token to independently re-read repository, Issue #96, source comment, default branch and trusted controller workflow. Never trust user-provided refs or task data.
6. **Fixed workflow notification** — call the GitHub workflow-dispatch API only for the one pinned controller workflow and only against the default branch. Request body contains only the opaque delivery ID. No arbitrary workflow ID, ref, branch or caller-selected inputs.
7. **OIDC receipt redemption** — controller job requests an OIDC token with job-scoped `id-token: write`. It redeems the receipt with the Worker. The Worker verifies GitHub issuer, signature, fixed audience, repository/owner IDs, exact workflow/ref/SHA, `event_name=workflow_dispatch`, run ID/attempt and the stored receipt/dispatch state. It binds the first valid run ID through a single-use state transition. A manual run without a worker-created receipt/run binding is denied.
8. **Canonical admission** — only after successful receipt redemption can the existing CODE admission flow write/read back the canonical source-comment receipt and related approval/task/attempt/route/outbox tuple. `dispatch=false` and `executionAuthorized=false` remain fixed until the independent gates and the later executor-launch contract are accepted.

### Minimal GitHub App permissions candidate

- Repository `Issues: read` to independently re-read Issue #96 and its comment.
- Repository `Contents: read` to verify the controller workflow blob/ref.
- Repository `Actions: write` only because the Worker must notify the fixed controller workflow through the workflow-dispatch API.
- Repository metadata read.
- Subscribe only to `issue_comment`.
- Install on this single repository only.

The Actions permission is a meaningful privilege increase. The API requires repository `Actions: write` for a GitHub App installation token to create a workflow-dispatch event. This is a repository-level permission, not a per-workflow capability: hardcoding one workflow endpoint in the Worker does not technically constrain the token to that one workflow. Treat this as an explicit security risk; require independent review of the App installation scope, key custody, and Worker code path. Never use a broad personal access token.

### Secret boundaries

Two unrelated credentials are required at the receiver boundary:
- GitHub App webhook secret, configured in the App and stored as a Worker secret.
- GitHub App private key, stored as a Worker secret only to mint short-lived installation tokens.

They must be distinct. No credential value is stored in D1, workflow inputs, logs, artifacts or the repository. The GitHub Actions controller should use OIDC to authenticate to the Worker rather than a long-lived shared Worker API token.

No secret is provisioned or inspected in this pass.

## 4. D1 ingress-inbox contract (schema design only)

A single new pre-admission inbox table may be added to the existing D1 package after current-base lineage reconciliation. Proposed identity and evidence fields:

- `delivery_id` — GitHub `X-GitHub-Delivery` GUID, primary key.
- `repository_id` — fixed repository numeric ID.
- `source_comment_id` — numeric comment ID, unique with repository ID.
- `event_name` / `event_action` — fixed `issue_comment` / `created`.
- `payload_sha256` — digest of original raw bytes; never store the secret or signature.
- `signature_algorithm` — fixed `hmac-sha256`.
- `signature_verified_at` — trusted Worker time after successful verify.
- `issue_number`, `issue_node_id`, `comment_node_id`, actor/owner identities and exact author association.
- `target_sha`, workflow path/ref/SHA/blob digest once independently reconciled.
- Monotonic state and state timestamps for receipt, API reconciliation, dispatch intent, run claim, and canonical admission.
- `workflow_run_id` / `run_attempt` only when redeemed by a verified OIDC run.

Required SQL invariants:
- UNIQUE `delivery_id`.
- UNIQUE `(repository_id, source_comment_id)`.
- Immutable identity and digest fields.
- Monotonic, enumerated state transitions only; no state rewind.
- A workflow run can claim a receipt once; exact idempotent repeat by the same run is distinguishable from a competing run.
- The canonical `pool_source_comment_receipts` insert must bind to an authenticated inbox row for the same repository/comment/digest/delivery.
- Invalid, absent or ambiguous evidence cannot be inserted as an accepted receipt.
- No new executor/authority/credential/quota profile is introduced by the inbox.

GitHub documents that redelivery preserves the original `X-GitHub-Delivery` GUID. Thus:
- Same delivery GUID + same payload digest = idempotent redelivery.
- Same delivery GUID + different digest = hard conflict / security event.
- Same comment ID + a different delivery GUID = conflict until proven otherwise; never mint a second command.
- Duplicate Queue messages cannot create a second workflow claim or D1 admission.

The inbox is not a second command ledger: `source_comment_id` continues to identify the command and `pool_source_comment_receipts` remains the only canonical task/admission receipt.

Do not write migration 0019 until the PR #188/#218 migration/adapter lineage is reconciled on current default under Issue #140.

## 5. State machine and failure policy

`RECEIVED` → `API_RECONCILED` → `DISPATCH_PENDING` → `RUN_CLAIMED` → `ADMITTED`

Terminal/exception states: `REJECTED`, `DELIVERY_CONFLICT`, `DISPATCH_OUTCOME_UNKNOWN`, `EXPIRED`, `QUOTA_BLOCKED`.

- Receiver returns 2xx only after the verified inbox record and queue notification are durably accepted. Keep the request path short; do not make slow GitHub REST calls before acknowledging the webhook.
- Queue consumer independently re-reads the D1 inbox row before processing. A repeated delivery/message must never create a new source comment identity.
- Persist dispatch intent before calling the GitHub API. If the API outcome is ambiguous, reconcile run evidence before any retry. If the specific run cannot be identified, remain `DISPATCH_OUTCOME_UNKNOWN`; never blindly post a second dispatch.
- Worker must bind OIDC `run_id`/attempt and exact workflow claims to the receipt before disclosing or processing it. A manually invoked workflow with no matching receipt is denied.
- If D1 or Queue reports quota exhaustion, stay blocked. Do not auto-upgrade, invoke paid infrastructure, rotate accounts or use another identity.
- Workers Free includes 10,000 Queue operations/day and 24-hour message retention. D1 Free includes 5 million rows read/day, 100,000 rows written/day, 5 GB account-wide storage (with a 500 MB per-database limit); daily read/write limit exhaustion makes D1 queries fail until reset at 00:00 UTC. D1 remains the durable record; recovery beyond Queue retention needs a separate, reviewed recovery operation and cannot silently dispatch by schedule.
- Any stale default ref, changed workflow blob, failed API verification, OIDC mismatch, duplicate conflict, unavailable primary readback or partial commit is fail-closed.

GitHub recommends a 2xx response within 10 seconds and supports asynchronous queue processing. Cloudflare D1 `batch()` executes statements sequentially in a transaction and rolls back the batch if a statement fails; it can atomically persist the inbox row and an internal outbox intent, but it cannot atomically commit a separate Queue send. Queue delivery therefore remains at-least-once and requires the D1 dedupe/claim path.

## 6. Security and qualification test matrix

### Raw signature
- Official GitHub test vector passes.
- One-byte payload mutation fails.
- Wrong secret fails.
- Missing signature, wrong prefix, wrong digest length, uppercase/invalid hex, malformed headers fail.
- UTF-8 payload is verified on original bytes; parsed/reserialized JSON is never used for the HMAC check.
- Oversized or interrupted body fails before JSON parse.
- No secret, signature or raw body appears in logs/artifacts.

### Command predicate and API reconciliation
- Wrong event/action, repo ID/name, owner ID, Issue #96, PR-shaped issue, comment author, sender, association, body or comment ID fails.
- Any whitespace/newline/suffix change to `/next` fails.
- REST API mismatch, missing comment, deleted/edited comment, wrong default branch, stale SHA or workflow blob mismatch fails.
- The default-branch target/workflow SHA relationship is captured and checked, never inferred from `issue.updated_at`.

### Delivery and durable state
- Same delivery GUID and body digest redelivery is idempotent.
- Same delivery GUID with different body digest fails.
- Same comment ID with another delivery GUID fails closed.
- Concurrent duplicate Queue consumers cannot create two dispatch claims.
- Queue send succeeds / fails after D1 insert; webhook response lost; Queue duplicate; consumer retry; Queue retention expiry and DLQ are exercised.
- D1 batch failure leaves no partial inbox/outbox state.
- Ambiguous GitHub API dispatch response never leads to blind duplicate dispatch.
- Direct SQL forged receipt and prohibited state rewind fail.

### GitHub Actions transport / OIDC
- Only the fixed workflow and default branch can be dispatched by the Worker.
- Workflow inputs contain only the delivery locator.
- Manual `workflow_dispatch` with no receipt, an unknown receipt, a consumed receipt or a receipt with mismatched run identity is denied.
- OIDC invalid issuer/signature/audience/time, wrong repo/owner IDs, wrong event, ref, workflow path/SHA, run ID/attempt or competing run fails.
- Duplicate dispatch attempts may start runs, but only one OIDC run can win the durable claim; all others are denied without creating another admission.
- Actions permissions remain minimal: `id-token: write` only where needed, other permissions read-only.
- Re-run handling must first read the same durable receipt/run claim; no new source comment identity or new command may be synthesized.

### Operational gates
- Local Workers-runtime tests with synthetic D1 + Queue bindings.
- Exact-head Pool Contract Validation and D1 Ledger Proof.
- Current zizmor release with no unresolved HIGH `dangerous-triggers` or accepted independent disposition (do not suppress).
- Independent security review of the Worker secret boundary, App permission scope, OIDC audience/claim validation, queue/D1 replay, ambiguous dispatch and SQL state machine.
- No hosted D1, App webhook, secret provisioning, worker deployment, workflow activation or executor dispatch until owner/governance gates pass.

## 7. Reuse / build / defer

| Component | Decision | Reason |
|---|---|---|
| Cloudflare Workers Web Crypto | REUSE | Native HMAC verify; no extra dependency |
| Existing Workers Vitest/Miniflare and D1 package | REUSE | Test the same runtime and SQL boundary already in the candidate line |
| Existing `pool_source_comment_receipts` | KEEP CANONICAL | Source-comment idempotency and task/admission binding already exist |
| Cloudflare Queues | EVALUATE / CONDITIONAL REUSE | Free tier supports async durable delivery; daily cap and 24h retention require explicit limits/recovery |
| `@octokit/webhooks-methods` | REFERENCE ONLY | MIT implementation; native Web Crypto covers current need |
| `@octokit/webhooks` Node middleware | DEFER | Node receiver abstraction is not required for the Worker runtime |
| Second D1 admission/receipt schema | REJECT | Would create competing authority and replay ledgers |
| Hosted D1 / GitHub App / Worker secrets | DEFER | Requires current-base integration and explicit security/governance gates |

## 8. Current blockers and next work

- PR #188 is an OPEN/DRAFT candidate based on stale default SHA; PR #218 is stacked on #188.
- PR #140 requires one current-base D1 admission/lease chain before migration 0019.
- PR #96 has not yet adopted the transport-only `workflow_dispatch` clarification.
- GitHub App installation, webhook settings, App permissions and secrets are NOT VERIFIED and were not inspected.
- Worker production endpoint and Queue do not exist in this proof package; `src/worker.mjs` remains intentionally inert.
- No OIDC trust policy or workflow run-claim code exists.
- The design is NOT QUALIFIED; exact-head CI for legacy candidates is not integrated current-base proof.

Next bounded implementation pass: add a pure HMAC verifier and adversarial Worker-runtime tests in a clean current-base code branch using the published GitHub vector. Do not add D1 migration 0019 or provision any service until Issue #140 lineage reconciliation and independent review are complete.

## Sources

- GitHub signature verification: https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries
- GitHub webhook best practices / redelivery / 10-second response: https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks
- GitHub webhook payload delivery headers: https://docs.github.com/en/webhooks/webhook-events-and-payloads
- GitHub workflow dispatch API and required repository Actions permission: https://docs.github.com/en/rest/actions/workflows
- Cloudflare D1 Free pricing and limits: https://developers.cloudflare.com/d1/platform/pricing/ and https://developers.cloudflare.com/d1/platform/limits/
- GitHub Actions OIDC claims and `id-token: write`: https://docs.github.com/en/actions/reference/security/oidc
- Cloudflare Workers Web Crypto: https://developers.cloudflare.com/workers/runtime-apis/web-crypto/
- Cloudflare D1 `batch()`: https://developers.cloudflare.com/d1/worker-api/d1-database/
- Cloudflare D1 Free plan quota enforcement: https://developers.cloudflare.com/d1/reference/faq/
- Cloudflare Queues Free pricing/retention: https://developers.cloudflare.com/queues/platform/pricing/
- Zizmor `dangerous-triggers`: https://docs.zizmor.sh/audits/
- Octokit webhook methods: https://github.com/octokit/webhooks-methods.js/
- Cloud Pool Issue #96: https://github.com/VlDMlNSh/developer-cloud-pool/issues/96
- Cloud Pool Issue #140: https://github.com/VlDMlNSh/developer-cloud-pool/issues/140
