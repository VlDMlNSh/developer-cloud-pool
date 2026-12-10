# Pass 284 — Remote managed browser runtime Reuse First assessment

Date: 2026-12-10

## Status

**VERIFIED:** canonical/default branch HEAD, working branch HEAD, PR #246/#247 state, active ruleset, current Cloudflare connected-account read-only inventory, and pinned Agent Browser v0.45.0 CDP-mode documentation.

**QUALIFIED (architecture candidate only):** Cloudflare Browser Run (formerly Browser Rendering) can provide a managed remote Chromium session over authenticated CDP; the pinned Agent Browser v0.45.0 supports remote WebSocket CDP and CDP handshake headers. This avoids depending on Chromium's local sandbox inside the GitHub runner for browser execution.

**NOT VERIFIED:** the connected Cloudflare account's actual plan, remaining daily browser quota, Browser Rendering entitlement, API-token permission boundary, production Worker binding/deployment, and end-to-end Agent Browser → Browser Run compatibility.

**BLOCKED:** do not dispatch browser tasks through this candidate until plan/quota, authentication isolation, task binding, egress policy and end-to-end behavior are proven. Contour A remains BLOCKED / NOT ACCEPTED; Contour B remains BLOCKED.

No browser session was created. No Worker was created or deployed. No secrets were read. No code/runtime/workflow changes were made.

## Target and scope

- Repository: `VlDMlNSh/developer-cloud-pool`
- Canonical branch `Основной`: `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Working branch: `ops/agent-browser-runner-setup-2026-12-10`.
- Working branch HEAD / target SHA: `9cc61a7e874165f51cdc90e4826d6708dc1521fe`.
- PR #246: OPEN / DRAFT / UNMERGED; head `9cc61a7e874165f51cdc90e4826d6708dc1521fe`; base `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`; 86 commits / 44 changed files; mergeable=false; 0 formal reviews; 0 review comments.
- PR #247: OPEN / UNMERGED; head `72addb0c12806b60f48e39920d627696cb7e563f`; base canonical `c0ab6a2e610901e3f070c59e895897416416c9a1`; 2 files; mergeable=true; 0 formal reviews.
- Exact-head push smoke on working SHA: run [48547962819](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48547962819) SUCCESS.
- Exact-head pull_request runs for working SHA: none returned; PR-event CI NOT VERIFIED.
- Ruleset #26550182 active on `refs/heads/Основной`: PR required, deletion and non-fast-forward prohibited, review-thread resolution required, 0 required approvals configured, no bypass actors. Formal independent review remains absent.
- Open Issue #239 remains a separate OAuth abuse / browser response-header qualification blocker.

## Cloudflare read-only inventory

Read-only inspection of the connected Cloudflare integration found:
- One account visible to the current connection.
- Browser Rendering session list: empty.
- Workers scripts list: empty.
- No browser session acquired; no quota consumed by this pass.
- Account plan, Browser Run free-tier eligibility, current usage, remaining quota and billing boundary were not exposed by these reads and remain NOT VERIFIED.

Do not infer that a visible Cloudflare account is on Workers Free or that an API token has Browser Rendering permissions. Do not create a session or deploy a Worker until the no-cost entitlement and permissions are confirmed without exposing credential values.

## Reuse First findings

### Vercel Labs Agent Browser v0.45.0 — REUSE

- License: Apache-2.0; exact v0.45.0 tag/release inspected.
- Pinned v0.45.0 documentation explicitly supports full remote CDP WebSocket URLs and authenticated CDP headers.
- The documented Cloudflare Browser Rendering example uses `--cdp wss://...` with `--cdp-headers '{"Authorization":"Bearer ..."}'`.
- This is a control-plane compatibility indication, not a live interoperability test.
- Security constraint: CDP is a privileged browser-control channel. A session endpoint and bearer token must never be exposed to page content, logs, artifacts, untrusted pull-request code, or another task.

### Cloudflare Browser Run / Browser Rendering — ADAPT candidate

- Official docs describe managed browser sessions, remote CDP connectivity from CI/CD or external environments, session management, Live View and recording.
- Cloudflare's published Workers Free allocation is 10 browser minutes/day and up to 3 concurrent browsers; the Free plan lists no overage price. Paid plan includes 10 hours/month before metered charges. The exact connected account plan and current remaining usage are NOT VERIFIED.
- Decision: ADAPT as a bounded remote browser provider for smoke tests and selected browser tasks, not as the general-purpose compute runtime or durable scheduler.
- Do not assume a daily 10-minute allowance can support long-running engineering tasks. Add hard admission and quota reservation/settlement; stop at the free limit and never fall back to paid usage.
- Do not assume provider-managed browser isolation proves the complete task boundary. The task runner, CDP gateway, session ownership, navigation/egress policy, downloads, artifacts, cookies, and audit still need qualification.

