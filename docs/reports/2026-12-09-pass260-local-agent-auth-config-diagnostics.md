# Pass 260 — local Agent authentication configuration diagnostics (2026-12-09)

## Target and scope

- Contour A only. Contour B prohibited until Contour A ACCEPTED.
- Target before pass: validation branch SHA `7a02b70fc68a5f05ffae02375e6d97b2e178b76a`.
- Bounded scope: add metadata-only diagnostics in the test-only local browser harness to identify which non-secret prerequisite causes `AUTHENTICATION_NOT_CONFIGURED` on Agent requests.
- No production runtime source, Wrangler production config, auth policy, Origin/CSP, secrets, remote bindings, or deployment changes.

## Reuse First

- Reused the existing Cloudflare Workers local harness, Cloudflare Agents route, and pinned Agent Browser 0.45.0.
- No new dependency or service introduced.

## Change

- Commit [5075988a953571e449c7e65a80b77f900579ae3f](https://github.com/VlDMlNSh/developer-cloud-pool/commit/5075988a953571e449c7e65a80b77f900579ae3f).
- Only `cloudflare/jarvis-core/e2e/browser-harness.ts` changed.
- Added boolean-only log fields: request protocol, exact Origin/configured-origin equality, presence of PUBLIC_ORIGIN, OAuth client ID and client secret, validity of allowed owner ID, and presence of AUTH_STORE/ASSETS bindings; retains method/path/status and safe error code.
- No configuration values, credentials, cookies, tokens, body content, or personal data are logged.

## Validation

- Exact-head run [48402806650](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48402806650), target SHA `5075988a953571e449c7e65a80b77f900579ae3f).
- At last observation: dependency install PASS; generated binding types PASS; static/typecheck PASS; Workers runtime tests PASS; Node contract tests PASS; production build PASS; pinned Agent Browser install IN_PROGRESS; isolated HTTPS harness and browser E2E NOT RUN yet.
- Overall exact-head run remains IN_PROGRESS; diagnostic result NOT VERIFIED until artifact/logs are available.
- No local tests in this environment.

## Governance and boundaries

- Canonical `Основной` HEAD: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`; unchanged. MediaHub OS `main`: `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`; unchanged.
- No merge, deploy, production write, secret read, provider call, Gemini/Claude dispatch, or Cloudflare resource mutation.
- Active ruleset #26550182 requires PR and review-thread resolution. Direct branch-protection endpoint was 403; additional branch protection details NOT VERIFIED.
- PR #243/#244 remain open drafts; no merge.
- Existing authentication, owner session, Origin and CSP controls preserved.

## Status and next step

- Pass 260 diagnostic instrumentation commit: SUCCEEDED.
- Exact-head CI: RUNNING; browser diagnostic: NOT VERIFIED.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.
- Next: inspect run 48402806650. Read only boolean diagnostic metadata and error code. Identify which prerequisite is false; correct only the test harness configuration if evidence isolates it. Then re-run Agent connection, reload/reconnect, mobile and desktop checks. No merge/deploy.


## Final exact-head result — run 48402806650

- Run [48402806650](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48402806650) completed FAILED on exact SHA `5075988a953571e449c7e65a80b77f900579ae3f`.
- All pre-browser checks PASS: dependency install, type generation, static/typecheck, Workers runtime, Node contracts, production build, Agent Browser install, and isolated HTTPS harness preparation.
- Browser E2E reached the authenticated shell and Agent connection check; WebSocket still failed.
- Artifact [16334910494](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48402806650/artifacts/16334910494), SHA-256 `e01fc2cc22ac2df965c8efb6388cd9c648a25691268e58cfa5a35f94071d3574`.
- Diagnostic evidence is decisive: all required configuration-presence booleans are true; AUTH_STORE and ASSETS bindings are present; browser Origin exactly matches configured HTTPS origin. The failing Agent route arrives at the local Worker with URL protocol `http:`, while the Origin header is `https://127.0.0.1:4173`. This is the only material mismatch observed. Worker `getOAuthConfiguration` currently compares `new URL(request.url).origin` directly to configured HTTPS origin, so it rejects the Vite/Workers local proxy's HTTP-internal request before Agent routing.
- History GETs arrive with protocol `https:` and return 200; the Agent WebSocket handshake arrives with protocol `http:` and returns 503 `AUTHENTICATION_NOT_CONFIGURED`. This isolates the fault to URL-origin derivation for the local TLS-terminating proxy, not missing secrets, bindings, OAuth config, or owner session.
- Next bounded fix should derive the trusted external origin from an exact HTTPS Origin header when the internal request URL is HTTP, and require exact host equality with configured origin; retain direct HTTPS URL validation when no Origin header exists. Add unit/contract tests for exact allowed HTTPS Origin + same host, rejected mismatched Origin, rejected mismatched host, and ordinary HTTPS no-Origin history GET. Keep `isTrustedAgentRequest` exact-Origin gate and CSP unchanged. Review carefully before modifying runtime policy.
- Cloudflare documentation notes that Vite plugin local dev uses Vite server options and local runtime/proxy behavior; see [Workers configuration](https://developers.cloudflare.com/workers/wrangler/configuration/) and [local development](https://developers.cloudflare.com/workers/local-development/).
