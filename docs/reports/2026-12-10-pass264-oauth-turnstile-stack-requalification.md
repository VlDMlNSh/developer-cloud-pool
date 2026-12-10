# Pass 264 — Contour A OAuth/Turnstile security stack requalification (2026-12-10)

## Scope and target

Bounded read-only review of the current Contour A remediation stack for Issue #239. No code, workflow, secret, Cloudflare resource, account setting, deployment or production state was changed.

- Canonical Cloud Pool branch `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Candidate stack:
  - PR #236 head `c58131a5816cda78bb49a8f8dad090f8394464c8`, base canonical.
  - PR #240 head `7522ca20745d35d406827ea600e16083ed96ab68`, base PR #236 head.
  - PR #241 head `bc5b79274234cb9e7ff495cb5149519f9a617f5c`, base PR #240 head.
  - PR #243 head `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`, base PR #241 head.
- Target of this review: PR #243 exact head `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`.
- PRs #236/#240/#241/#243 are OPEN/DRAFT. None merged. The chain is stacked and must be qualified as one ordered candidate, not as four independently deployable features.

## Reuse First

- ADAPT Cloudflare Turnstile with its official server-side Siteverify endpoint; the code adds no new runtime dependency.
- REUSE the existing Cloudflare Durable Object SQLite store for atomic one-use token fingerprints and existing rolling OAuth limits.
- No custom CAPTCHA/challenge service and no paid anti-abuse service selected.
- The challenge is a friction/automation control, not a guarantee against distributed denial of service.

## Static security review

Reviewed exact PR #243 source blobs:
- `src/server.ts`: `4876928550155d1d1f7e0f4bc44401f1469b9b39`
- `src/auth-policy.mjs`: fetched from the exact branch; Siteverify uses fixed HTTPS endpoint, POST form body, 5s timeout, exact success/hostname/action checks and fail-closed behavior.
- `src/security-headers.mjs`: `72fcdb32d1b0ee81cfb9ba6c07865cd4c2bc501e`
- `tests/turnstile-policy.test.mjs`: `b833ba29ab8e12c195f2ec9cc7f363e13cb1e639`
- `runtime-tests/worker-http.test.ts`: `a641c529d509a703aab4c302021376a5829f52e6`
- `runtime-tests/auth-store.test.ts`: `bcf4220dd986a3d10f9360f6487b60fb59f71023`
- `tests/security-headers.test.mjs`: `260e84a425247ccbd88d0240bfa24318bdf5fc9a`
- `index.html`: `13995531dc84575b1cbb743e82232ac8ed85b290`
- `vite.config.ts`: `c0ef575dd563b34ec1bc50a6929bd252d9955194`

### Positive source observations

1. OAuth start is POST-only. The login page is returned only when the Turnstile site key and secret binding are configured; missing config fails closed.
2. The Worker accepts only the trusted Cloudflare client identity header and rejects missing/untrusted identity. Caller-controlled `X-Forwarded-For` is not used.
3. Turnstile token parsing is bounded; Siteverify uses a fixed URL, 5-second timeout and validates `success=true`, exact configured hostname and action `oauth_start`. No visitor IP is sent to Siteverify.
4. A SHA-256 token fingerprint is redeemed in the Durable Object before OAuth-start quota and OAuth-state allocation. The ledger is capped at 50 records and expires records after the configured five-minute window; raw challenge tokens are not stored.
5. The existing per-client (10/10-minute) and global (50/10-minute) limits remain. The global-limit runtime test exercises five distinct clients filling 50 entries, owner denial, and recovery after expiry.
6. CSP denies framing, object loads and non-same-origin application resources while allowing Turnstile and the configured same-origin WebSocket. HSTS is applied only for an exact configured HTTPS origin. Upgrade status 101 is returned unchanged.
7. Worker runtime tests exercise owner login, failed Siteverify, replay rejection, per-client throttling, trusted-header rejection, same-origin authenticated WebSocket, cross-origin rejection, logout CSRF, unsupported methods and response headers.

### Remaining qualification gaps

- **Independent review NOT VERIFIED:** PR #243 has zero formal reviews and zero inline review threads. PR #241 and #240 also have zero formal reviews. PR #236 has one COMMENTED review by the repository owner, not independent approval.
- **Hosted topology NOT VERIFIED:** the code trusts Cloudflare's ingress header, but no live deployed Worker ingress is qualified. The source/test harness does not prove that every production path is Cloudflare-controlled.
- **Live owner OAuth NOT RUN:** no Turnstile widget/site key/secret or GitHub OAuth credentials were configured or tested. No live owner login was attempted.
- **Built-output CSP qualification incomplete:** current tests validate policy directives and a synthetic Workers asset response; the checked-in Vite HTML references a same-origin module entry and the React client imports a same-origin stylesheet, but no exact built `dist` artifact was inspected in this review to prove every generated asset/runtime request is compatible with the deployed CSP.
- **Global availability remains bounded:** five identities with valid challenge completions can fill the global 50-attempt budget and temporarily deny another identity. The test documents the denial and expiry recovery; it does not prove an owner-priority bypass or DDoS immunity. Do not add an unauthenticated owner bypass without a separate security design.
- **Hosted Durable Object persistence/restart, actual Turnstile replay semantics, browser UI on phone/desktop, and Agent WebSocket behavior in the deployed zone remain NOT VERIFIED.**

No source-level critical bypass was established by this bounded review. This is not a formal security sign-off and must not be represented as one.

## Exact-head CI evidence

All four stack heads have an exact matching successful `Jarvis Cloud Core` workflow execution and matching `verify` check-run:

| PR | SHA | Workflow run | Result |
|---|---|---:|---|
| #236 | `c58131a5816cda78bb49a8f8dad090f8394464c8` | 47867725627 | SUCCESS |
| #240 | `7522ca20745d35d406827ea600e16083ed96ab68` | 48002508009 | SUCCESS |
| #241 | `bc5b79274234cb9e7ff495cb5149519f9a617f5c` | 48004811736 | SUCCESS |
| #243 | `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23` | 48102720733 | SUCCESS |

PR #236 additionally has Pool Contract Validation run 47867725636 SUCCESS. PR #243's run 48102720733 includes successful steps for committed dependency install, production and complete runtime-test dependency audits, Wrangler type generation, Workers runtime integration tests, contract tests, lint/typecheck and production build (no deploy). This evidence is for the stated immutable heads only; no hosted qualification is implied.

Combined commit status endpoint returned `pending` with zero legacy statuses; the matching Check Runs endpoint returned a completed successful `verify` check. Do not misread the empty legacy status list as a failed workflow or infer other required contexts.

## Governance

- Active repository ruleset: ID `26550182`, name `Основной — verified`, enforcement `active`, selector `refs/heads/Основной`.
- Rules: PR required; zero required approving reviews; stale reviews dismissed on push; review-thread resolution required; deletion and non-fast-forward prohibited; no bypass actors.
- Branch API reports `protected=false`; the active ruleset endpoint is the authoritative evidence observed here. This does not establish branch protection beyond the returned ruleset.
- PR #243 remains OPEN/DRAFT and mergeable=true; mergeability is not acceptance.
- No Gemini controller dispatch, no Claude/server-3 session, no provider/model call, no secret-presence read, no merge and no deployment.

## Metrics

- Exact stack heads inspected: 4.
- Exact matching successful Jarvis Cloud Core runs: 4.
- Formal independent approvals in stack: 0.
- Code changes made by this pass: 0.
- Secrets read: 0.
- Deployments/resources created: 0.
- Provider calls made by this pass: 0.
- Actual engineering time: not instrumented; no elapsed-time claim.
- CI status: source stack checks SUCCESS; current documentation commit CI must be checked separately.
- Defects newly confirmed: no source-level critical bypass established; qualification gaps above remain open.

## Decision and next bounded step

- PR #243 implementation and its exact-head CI: **VERIFIED** for the tested synthetic/local-workerd contract only.
- Independent security qualification: **NOT VERIFIED**.
- Hosted ingress/Turnstile/OAuth/browser qualification: **NOT RUN / NOT VERIFIED**.
- Issue #239: **OPEN**.
- Contour A: **BLOCKED / NOT ACCEPTED**.
- Contour B: **BLOCKED**.

Next step: prepare a narrowly scoped qualification task for an independent reviewer against exact final stack SHA `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`, including the built-output CSP gap and the residual global-quota availability behavior. Keep all PRs Draft and do not configure credentials or deploy until that review and the hosted preview gates pass.