### GitHub-hosted runner + nested VM — DEFER

- GitHub states nested virtualization is technically possible but not officially supported and carries no stability/performance/compatibility guarantees.
- Keep the standard hosted runner for ordinary non-browser CI and task coordination; do not make Firecracker/Kata dependent on nested virtualization as the next critical-path assumption.

### gVisor — DEFER

- Existing reports do not establish a compatible gVisor runtime on this hosted runner. The new remote-browser candidate makes local Chromium sandbox debugging non-critical for the bounded browser-control use case. Revisit only if the platform needs a local browser runtime or arbitrary-code sandbox with stronger task-level isolation.

## Architecture decision

**Preferred candidate for bounded browser automation:** Agent Browser v0.45.0 attached to a Cloudflare Browser Run session over WSS/CDP, with a server-side authenticated session broker.

Proposed trust boundary (not implemented):
1. Owner-authorized Task Admission issues a task-bound, short-lived, single-use browser request.
2. A trusted broker/Worker acquires a browser session through the Cloudflare Browser binding or server-side API. Provider credentials remain in server-side secret storage.
3. The broker binds session ID to task ID, immutable target SHA, owner, allowed domains, expiry and quota reservation.
4. The worker/runner receives only a short-lived, narrowly scoped connection capability. Do not return a long-lived account API token to a task process.
5. Agent Browser connects using remote WSS/CDP. Keep CDP endpoint/headers out of command logs, environment dumps, snapshots and artifacts.
6. Enforce navigation policy and public-address protections at a trusted gateway/provider boundary; do not rely solely on Agent Browser's domain allowlist.
7. Close the browser session in a finally/reconciliation path; record provider session ID, task ID, timestamps, usage and artifact digests.
8. If account plan, remaining quota, token scope, gateway isolation or session cleanup cannot be proven, fail closed and leave browser task queued.

Open technical question: whether a Cloudflare Worker Browser binding can provide the required authenticated CDP WebSocket proxy for an external Agent Browser client without exposing a long-lived API token. This requires a narrow PoC and security review; do not invent a binding behavior or deploy speculative code.

## Tests and evidence

- Existing runner smoke: [48547962819](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48547962819), SUCCESS on exact working SHA.
- PR-event CI on that SHA: NOT VERIFIED (no runs returned).
- Cloudflare account read-only inventory: one account visible; zero Browser Rendering sessions; zero Worker scripts.
- Agent Browser v0.45.0 remote CDP contract: verified from tagged upstream documentation.
- Cloudflare Browser Run remote CDP and session management: verified from official docs.
- Live browser session, token permission, plan/quota, CDP handshake and task policy: NOT RUN.

## Sources

- Cloudflare Browser Run getting started: https://developers.cloudflare.com/browser-run/get-started/
- Cloudflare Browser Run CDP: https://developers.cloudflare.com/browser-run/cdp/
- Cloudflare Browser binding API: https://developers.cloudflare.com/browser-run/reference/browser-binding-api/
- Cloudflare Browser Run pricing: https://developers.cloudflare.com/changelog/post/2025-07-28-br-pricing/
- Cloudflare Browser Run limits FAQ: https://developers.cloudflare.com/browser-run/faq/
- Agent Browser v0.45.0 CDP mode: https://github.com/vercel-labs/agent-browser/blob/v0.45.0/docs/content/docs/cdp-mode.mdx
- Agent Browser v0.45.0 license: https://github.com/vercel-labs/agent-browser/blob/v0.45.0/LICENSE
- GitHub hosted runners and nested virtualization: https://docs.github.com/en/actions/concepts/runners/github-hosted-runners

## Metrics and boundaries

- Actual engineering time: NOT MEASURED.
- Code/workflow changes: 0.
- Runtime changes: 0.
- Browser sessions created: 0.
- Workers created/deployed: 0.
- Secrets read: 0.
- Quota consumed by this pass: 0.
- New defects: 0.
- Formal independent reviews: 0.
- Completion percentage: NOT REPORTED.
- Risks: plan/quota and token scope unknown; CDP bearer handling; no gateway/task binding; no live compatibility test; PR #246 stale base and unreviewed.
- No Gemini/Claude dispatch, no merge, no deployment, no production access, no paid fallback and no Contour B work.

## Next step

Pass 285: read-only qualification of Cloudflare Browser Run entitlement/usage and available Browser Rendering permissions without exposing token values; then design a disposable, no-secret CDP compatibility test with strict quota cap. If the account is not demonstrably on a no-overage free plan or the token boundary cannot be isolated, stop and retain local browser smoke as diagnostic only. Do not create a browser session until the entitlement check passes.

Canonical MediaHub OS map (reference only; Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
