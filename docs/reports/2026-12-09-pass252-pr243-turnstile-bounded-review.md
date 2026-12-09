# Pass 252 — PR #243 Turnstile gate bounded security review

Date: 2026-12-09
Scope: source-level review of PR #243 at immutable head `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`, stacked on PR #241 head `bc5b79274234cb9e7ff495cb5149519f9a617f5c`. This is an author-side bounded review, not an independent security approval.

## Target and evidence

- Canonical `Основной` base observed in the current documentation PR metadata: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`; unchanged by this pass.
- PR #243: OPEN / DRAFT / UNMERGED; head `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`; base branch `feat/pass235-worker-http-integration` at `bc5b79274234cb9e7ff495cb5149519f9a617f5c`.
- Exact-head Actions run `48102720733`, job `147606075621`: COMPLETED / SUCCESS. Steps include committed-lockfile install, production and full dependency audits, Cloudflare type generation, Workers runtime integration tests, contract tests, lint/typecheck and production build (no deploy).
- Formal PR review submissions: 0. Combined commit status contexts: 0. CI run success is evidence for the workflow only; it is not an independent approval.
- PR #244 docs branch head at audit start: `90f5a4abe3c8be1933124d123540bb5c67f5780f`; no pull_request workflow runs were returned for that SHA. Documentation CI: NOT VERIFIED.
- Active repository ruleset `26550182` selects only `refs/heads/Основной`; PR required, deletion/non-fast-forward restricted, review-thread resolution required, but required approving reviews = 0, CODEOWNERS review = false, bypass actors = none. Governance therefore does not enforce an independent approval.

## Bounded source review

Reviewed all 11 changed paths, focusing on `src/auth-policy.mjs`, `src/server.ts`, `src/security-headers.mjs`, AuthStore runtime tests, Worker HTTP tests, policy tests and Vitest runtime bindings.

Positive controls observed:
- OAuth start is POST-only; malformed/oversized form bodies are bounded and rejected.
- Siteverify uses a fixed Cloudflare endpoint, POST form encoding, a 5-second timeout, exact hostname/action checks and fail-closed handling for transport, HTTP, JSON and validation failures.
- Visitor IP is not sent to Siteverify; the existing trusted-edge identity/HMAC limiter remains a separate control.
- Challenge verification precedes token redemption, OAuth admission accounting and state allocation.
- Durable Object stores only SHA-256 token fingerprints, uses an atomic unique-key insertion, expiry cleanup and a bounded 50-entry ledger; concurrent replay tests assert exactly one acceptance in the local runtime test.
- CSP explicitly allows the Turnstile origin for script/frame/connect while retaining same-origin app assets/forms and frame-ancestors restrictions.
- Runtime tests cover invalid Siteverify result, replay, per-client/global limiter behavior, malformed method/body, headers and the authenticated same-origin WebSocket upgrade.

No P0/P1 source defect was established in this bounded pass. This is not a claim that the implementation is independently secure or production-qualified.

## Residual gates / risks

1. **Independent security review: NOT RUN.** The current PR has zero formal review submissions; an author-side audit cannot satisfy this gate.
2. **Live configuration and ingress: NOT VERIFIED.** Site key/secret are not configured; no hostname/widget binding, Cloudflare account entitlement or trusted ingress topology has been demonstrated.
3. **Hosted runtime: NOT VERIFIED.** Current Cloudflare inventory recorded in the working context reports zero standalone Worker scripts and zero Durable Object namespaces; account billing/subscription endpoints returned 403, so no-charge entitlement is not established.
4. **Browser/device E2E: NOT RUN.** Synthetic Workers tests do not prove the actual widget, mobile browser flow, hosted DO persistence/recovery or live GitHub OAuth.
5. **Abuse availability: residual.** Turnstile is an anti-automation gate, not a guarantee against distributed challenge solving or exhaustion. The bounded replay ledger can itself reject new tokens at capacity until an entry expires; this is fail-closed but remains an availability trade-off.
6. **Dispatch/executors/routing/quota/persistence: NOT QUALIFIED.** This PR does not establish a working cloud execution pool.

## Reuse First

- ADAPT Cloudflare Turnstile and its mandatory server-side Siteverify contract; avoid a custom challenge protocol.
- REUSE the existing Durable Object AuthStore and Cloudflare Workers runtime test harness.
- No new third-party runtime dependency introduced by this PR.
- Cloudflare contract: https://developers.cloudflare.com/turnstile/get-started/server-side-validation/

## Actions in this pass

Read-only GitHub source/PR/CI/ruleset review and documentation update only. No local test run, no secret access, no provider call, no Gemini/Claude dispatch, no Cloudflare mutation, no deployment, no merge and no production action.

## Disposition

- PR #243: CI VERIFIED at exact head; source-level author review completed; independent review NOT RUN; hosted qualification NOT VERIFIED.
- Contour A: NOT ACCEPTED.
- Contour B: BLOCKED / DEFERRED.
- Next: obtain an independent security review of PR #243 exact SHA; then prove no-charge account eligibility and complete protected preview/browser verification before considering any deployment. Keep all protected routes fail-closed.
