# Pass 301 — OAuth state admission follow-up — 2026-12-11

## Status

**VERIFIED finding persistence; implementation BLOCKED in this pass.** Contour A remains NOT ACCEPTED. Contour B remains BLOCKED.

## Frozen target and scope

- Canonical default branch: `Основной` @ `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Reviewed PR #248 exact head: `c0d5c67b0041b7cdc57d1208968ee70da046e310`.
- PR #248 base: PR #243 head `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`; PR #243 is stacked above PR #241.
- Working implementation branch created from exact PR #248 head: `fix/pass301-atomic-oauth-state-admission-2026-12-11`. No source files were committed to this branch.
- Scope: re-read exact source, verify previous atomicity finding, refresh CI/governance/review state. No production, secret, provider, or dispatch actions.

## Reconciliation

- Canonical branch API confirms HEAD remains `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- PR #248 remains OPEN / DRAFT / UNMERGED, head `c0d5c67b0041b7cdc57d1208968ee70da046e310`, base PR #243. Formal reviews: 0.
- Exact-head Jarvis Cloud Core workflow run [#48735643817](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48735643817) is COMPLETED / SUCCESS at the exact head. This predates and does not cover the Pass 300 finding.
- Active ruleset #26550182 applies to `refs/heads/Основной`, requires PR and review-thread resolution, blocks deletion/non-fast-forward, but requires 0 approving reviews and has no bypass actors. Project-level independent security review remains a separate acceptance requirement.
- Issue #239 remains OPEN. It tracks OAuth abuse, browser security headers, runtime depth, hosted ingress/topology, and independent final-SHA review.
- PR #251 (documentation) remains OPEN / DRAFT / UNMERGED; no formal reviews and no CI runs.

## Confirmed finding

At PR #248 head, `startGitHubOAuth()` calls `AuthStore.admitOAuthStartAttempt()` first. That method commits the Turnstile fingerprint and OAuth-start rate event in a synchronous Durable Object SQLite transaction. Only afterward does the route generate OAuth state/verifier/PKCE challenge and call `createOAuthState()` in a separate operation.

The independent `oauth_states` table has a capacity limit of 50. Existing live rows can predate the new replay/rate ledger and need not be aligned with it. If state capacity is full, or a later random/PKCE/state operation fails, the request can fail after consuming the one-time challenge fingerprint and rate quota without creating a usable OAuth state.

Classification: **availability/reliability correctness defect**, not evidence of an authentication bypass.

## Required correction

1. Generate ephemeral state, verifier, PKCE challenge and state hash before durable admission.
2. Extend one AuthStore synchronous transaction to prune expired rows, check replay, check OAuth-state capacity, check rate limits, and insert all three records: OAuth state, Turnstile fingerprint, and OAuth-start event.
3. Return a typed `state-capacity` denial with retry information. A denied attempt must commit none of the three records.
4. Add deterministic tests for 50 pre-existing live states; prove a denied challenge can be retried after capacity recovers; verify no rate event/fingerprint was consumed; test concurrent successful allocation, replay and isolate eviction.
5. Remove or make unreachable the split state-allocation API after migration of its tests.
6. Re-run exact-head Jarvis Cloud Core CI and review the complete stack PR #241 → #243 → #248 → fix against the current canonical base.

## Reuse First

- **ADAPT** existing Cloudflare Durable Object SQLite `transactionSync`; it already supplies the required single-object transaction boundary.
- **REUSE** existing SHA-256 token fingerprinting, HMAC client identity, PKCE implementation and Vitest Workers runtime harness.
- **BUILD** no new service, dependency, external lock, or custom storage primitive. No OSS dependency is warranted for this narrow atomicity correction.

## Execution and evidence

- Source files were re-read at immutable PR #248 head. Source blob SHA for `server.ts`: `34350805a081cc1cab642c52849fe4eb3b3ba73f`; runtime test blob SHA: `6a3b192dbb0be1d4c72223ba6c26f9051f94d971`.
- Branch `fix/pass301-atomic-oauth-state-admission-2026-12-11` was created from `c0d5c67b0041b7cdc57d1208968ee70da046e310`; no commit or PR was created from it.
- A local scripted transformation attempt failed before any GitHub file write. Therefore no source change, diff, test, or implementation claim is made.
- Existing PR #248 CI is SUCCESS but does not exercise the newly identified state-capacity partial-admission path.
- Pass 301 tests: NOT RUN. New implementation exact-head CI: NOT RUN. Independent review: NOT RUN.
- No secrets read, no live Turnstile/GitHub OAuth/model provider requests, no Gemini/Claude dispatch, no D1 mutation, no deployment, no merge, no production changes.

## Metrics

- Engineering execution time: not measured by a reliable wall-clock timer; no hour estimate asserted.
- Progress: one source-level correctness defect re-confirmed; implementation remains outstanding.
- CI: existing PR #248 exact-head run SUCCESS; Pass 301 implementation CI NOT RUN.
- Defects: 1 confirmed admission/state atomicity defect remains open.
- Critical path: atomic OAuth state admission → full-stack exact-head CI/review → hosted runtime/browser qualification → independent Contour A acceptance.

## Next step

Implement the atomic three-record transaction on a branch stacked above PR #248, add the capacity/retry/concurrency/eviction tests, run exact-head CI, and obtain independent security review. Do not merge until the stack is reconciled with current canonical HEAD and all governance gates pass.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
