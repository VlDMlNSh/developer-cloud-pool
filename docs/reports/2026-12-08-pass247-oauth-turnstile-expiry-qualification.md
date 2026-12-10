# Pass 247 — deterministic OAuth and Turnstile expiry qualification (2026-12-08)

## Execution contract

- Contour: A only.
- Canonical target: `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Code target before change: PR #243 @ `a3dfee6c8eeaf334e91780caaf25fbcc6cb782bd`, stacked on PR #241 @ `bc5b79274234cb9e7ff495cb5149519f9a617f5c`.
- Working code branch: `feat/pass238-turnstile-oauth-gate-2026-12-08`.
- Scope: deterministic Workers-runtime tests for global OAuth-start budget exhaustion/recovery and Turnstile replay-ledger expiry/capacity recovery; minimal injectable clock seam for OAuth admission tests.
- Prohibited: secrets, live provider calls, GitHub dispatch, Cloudflare mutations, deployment, merge, production action, Contour B.

## Implementation

One atomic Git commit was added to the existing PR #243 branch:
- New HEAD: `90d80678088f59f302948d7dadff7876374a18c8`.
- Parent: `a3dfee6c8eeaf334e91780caaf25fbcc6cb782bd`.
- Changed files:
  - `cloudflare/jarvis-core/src/server.ts`
  - `cloudflare/jarvis-core/runtime-tests/auth-store.test.ts`

Changes:
1. `AuthStore.consumeOAuthStartAttempt(clientIp, now = Date.now())` now accepts an optional deterministic timestamp. Production callers still omit it and retain wall-clock behavior. Invalid non-safe-integer time fails closed through the existing invalid-state decision.
2. Added a Durable Object runtime test saturating the shared global budget using five distinct client identities (10 each), asserting a sixth legitimate identity is denied with scope `global`, then asserting admission recovers after the configured rolling window.
3. Added an exact-boundary test proving a Turnstile token fingerprint is rejected before expiry and can be redeemed after its expiry boundary.
4. Added a capacity test proving the 50-entry replay ledger rejects overflow, reports the expected retry delay, and reclaims capacity after expiry.

Static diff/read-back confirms the expected two-file change and no unrelated files. The new tests exercise the actual Durable Object runtime API, not source regexes.

## GitHub validation

- Documentation PR #244 remains OPEN/DRAFT/UNMERGED at latest docs HEAD `764aaf91f8b7f4790f919db5d0c84e8c899b7381`; exact-head pull_request runs 0; formal reviews 0; threads 0. Documentation CI NOT VERIFIED.

- PR #243 remains OPEN/DRAFT/UNMERGED, base PR #241 SHA `bc5b79274234cb9e7ff495cb5149519f9a617f5c`.
- New exact-head run: [Jarvis Cloud Core run 48101285899](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48101285899), terminal status `completed / success` on exact HEAD `90d80678088f59f302948d7dadff7876374a18c8`. Workers runtime: 2 files / 22 tests passed (AuthStore 9, Worker HTTP 13); Node tests: 41/41 passed; oxlint: 0 warnings / 0 errors; TypeScript check passed; Vite production build passed (no deploy). Exact-head CI VERIFIED.
- Combined commit statuses: 0 at query time.
- Formal reviews: 0; review threads: 0. Independent security review NOT RUN.
- PR #244 remains OPEN/DRAFT/UNMERGED at docs HEAD `b1b88c94a692fd2267af2368fd66e5d0beb73f2f`; exact-head pull_request runs: 0; reviews: 0; threads: 0.
- Canonical default ref independently read from GitHub: `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Active repository ruleset #26550182 applies to `refs/heads/Основной`: PR required, deletion/non-fast-forward prohibited, review-thread resolution required, required approving review count 0, no bypass actors. Do not infer an independent approval requirement from this ruleset.

## Cloudflare read-only inventory

Account identity used: `c3bdc38d5b8dd4a3525add3674f4536a`.
- Worker Scripts: 0.
- Durable Object namespaces: 0.
- D1 databases: 1 (`developer-cloud-pool-preview`).
- Subscription GET: 403; missing accepted permission `billing:read` or `billing:write`.
- Billing usage GET: 403; missing accepted permission `billing:read`.
- No Billing Write requested or used. Plan/subscription/free-tier entitlement NOT VERIFIED.
- No Cloudflare resources created, updated or deleted; no deployment.

## Reuse / technology decision

- REUSE Cloudflare Durable Objects SQLite storage and existing Vitest + `@cloudflare/vitest-plugin` runtime suite.
- BUILD only focused regression coverage for the open Issue #239 acceptance gaps; no new dependency.
- No technology change justified this pass.

## Tests and evidence

- Source/test read-back at exact new SHA: VERIFIED.
- Diff review: VERIFIED; two intended files only.
- GitHub Actions exact-head CI: VERIFIED SUCCESS, run 48101285899. Logs confirm 22/22 Workers runtime tests, 41/41 Node tests, lint/typecheck and production build success. Non-blocking log warnings: vendor/dependency sourcemap files missing and client JS chunk >500 kB.
- Local test execution: NOT RUN (no local checkout/runtime execution path in this session).
- Independent review: NOT RUN.
- Secrets read: 0. Provider/model calls: 0. Dispatches: 0. Billing/resource writes: 0. Deployments: 0. Merges: 0.

## Remaining blockers

- Exact-head CI run 48101285899 is green; inspect/retain logs and do not treat it as independent review or hosted qualification.
- Issue #239 remains OPEN until final exact-head evidence, browser/security-header/Agent transport qualification, hosted ingress verification and independent security review are complete.
- Hosted Cloudflare runtime is absent on the inspected account (zero Worker scripts and zero DO namespaces).
- Billing Read authorization remains missing.
- Gemini/Claude executors and account-separated quotas remain NOT VERIFIED.

## Disposition

- Code change: committed to PR #243 branch, not merged.
- Contour A: BLOCKED / NOT ACCEPTED.
- Contour B: BLOCKED.
- No dispatch, hosted D1 write, secret access, provider call, deployment, merge or production mutation.

## Next mission

1. Inspect run 48101285899 until terminal; repair any failure on the same bounded branch with exact-head rerun.
2. If green, request an independent security review on the immutable final SHA.
3. Extend Worker HTTP tests to exercise multi-identity global saturation through actual HTTP routes (if feasible without increasing runtime flakiness).
4. Resolve Cloudflare Billing Read and verify account plan; then continue protected preview qualification.
5. Keep Issue #239 OPEN until all acceptance criteria are evidenced.
