# Pass 237 — OAuth distributed-abuse mitigation design (2026-12-08)

## Decision

**Disposition: design qualified for implementation planning; runtime remediation NOT IMPLEMENTED.** The current OAuth-start limiter remains vulnerable to distributed exhaustion. Do not remove or relax the Durable Object's bounded global/per-client limits.

## Frozen repository state

- Cloud Pool canonical `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- PR #236: OPEN / DRAFT / UNMERGED, HEAD `c58131a5816cda78bb49a8f8dad090f8394464c8`.
- PR #240: OPEN / DRAFT / UNMERGED, HEAD `7522ca20745d35d406827ea600e16083ed96ab68`.
- PR #241: OPEN / DRAFT / UNMERGED, HEAD `bc5b79274234cb9e7ff495cb5149519f9a617f5c`; base `7522ca20745d35d406827ea600e16083ed96ab68`.
- PR #241 exact-head CI run [48004811736](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48004811736) remains SUCCESS; no rerun in Pass 237.
- PR #241 formal review records: 0.
- Issue #239 remains OPEN.
- This pass is documentation/design only; no code or production state changed.

## Reuse First

| Candidate | Reuse/adapt/build | Finding |
|---|---|---|
| Cloudflare Turnstile | REUSE | First-party bot mitigation with client widget and mandatory server-side Siteverify. Siteverify tokens are up to 2,048 chars, expire after 300 seconds, and are intended for single use. Validate `success`, expected `action`, and exact allowed `hostname`; fail closed before allocating OAuth state. No new dependency is required; browser widget can load from Cloudflare and Worker can use native `fetch`. |
| Cloudflare WAF rate-limiting | REUSE as supplementary control only | Official availability docs show Free plan has one rate-limit rule, only Path/Verified Bot expression fields, IP counting, 10-second period and 10-second mitigation. This is a per-IP edge speed bump, not a distributed/global fairness mechanism; it cannot by itself resolve F-01. |
| Custom bot/challenge service | DO NOT BUILD | Duplicates Turnstile and creates additional operational/secrets surface without evidence of need. |

Sources:
- [Turnstile server-side validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) — mandatory server verification; 300-second expiry; single-use semantics.
- [Turnstile overview](https://developers.cloudflare.com/turnstile/get-started/) — independent service; sitekey is public, secret key stays server-side.
- [Cloudflare WAF availability](https://developers.cloudflare.com/waf/) and [rate-limit plan matrix](https://developers.cloudflare.com/waf/rate-limiting-rules/) — Free plan limits.

## Proposed request flow

1. Serve the existing owner sign-in surface with a Managed Turnstile widget (no invisible-mode privacy assumption; review privacy requirements if that mode is later proposed).
2. Change OAuth initiation to a same-origin POST endpoint (proposed `POST /auth/github/start`) carrying the Turnstile token. A GET-only legacy route must not remain as a bypass.
3. Before allocating an OAuth state row or consuming the global state budget, validate the token server-side using Siteverify with a short timeout and bounded request size. Do not log token or secret.
4. Require `success === true`, exact expected `action` (e.g. `oauth_start`), and hostname membership in an explicit environment allowlist. Reject missing, malformed, expired, replayed, wrong-action, wrong-host, network-error and non-2xx responses.
5. Keep existing per-client/global Durable Object limits and outstanding-state cap as final resource guards. Turnstile is not a replacement for bounded storage or rate limits.
6. Only after successful verification, create OAuth state/PKCE transaction and issue the existing fixed-redirect flow.
7. Use separate Turnstile widgets/keys for test/preview/production. Store secret only as Worker secret; sitekey is public configuration. No credentials in source, docs, CI logs or browser assets.

## Important implementation caveats

- The current OAuth initiation is a redirect-oriented route; converting it safely requires reviewing the actual client HTML/JS and form navigation. Do not append the token to a URL/query string.
- The client must submit a fresh token within five minutes and obtain a fresh token on retry.
- Siteverify's single-use behavior is not a substitute for application-level idempotency; its global replay detection has a convergence window. OAuth state creation must still be atomic and single-use in the Durable Object.
- Use an explicit allowlist of hostnames and expected action; do not accept caller-selected host/action.
- A Siteverify outage must fail closed for state allocation, but the UI should show a retryable generic error and not expose provider diagnostics.
- The Turnstile check must execute before the state store allocates a row; otherwise F-01 remains.
- Add a short-lived bounded pre-auth request guard to protect Siteverify itself from request floods, without introducing a global shared lockout that denies the owner.
- Ensure all deployed hostnames have a valid widget configuration; preview and production must not share secrets.
- Verify CSP permits only the documented Turnstile script/frame/connect origins, with no broad `unsafe-inline` expansion.

## Verification plan / Definition of Done

- Unit tests for Siteverify success, false success, malformed JSON, HTTP error, timeout, oversized token, wrong action, wrong hostname, missing token and replay response.
- Worker runtime integration tests prove no OAuth state allocation and no global budget consumption for invalid/missing/failed challenge.
- Multi-identity test: simulate five independent source identities attempting to exhaust the prior global budget; verify challenge enforcement prevents unauthenticated state creation while a valid owner can still start OAuth.
- Rolling-window recovery test remains for the existing Durable Object cap.
- Test no GET/alternate route bypass exists; exact Origin and method checks are enforced.
- Use Cloudflare's documented test keys only in CI, with synthetic bindings and mocked Siteverify; no real secret or external call in CI.
- Browser E2E on built assets: widget loads under CSP, keyboard/mobile operation works, successful challenge POSTs, retry refreshes token, no token appears in URL/history/logs.
- Exact-head CI, independent security/provenance review and deployment topology verification are mandatory before qualification.

## Cloud account / deployment discovery

- Cloudflare authenticated profile was confirmed, but read-only `GET /zones` returned `total_count: 0`; no zone is currently visible to this connection.
- SentinelX saved integration inventory returned zero integrations. No integration credentials or secret values were accessed.
- Therefore current public ingress, Worker route, Turnstile widget ownership, hostname allowlist, zone WAF configuration and deployed secret binding are **NOT VERIFIED**.
- No Cloudflare resources were created or changed. No deployment, secret read, provider call, Gemini dispatch, merge or production mutation occurred.

## Metrics

- Source files changed: 0.
- Tests executed: 0.
- New CI runs: 0.
- Prior exact-head CI evidence: 1 SUCCESS (run 48004811736, PR #241 HEAD).
- Independent reviews: 0.
- Cloudflare zones visible: 0.
- SentinelX integrations: 0.
- Secrets read: 0.
- Actual engineering elapsed time: NOT MEASURED.

## Disposition

F-01 remains OPEN and blocks security qualification. PRs #236/#240/#241 remain Draft. Issue #239 remains OPEN. This report is a design decision, not a mitigation or acceptance claim.

**Contour A: NOT ACCEPTED. Contour B: BLOCKED.**

Next: obtain a supported, authorized way to configure the correct Turnstile widget/Worker secret for the real Jarvis hostname, then implement the POST flow and offline Siteverify contract tests on a new code branch. Do not deploy until the exact-host browser and ingress gates pass.
