# Pass 261 — isolate local TLS proxy origin handling (2026-12-10)

## Target and scope

- Contour A only; Contour B remains blocked until Contour A is ACCEPTED.
- Target validation baseline: `5075988a953571e449c7e65a80b77f900579ae3f`.
- Working branch: `fix/pass261-e2e-proxy-origin-2026-12-10`.
- Current working HEAD at report creation: `8d7af37b72147c3aab13f95d76d7261f0eb5d86d`.
- Scope: test-only local browser harness, a source contract assertion, and branch-specific CI trigger. No production Worker, OAuth policy, Wrangler production config, security headers, or origin policy changes.

## Reconnaissance

- Cloud Pool canonical branch: `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- MediaHub OS canonical branch: `main` @ `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`.
- Cloud Pool PR #243 and #244 remain open drafts; no formal reviews observed.
- Issue #239 remains open.
- Active repository ruleset #26550182 targets `refs/heads/Основной`, requires PR, blocks deletion/non-fast-forward, and requires review-thread resolution; required approving review count is zero. Branch API reports `protected=false`; effective branch protection beyond ruleset is NOT VERIFIED (protection endpoint access unavailable).
- Canonical branch was not changed.

## Root cause and decision

Pass 260 evidence established that the local Agent WebSocket request reached the test-only Worker with internal `http:` URL while the browser Origin exactly matched configured `https://127.0.0.1:4173`. Production `getOAuthConfiguration` deliberately compares request URL origin with the configured HTTPS origin and failed closed.

Decision: correct the isolated E2E harness boundary, not production authorization. For `/agents/*` only, the harness reconstructs the Worker request URL using configured HTTPS origin only when all conditions match exactly: configured scheme is HTTPS, configured origin is canonical, request Origin equals configured origin, incoming URL host equals configured host, and Host header equals configured host. Any mismatch retains the original request and therefore fails closed. Production Worker code, Origin validation, and CSP remain unchanged.

## Reuse First

- REUSE: existing Cloudflare Workers/Vite local harness, existing Agents route, existing Agent Browser 0.45.0.
- No new package, provider, service, paid resource, or model route.
- This is an E2E adapter for a local TLS-termination boundary, not a production proxy trust feature.

## Changes

- `cloudflare/jarvis-core/e2e/browser-harness.ts`: reconstruct only the test-harness Agent request URL under exact HTTPS Origin + Host conditions.
- `cloudflare/jarvis-core/tests/auth-runtime-contract.test.mjs`: assert the strict adapter boundary and production-policy separation.
- `.github/workflows/jarvis-browser-e2e.yml`: scope the existing synthetic browser qualification workflow to this working branch.
- Commits: `8967198a56474e222a5a3ceca4bedcc45a8f48b5`, `faf8b5c79d9d996535e3fc8da0c4314d50baf904`, `8d7af37b72147c3aab13f95d76d7261f0eb5d86d`.

## Validation

Exact-head run: [48404768357](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48404768357), SHA `8d7af37b72147c3aab13f95d76d7261f0eb5d86d`.

Final exact-head result:
- Run [48404768357](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48404768357) completed SUCCESS on SHA `8d7af37b72147c3aab13f95d76d7261f0eb5d86d`.
- All steps PASS: dependency install, type generation, static/typecheck, Workers runtime tests, Node contract tests, production build, Agent Browser install/doctor, local HTTPS runtime setup, browser E2E, and evidence upload.
- Browser E2E step PASS verifies synthetic owner session, authenticated React shell, Agent transport reaches Connected before and after reload, mobile viewport 390x844 and desktop 1440x900, no horizontal overflow, and no live OAuth/Turnstile/model provider calls.
- Artifact [16335526212](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48404768357/artifacts/16335526212), digest `sha256:0d39749dd666063a09c789384ea6af5eafcabe3ca2f5b5a6c8fc8fa2ffc702cc`, 66,585 bytes, expires 2026-12-16.
- Commit comparison from target baseline confirms exactly 3 files changed: E2E workflow, test-only browser harness, and source contract test; 3 commits, 41 additions / 2 deletions. No production runtime files changed.
- This is local synthetic browser qualification only; it does not prove hosted deployment, live OAuth/Turnstile, production Agent transport, persistent hosted service, or Cloudflare account plan.

## Security and governance

- No production code or authorization policy modified.
- No secret values read or logged; harness diagnostics remain boolean-only.
- No real OAuth, Turnstile Siteverify, model/provider request, or chat message submitted.
- No Cloudflare account mutation, resource creation, deployment, merge, or production write.
- Gemini agents: NOT RUN; approved controller gates and four-account independence not qualified.
- Claude Code: NOT RUN; server 3 authorization/capabilities not revalidated in this pass.
- No independent security review yet.

## Metrics and status

- Runtime source changes: 0.
- Test harness / test / workflow files changed: 3.
- New dependencies: 0.
- CI pre-browser stages: all observed PASS.
- Browser E2E: NOT VERIFIED while run remains active.
- Factual engineering time: not measured by this interface; no hours claimed.
- Queue latency, task throughput, recovery time, and cost/task: NOT MEASURED.
- Pass 261 implementation: SUCCEEDED; exact-head browser qualification: RUNNING.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.

## Next

Read run 48404768357 to terminal state and inspect the artifact. If the Agent WebSocket reaches Connected before/after reload and mobile/desktop checks pass, record the evidence and still require independent review. If it fails, diagnose from safe harness metadata only. Do not merge or deploy.


## Final exact-head qualification addendum (2026-12-10)

- Run [48404768357](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48404768357) completed `SUCCESS` on `8d7af37b72147c3aab13f95d76d7261f0eb5d86d`.
- Every job step passed, including pinned Agent Browser installation, isolated HTTPS setup, browser E2E, and evidence upload.
- Browser assertions passed for the synthetic authenticated React shell; Agent transport reached `Connected` before and after reload; mobile viewport 390x844 and desktop 1440x900 had no horizontal overflow; no live OAuth, Turnstile Siteverify, or model-provider calls were made.
- Artifact [16335526212](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48404768357/artifacts/16335526212), 66,585 bytes, digest `sha256:0d39749dd666063a09c789384ea6af5eafcabe3ca2f5b5a6c8fc8fa2ffc702cc`.
- Compare baseline `5075988a953571e449c7e65a80b77f900579ae3f` to final head confirms 3 commits and exactly 3 changed files: E2E workflow, test-only browser harness, and contract test. No production runtime source changed.
- Qualification is `VERIFIED` for the isolated local synthetic browser harness only. Hosted deployment, real OAuth/Turnstile, production Agent transport, persistent service, independent security review, and account-specific free-tier status remain `NOT VERIFIED`.
- Contour A remains `BLOCKED / NOT ACCEPTED`; Contour B remains `BLOCKED`. No merge or deployment.
