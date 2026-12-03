# PASS182 — owner /next authenticated webhook ingress contract

Date: 2026-12-03
Status: architecture contract DRAFTED / VERIFIED by read-back; ingress implementation NOT RUN.
Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.

## Frozen target and scope

- Canonical repository: `VlDMlNSh/developer-cloud-pool`.
- Canonical default branch: `Основной`.
- Canonical HEAD observed: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Documentation branch: `docs/next-agent-pool-operating-model-2026-12-01`, PR #219; this pass writes docs only and does not alter default code.
- PR #188 owner controller candidate: `78d9c64ef515e5e36520578028014414daa54fb4`, OPEN/DRAFT/UNMERGED and based on stale `565404f84b6b86afb4dc2d8fa939341f42df6eca`.
- PR #218 D1/lease candidate: `cebf5091e377fddf5243e300c892f4dcafe85810`, OPEN/DRAFT/UNMERGED and stacked on PR #188.
- PR #221 current-base event resolver: `454d89a490f448be83f7ef5045bd9493522ff1e0`, OPEN/DRAFT/UNMERGED, base canonical HEAD.
- Governing Issues: #96 (exact owner /next command) and #140 (single current-base D1 admission/lease lineage).
- Scope: Reuse First research and a versioned architecture contract for raw webhook HMAC, D1 ingress inbox, Queue dedupe, GitHub App transport notification and OIDC receipt redemption.
- Exclusions: no application/runtime changes, no migration, no secret/App access or provisioning, no hosted D1/Queue/Worker, no workflow trigger change, no dispatch, no agent/provider, no deployment, no merge, no governance change.

## Revalidated repository and governance

