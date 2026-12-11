# Pass 300 — PR #248 atomic OAuth admission review

Date: 2026-12-11
Target canonical branch: `Основной`
Target base SHA: `c0ab6a2e610901e3f070c59e895897416416c9a1`
Reviewed candidate: PR #248 head `c0d5c67b0041b7cdc57d1208968ee70da046e310`
Parent stack: PR #243 head `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`, itself stacked on PR #241.
Scope: read-only code/security review of OAuth/Turnstile admission and exact-head CI evidence. No code changes, secret access, provider calls, dispatch, deployment, or production mutation.

## Current repository and governance facts

- Default branch is `Основной`, HEAD `c0ab6a2e610901e3f070c59e895897416416c9a1` (commit 2026-12-10T08:22:18Z).
- Context Window on default branch is stale: last refreshed 2026-11-08, and its observed HEAD/PR inventory is inconsistent with live repository state. Blob read at review: `d8580c147ef3ed25e2fa3aa42c5706bfe3d83a01`.
- Active ruleset #26550182 applies to `refs/heads/Основной`, requires PR, prevents deletion/non-fast-forward and requires review-thread resolution; approving review count is 0, no code-owner review, no last-push approval, no bypass actors. This is not a mandatory independent-approval gate.
- Current open PR #250 (Pass 299 OSS docs) and #249 (Pass 298 D1 docs) are OPEN/DRAFT, base default HEAD. PR #248 is OPEN/DRAFT, but is stacked on PR #243 rather than the default branch. PR #243 is stacked on PR #241. Do not treat either #248 or #243 as canonical or merge-ready.
- Only standalone open Issue returned in current open-issues page: #239, tracking OAuth abuse/browser-header/runtime qualification gaps.
- Latest default branch commit is docs-only Pass 275; no code has landed on default branch since 2026-11-30.
- MediaHub `main` HEAD observed: `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`; Contour B remains blocked.

## Exact CI evidence

PR #248 head `c0d5c67b0041b7cdc57d1208968ee70da046e310`:
- Workflow run #48735643817, `Jarvis Cloud Core`, completed SUCCESS.
- Job #149815361179 completed SUCCESS; successful steps: checkout, Node setup, npm ci, production dependency audit, full dependency audit, Wrangler types, Workers runtime integration tests, contract tests, lint/typecheck and production build (no deploy).
- This is CI evidence for this exact head only; it is not deployment or runtime qualification.
- PR #243 head `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`: `Jarvis Cloud Core` run #48102720733 completed SUCCESS.
- PR #248 formal review submissions: 0.
- PR #248 is not merged and is not based on default branch; it remains a stacked draft.

## Review finding — partial admission can consume quota without creating OAuth state

Files inspected:
- `cloudflare/jarvis-core/src/server.ts` at PR #248 head, blob `34350805a081cc1cab642c52849fe4eb3b3ba73f`.
- `cloudflare/jarvis-core/runtime-tests/auth-store.test.ts` at PR #248 head, blob `6a3b192dbb0be1d4c72223ba6c26f9051f94d971`.
- `cloudflare/jarvis-core/src/auth-policy.mjs` at PR #248 head, blob `0886015469ccb7e409743b11b68b84647653a846`.

Observed sequence:
1. `AuthStore.admitOAuthStartAttempt()` runs a `transactionSync` which inserts the Turnstile fingerprint and OAuth rate-limit event together.
2. It commits before `startGitHubOAuth()` generates state/verifier and calculates the PKCE challenge.
3. `startGitHubOAuth()` then separately calls `createOAuthState()`, whose independent `oauth_states` capacity check can fail at 50 rows.
4. On that failure, the request returns `OAUTH_STATE_CAPACITY_REACHED`, but the Turnstile fingerprint remains redeemed and the rate-limit event remains counted. Random/PKCE/state creation errors after admission can likewise leave a partial admission.

The code's two ledgers are not guaranteed to be in lockstep across rollout: outstanding `oauth_states` rows may predate the new `oauth_start_events` ledger. The existing tests cover atomicity between Turnstile replay and rate event, but do not cover the third durable record (OAuth state).

Classification: reliability / availability correctness gap; this is not evidence of an authentication bypass.

Comment posted to PR #248: https://github.com/VlDMlNSh/developer-cloud-pool/pull/248#issuecomment-7614074272

Requested correction:
- Generate random state/verifier and PKCE challenge before durable admission.
- Extend one AuthStore synchronous transaction to check state capacity and insert the OAuth state, Turnstile fingerprint and rate event as one atomic unit.
- If any check fails, none of those records is committed.
- Return a typed state-capacity denial.
- Add Workers runtime tests seeding 50 active OAuth states and verify a valid challenge does not consume replay/rate capacity when state allocation is denied; test successful concurrent admission, duplicate replay, and isolate-eviction persistence.
- Re-run exact-head CI. No live credentials/provider calls.

## Security / execution boundaries

- No secret values were read.
- No live Siteverify, GitHub OAuth, model/provider calls, Gemini dispatch, Shannon scans, or Claude Code runs.
- No Worker deployment, D1 mutation, production change or paid fallback.
- Four-agent status remains NOT RUN unless approved controller runs are separately evidenced.
- Contour A remains NOT ACCEPTED. Contour B remains BLOCKED.

## Next critical-path step

Resolve the atomic three-record OAuth admission finding on a new stack above PR #248, then run the exact-head Jarvis Cloud Core workflow and re-audit the complete PR stack (#241 → #243 → #248 → fix). Do not merge until the complete stack is rebased/validated on canonical current base, required governance/review conditions are met, and Issue #239 acceptance evidence is complete.

## Evidence links

- PR #248: https://github.com/VlDMlNSh/developer-cloud-pool/pull/248
- PR #243: https://github.com/VlDMlNSh/developer-cloud-pool/pull/243
- Issue #239: https://github.com/VlDMlNSh/developer-cloud-pool/issues/239
- Exact CI run: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48735643817
- Review comment: https://github.com/VlDMlNSh/developer-cloud-pool/pull/248#issuecomment-7614074272
- Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
