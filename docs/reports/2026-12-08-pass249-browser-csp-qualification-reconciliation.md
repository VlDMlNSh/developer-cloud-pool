# Pass 249 — browser/CSP qualification reconciliation (2026-12-08)

## Target and scope
- Documentation target branch: `docs/pass239-cloudflare-hosted-readiness-2026-12-08` at pre-pass HEAD `3cb7764997b964750e3e1a0c9a7b206c4f30cd30`.
- Code evidence target: PR #243 exact HEAD `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`.
- Browser workflow candidate: PR #237 exact HEAD `c66f49786f238ad7e5fc71881580367bda2f4469`.
- Scope: read-only reconcile of current refs/PR/CI/governance and static browser security/build pipeline evidence. No source code or runtime configuration changes.

## Reuse First
- REUSE existing Cloudflare Agents SDK `routeAgentRequest`, existing `ChatAgent` Durable Object, `@cloudflare/vitest-plugin` and Vitest/workerd runtime tests.
- REUSE the existing PR #237 agent-browser 0.45.0 + Chrome for Testing GitHub-hosted runner proposal; it is a separate ephemeral browser worker, not a persistent browser host.
- No new dependency introduced. No Playwright/Puppeteer adoption: current package already has a browser CLI path under review and browser validation is not yet executed against Jarvis.

## Fresh GitHub state
- Repository default branch `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- PR #243: OPEN / DRAFT / UNMERGED; head `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`; base PR #241 head `bc5b79274234cb9e7ff495cb5149519f9a617f5c`; formal reviews 0; combined commit statuses 0.
- PR #243 exact-head Actions run [48102720733](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48102720733): COMPLETED / SUCCESS. Job steps show dependency install/audits, binding type generation, Workers runtime tests, contract tests, lint/typecheck and production build. Previous run log evidence records 23/23 Workers runtime tests and 41/41 Node tests. Build is not a deployment.
- PR #244: OPEN / DRAFT / UNMERGED; docs head before this pass `3cb7764997b964750e3e1a0c9a7b206c4f30cd30`; exact-head pull_request workflow runs 0; formal reviews 0; combined statuses 0. Documentation CI/review NOT VERIFIED.
- PR #237: OPEN / DRAFT / UNMERGED; head `c66f49786f238ad7e5fc71881580367bda2f4469`; formal reviews 0. Exact-head runs [47708527186](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47708527186) and [47708527128](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47708527128) are both COMPLETED / SUCCESS, but the latter's job steps only validate workflow YAML/security contracts and dispatch-disabled invariants. Hosted agent-browser installation, doctor, navigation and artifact capture remain explicitly pending; browser execution is NOT RUN.
- Issue #239 remains OPEN. Its acceptance criteria require browser response-header/CSP checks against built assets and Agent transport, plus independent review on final immutable SHA.
- Active ruleset #26550182 applies to canonical `Основной`: PR required, deletion/non-fast-forward blocked, review-thread resolution required, approving review count 0, no bypass actors. It does not enforce an independent approval or required CI checks.

## Static browser/CSP findings
- `src/security-headers.mjs` defines default-src self, base-uri self, object-src none, frame-ancestors none, form-action self, Turnstile-only script/frame/connect allowances, self-only styles, and a configured-origin WSS connect source. It adds nosniff, X-Frame-Options DENY, Referrer-Policy, restrictive Permissions-Policy and HSTS only for a valid HTTPS configured origin.
- WebSocket 101 responses are deliberately returned unchanged. The document's CSP permits the configured WSS origin; however, no real browser handshake, CSP console inspection, built-asset load, reconnect or mobile/desktop session test has been executed.
- `index.html` is a Vite entrypoint mounting `/src/client.tsx`; CSP is applied by Worker response headers, not by an HTML meta policy. This is compatible with the intended response-header design but still requires browser verification on the built output and deployed origin.
- PR #243's test asserts response headers and a positive authenticated same-origin Workerd WebSocket upgrade. That proves a simulated Workers-runtime handshake only, not a browser-originated handshake or hosted ingress.
- The CI workflow's final step is `npm run build`; there is no deploy step. Exact-head CI therefore proves build/test completion, not availability of the UI.

## DoD / disposition
- Static source review: VERIFIED for the specific files read at PR #243 HEAD.
- Workerd authenticated same-origin WebSocket integration: VERIFIED by exact-head CI evidence.
- Build and tests: VERIFIED by exact-head GitHub Actions run; local tests NOT RUN.
- Browser E2E, built-artifact browser CSP, reconnect, phone/desktop viewport, hosted ingress: NOT RUN / NOT VERIFIED.
- Independent security/provenance review: NOT RUN (PR #243 and #237 have zero formal reviews).
- Cloudflare hosted Worker/DO and account free-tier/billing entitlement: remain NOT VERIFIED from prior GET-only inventory (Worker Scripts 0, DO namespaces 0; Billing Read unavailable).
- No secrets read, provider/model calls, agent dispatches, Cloudflare writes, resource mutations, deployment, merge, production changes or Contour B work.
- Readiness estimate carried forward: 25/100 (engineering estimate, not measured KPI); no recalculation or day-over-day delta.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.

## Next bounded step
Qualify PR #237's hosted browser runner on its own exact head first, then adapt it to a controlled built Jarvis artifact/browser smoke (same-origin CSP, login page and Agent WebSocket) without credentials. Preserve ephemeral profile, no secrets, read-only permissions and artifact sanitization. In parallel, obtain independent security review on the immutable PR #243 stack and resolve Billing Read-only authorization before any preview resource creation.


## Pass 250 correction — hosted Agent Browser execution evidence (2026-12-08)

The Pass 249 narrative incorrectly classified PR #237's hosted browser run as NOT RUN. This addendum supersedes that specific statement.

- PR #237 exact head remains `c66f49786f238ad7e5fc71881580367bda2f4469`.
- Hosted run [47708527128](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47708527128), job `browser-smoke` (job ID `146268558143`): COMPLETED / SUCCESS.
- Job logs confirm Node 22, pinned `agent-browser 0.45.0`, Chrome for Testing `158.0.8127.107`, successful `agent-browser doctor`, HTTPS navigation to `https://agent-browser.dev/`, accessibility snapshot creation and artifact upload.
- Artifact ID `16012770872`; SHA-256 `9e4d09ef3a7cf6b79baa64c22a213e60c85cdbdec755a465095a498029ddb96a`; [artifact URL](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47708527128/artifacts/16012770872).
- This proves an ephemeral GitHub-hosted browser runner works for a public external site. It does NOT prove Jarvis UI, Jarvis built assets, CSP compatibility, authentication, same-origin Agent WebSocket, reconnect, mobile/desktop layout, or persistent Cloud Pool execution.
- Correct disposition: Agent Browser runner smoke = VERIFIED; Jarvis browser E2E = NOT RUN / NOT VERIFIED.
- Run log includes a non-blocking GitHub Actions warning that several pinned actions target Node.js 20 while the runner forced Node.js 24. Track action-runtime compatibility before relying on this workflow long term.
- No secrets, authenticated profile, form submission, model/provider call, Cloudflare write, deployment or merge.