- Repository API confirms public repo ID `1445644538`, default branch `Основной`.
- Canonical HEAD remains `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- PR #219 docs branch at pass start: `8f6b63f42545e3d900a54eaed49109fafc722fe0`; OPEN/DRAFT/UNMERGED.
- PR #188 remains stale-base and is the only candidate with the current issue_comment controller plus D1 migrations 0001–0018.
- PR #218 remains stacked on #188; no migration after 0018 in the inspected candidate tree.
- PR #221 remains based on canonical default and contains only the current-base timeline/resolver candidate.
- Issues #96 and #140 remain OPEN.
- Ruleset #26550182 remains ACTIVE, with no bypass actors, but required approvals = 0 and code-owner approval disabled. Formal reviews on PR #188/#219/#221 = 0.
- The default branch still does not contain `.github/workflows/next-event-controller.yml`; the old issue_comment workflow remains unactivated.

## Reuse First research

1. **Cloudflare Web Crypto — REUSE.** Current Workers documentation lists HMAC sign/verify support. Use native `crypto.subtle.verify` on raw bytes; no new package needed.
2. **Octokit webhook methods — REFERENCE ONLY.** `@octokit/webhooks-methods` is MIT and implements the expected verify contract. Its Node-focused package surface adds no value over Cloudflare's native Web Crypto in this Worker. No dependency added.
3. **Existing D1 proof — REUSE, do not fork.** PR #188 already owns the CODE-oriented D1 candidate with migrations 0001–0018, including append-only `pool_source_comment_receipts` and API-attested columns; the Worker entrypoint is intentionally inert and returns 404. Migration 0019 must wait until #188/#218 are reconciled against current default through Issue #140.
4. **Cloudflare Queues — CONDITIONAL REUSE.** Workers Free currently includes 10,000 Queue operations/day and 24-hour message retention. Queue is appropriate for sub-10-second webhook acknowledgement and asynchronous API reconciliation, but the D1 inbox remains the durable source and must recover from queue duplication/expiry.
5. **Cloudflare D1 — REUSE WITH FAIL-CLOSED LIMITS.** D1 `batch()` runs ordered statements transactionally; the Free plan returns errors after daily row limits are reached. No paid fallback or quota-evasion route is allowed.

## Architecture decision proposed

The new versioned contract proposes:

`GitHub App issue_comment webhook → Cloudflare Worker HMAC verification → D1 ingress inbox → Cloudflare Queue → GitHub API source reconciliation → fixed workflow_dispatch transport → GitHub Actions OIDC receipt redemption → existing canonical D1 admission receipt`

Important semantics:
- Only the owner-authored exact `/next` top-level comment on Issue #96 is the source command.
- `X-GitHub-Delivery` is transport-delivery identity; `comment.id` remains command idempotency identity.
- HMAC verification uses the exact raw request body before JSON parsing. No signature or raw body is logged or persisted.
- Inbox stores only the minimal verified delivery metadata and payload digest. It is not a parallel task/admission ledger.
- Queue receives only an opaque delivery ID; duplicates are expected and deduplicated by D1.
- GitHub REST reads independently reconcile repository, issue, comment and trusted workflow data.
- Worker may invoke only one fixed controller workflow on the default branch through a short-lived GitHub App installation token. App permissions candidate: Issues read, Contents read, Actions write, metadata read; install on this repository only.
- `workflow_dispatch` is only a transport/wakeup. It grants no authority; a manual run without a matching unconsumed D1 inbox receipt and valid OIDC run identity is denied.
- OIDC claim redemption binds issuer/signature/audience, repo/owner IDs, exact workflow/ref/SHA, event name, run ID and attempt. A single-use D1 claim prevents two duplicate runs from admitting the same source comment.
- The existing `pool_source_comment_receipts` remains canonical and uniquely keyed by source comment; no second D1 admission store is permitted.
- A new ingress inbox table and schema extension are only proposals. Do not implement migration 0019 on the stale #188 branch.

The design is **PROPOSED, not qualified**. The transport-only `workflow_dispatch` interpretation needs an explicit owner-contract clarification in Issue #96 and an independent security review. Existing production controller is still inactive.

## Critical design gates retained

- The App webhook secret and App private key are separate Worker secrets; neither was inspected or created.
- GitHub App token must be short-lived and limited to one repo and the exact permissions needed. GitHub's workflow-dispatch API specifically requires Actions:write for the App installation token.
- GitHub Actions uses `id-token: write` only on the claim job and otherwise read-only permissions; Worker validates token signature and claims, not merely decoded JWT fields.
- Queue consumer and workflow dispatch are at-least-once boundaries; D1 compare-and-swap, unique keys and read-before-retry are required.
- An ambiguous workflow dispatch API response must not trigger a blind second dispatch. Unreconciled outcome remains BLOCKED.
- Queue Free retention is 24 hours; D1 is the durable record. Expiry/quota exhaustion is fail-closed and does not invoke Paid services.
- Zizmor's current `dangerous-triggers` rule lists `pull_request_target`, `workflow_run` and `issue_comment`; the proposal can remove the issue_comment workflow trigger, but only an exact-head current-version audit can establish whether HIGH is actually cleared. No finding was suppressed.
- No assumption is made that issue.updated_at equals a timeline created_at; Pass180's timestamp-correlation candidate is not the authority source.

## Exact-head CI inventory (historical candidate evidence only)

- PR #188 @ `78d9c64ef515e5e36520578028014414daa54fb4`: Pool Contract Validation run `46502758854` SUCCESS; Isolated D1 Ledger Proof run `46502758901` SUCCESS.
- PR #218 @ `cebf5091e377fddf5243e300c892f4dcafe85810`: Isolated D1 Ledger Proof run `46755599779` SUCCESS; Pool Contract Validation run `46755599790` SUCCESS.
- PR #221 @ `454d89a490f448be83f7ef5045bd9493522ff1e0`: Pool Contract Validation run `46981809531` SUCCESS (31/31 combined timeline/resolver tests per Pass180 evidence).
- PR #219 documentation head had no exact-head CI run at revalidation.
- These are isolated PR results, not a merged current-base integration or proof of live ingress, hosted D1, Queue, OIDC or executor behaviour.

## Test contract

The proposed contract includes test cases for:
- official GitHub HMAC vector, bad secret, changed raw byte, malformed/missing signature header, invalid event and body limits;
- exact owner/repo/Issue #96/comment predicate and independent REST reconciliation;
- repeated delivery same GUID/same digest; same GUID/different digest; same comment/new GUID; duplicate queue delivery and competing worker claims;
- D1 batch rollback, monotonic state transitions, forged receipt and ambiguous dispatch;
- manual workflow dispatch with no receipt, unknown/consumed receipt, invalid OIDC JWT/claims, wrong run ID/ref/workflow/SHA and duplicate run redemption;
- free-tier quota exhaustion, Queue expiry, lost acknowledgements and recovery without paid fallback.

No new test was executed in this documentation-only pass.

## Metrics / boundaries

| Metric | Pass182 |
|---|---:|
| Runtime files changed | 0 |
| Documentation artifacts added | 3 |
| Dependencies added | 0 |
| Tests executed in this pass | 0 |
| Secret values read / created | 0 / 0 |
| GitHub App/webhook configured | NOT RUN |
| Hosted D1/Queue/Worker operations | 0 |
| Workflow/agent/provider dispatch | 0 |
| Deployments / merges / default branch changes | 0 |
| Newly qualified executors | 0 |
| Time, cost and throughput | NOT MEASURED |

## Next

Next pass: implement a pure HMAC verifier and adversarial tests using the official GitHub vector in a clean current-default code branch and the existing Workers-runtime test stack. Do not add migration 0019 until Issue #140 reconciliation selects one current-base D1 path. After the local tests pass, request independent security review of HMAC raw-body handling, inbox uniqueness, queue retry, GitHub App permissions, workflow-dispatch relay semantics and OIDC claims before any live configuration.

## Sources

- GitHub HMAC verification: https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries
- GitHub 10-second response and delivery guidance: https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks
- GitHub workflow dispatch API permission: https://docs.github.com/en/rest/actions/workflows
- Cloudflare D1 pricing/limits: https://developers.cloudflare.com/d1/platform/pricing/ and https://developers.cloudflare.com/d1/platform/limits/
- GitHub Actions OIDC claims: https://docs.github.com/en/actions/reference/security/oidc
- Cloudflare Workers Web Crypto: https://developers.cloudflare.com/workers/runtime-apis/web-crypto/
- Cloudflare D1 batch: https://developers.cloudflare.com/d1/worker-api/d1-database/
- Cloudflare D1 Free plan behavior: https://developers.cloudflare.com/d1/reference/faq/
- Cloudflare Queues pricing: https://developers.cloudflare.com/queues/platform/pricing/
- Zizmor dangerous triggers: https://docs.zizmor.sh/audits/
- Octokit package: https://github.com/octokit/webhooks-methods.js/
- Cloud Pool Issue #96: https://github.com/VlDMlNSh/developer-cloud-pool/issues/96
- Cloud Pool Issue #140: https://github.com/VlDMlNSh/developer-cloud-pool/issues/140
- Canonical MediaHub OS map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
