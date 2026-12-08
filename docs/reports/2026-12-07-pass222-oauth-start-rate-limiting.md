# Pass 222 — trusted edge identity and OAuth-start rate limiting

Date: 2026-12-07  
Status: **SUCCEEDED / VERIFIED by exact-head CI for the implementation and documentation change. OAuth/DO hosted behavior NOT VERIFIED. Contour A NOT ACCEPTED.**

## Immutable target and scope

- Canonical Cloud Pool base: `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Implementation PR: [#236](https://github.com/VlDMlNSh/developer-cloud-pool/pull/236), OPEN / DRAFT / UNMERGED.
- Working branch: `docs/pass214-cloud-pool-runtime-secrets-audit-2026-12-07`.
- Target head at Pass start: `b77841029becd8c8c10e11f60652ddfbe3556a6c`.
- Final code + README head: `0074e2a85df7698892b00003a68f129367ca2aef`.
- Canonical base is unchanged.
- Scope: add trusted Cloudflare edge-client identity validation, strict per-client and global OAuth-start throttling in the existing AuthStore Durable Object, deterministic policy tests, and operator documentation.
- Excluded: live OAuth configuration, hosted deployment, provider/model requests, secrets, agent dispatch, merge, production mutation, resource creation and Contour B.

## Reuse First and technology decision

- **REUSE:** existing single-owner `AuthStore` Durable Object, its SQLite storage and alarm lifecycle; Cloudflare Workers Web Crypto; Node.js-compatible `node:net.isIP`; existing npm/CI toolchain.
- **BUILD:** a small pure policy module for edge IP validation and rolling-window decisions, plus a bounded SQLite event ledger in the existing DO. This avoids introducing a second counter service or new npm dependency.
- **REJECT for this invariant:** Cloudflare Workers Rate Limiting binding. Cloudflare documents it as local to a Cloudflare location and eventually consistent; that is useful for coarse edge protection but does not establish one strict global counter for this single-owner OAuth gate. See the [Workers Rate Limiting API guidance](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).
- The existing AuthStore DO is the serialization point for strict global admission. It is not a general-purpose high-throughput rate-limit service and is bounded here to a 50-event active window.

## Implemented behavior

1. **Trusted client identity**
   - Read only `CF-Connecting-IP` from the direct incoming Cloudflare-routed request.
   - Validate that it is one canonical IP address; reject empty, malformed, control-byte, comma-separated and multi-valued values.
   - Normalize IPv6 textual representations so equivalent addresses map to the same client identity.
   - Do not fall back to `X-Forwarded-For`, `X-Real-IP` or caller-supplied proxy headers.
   - Missing or invalid edge identity returns 503 `CLIENT_IDENTITY_UNAVAILABLE` (fail closed).

2. **Rolling rate limits**
   - Maximum 10 OAuth-start attempts per client IP in a rolling 10-minute window.
   - Maximum 50 OAuth-start attempts globally in the same rolling window.
   - Denied attempts return 429 `OAUTH_START_RATE_LIMITED` with `Retry-After`.
   - The global 50-event cap also bounds the active rate-event table and preserves the existing 50 pending OAuth state capacity ceiling.

3. **Privacy-preserving event ledger**
   - A random 256-bit HMAC key is generated inside the existing AuthStore DO and stored in its internal storage.
   - The DO computes HMAC-SHA-256 of the client IP; only the pseudonymous client digest and event timestamp are written into the SQLite `oauth_start_events` table.
   - The raw IP is transiently passed to the DO method; it is not written to SQLite or application logs.
   - No UTC-day prefix is used in the HMAC input, so an address cannot obtain a second rolling allowance at midnight.
   - Expired rows are deleted during attempts and by a DO alarm scheduled for the earliest active event expiry. The table is bounded by the global limit.

4. **No account/resource expansion**
   - No new Worker, Durable Object class/namespace, Cloudflare resource, npm dependency or lockfile change.
   - No new GitHub secret or provider credential.
   - The existing AuthStore schema is extended additively; hosted migration/DO execution has not yet been verified.

## Test-first evidence

- The first test-only commit was `27d300c9cd4f4c0ec03e605d32246bee660be0a2`.
- [Jarvis Cloud Core run 47774464418](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47774464418), job `146478312258`, intentionally showed the new 8 assertions failing because the required policy exports did not yet exist; all 23 pre-existing tests passed (31 total, 23 pass, 8 fail). This was the RED phase, not an unrelated regression.
- Follow-up IPv6/control-byte edge fixtures were added before the final implementation; their transient workflow attempt was cancelled by subsequent commits. The final complete suite below validates all 33 tests on the final code SHA.

## Exact-head CI evidence

Final immutable PR #236 head: `0074e2a85df7698892b00003a68f129367ca2aef`.

- [Jarvis Cloud Core run 47775415098](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47775415098), job `146481398358`: **SUCCESS**.
  - `npm ci`: completed.
  - Full dependency audit: 0 vulnerabilities.
  - Production dependency audit: 0 vulnerabilities.
  - Wrangler binding type generation: completed.
  - Node suite: **33 passed, 0 failed**.
  - Oxlint: **0 warnings, 0 errors**.
  - TypeScript: completed successfully.
  - Vite production Worker and client builds: completed successfully.
- [Pool Contract Validation run 47775415104](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47775415104), job `146481398445`: **SUCCESS**.
  - `POOL_DISPATCH_ENABLED` was false in the workflow validation environment.
  - All workflow YAML syntax checks passed.
  - `POOL_CONTRACT_VALIDATION=PASS`.
- Non-blocking diagnostics remain: transitive Node deprecation warnings for `punycode` and `url.parse()`; Vite reports a minified output chunk above 500 kB. They did not fail the build; the application chunk-size warning remains a performance follow-up.
- No local test run is claimed. Verification is from GitHub Actions on the exact immutable PR head.

## Cloudflare request-identity and rate-limit caveats

- Cloudflare's HTTP-header documentation describes `CF-Connecting-IP` as the visitor IP on direct Cloudflare-to-origin requests, but its same-zone Worker subrequest behavior is special: the value may reflect the subrequest's `x-real-ip`, which a Worker can alter. The current design therefore assumes the public Jarvis Worker receives direct visitor traffic; do not introduce a same-zone Worker proxy to this login route without an authenticated trusted-caller contract. See [Cloudflare HTTP headers](https://developers.cloudflare.com/fundamentals/reference/http-headers/).
- The built-in Workers Rate Limiting API is local to a colo and eventually consistent; it was not selected as the sole strict global counter. See [Cloudflare Rate Limiting API](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).
- Cloudflare's published Durable Objects pricing page describes the Free plan's SQLite quotas (including 5M rows read/day, 100K rows written/day and 5 GB storage) and counts alarm writes. The connected account's actual entitlement, remaining daily usage and billing exposure are **NOT VERIFIED**; these docs are not proof that the account is eligible or within quota. See [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/).

## Current governance / deployment state

- PR #236 remains OPEN / DRAFT / UNMERGED at `0074e2a85df7698892b00003a68f129367ca2aef`; no independent security approval exists.
- Review #6217222421 is an owner COMMENT on an older SHA, not an approval.
- Active ruleset #26550182 applies to `refs/heads/Основной`, requires PRs and resolved review threads, but has zero required approving reviews. Project governance still requires an independent security/architecture review.
- Issue [#239](https://github.com/VlDMlNSh/developer-cloud-pool/issues/239) remains OPEN. Pass 222 evidence was posted in comment [7475525166](https://github.com/VlDMlNSh/developer-cloud-pool/issues/239#issuecomment-7475525166). The throttling implementation portion is complete; full qualification is not.
- Documentation continuation PR [#238](https://github.com/VlDMlNSh/developer-cloud-pool/pull/238) remains OPEN / DRAFT / UNMERGED. Its exact-head CI remains NOT VERIFIED.

## Hosted runtime and agent inventory

Read-only Cloudflare inventory on 2026-12-07:
- Pages project `developer-cloud-pool` exists; production branch is `Основной`.
- Latest successful preview remains [preview-pass209](https://preview-pass209.developer-cloud-pool.pages.dev), commit `133a6f27714bbf2eb79fd285ef5b54da58ec6638`, deployed 2026-12-06.
- Production Pages deployments: empty.
- Worker scripts: 0.
- Durable Object namespaces: 0.
- The Pages preview is an observer/UI preview, not the authenticated Jarvis runtime. No Pass 222 deploy or resource mutation occurred.
- Cloudflare Free entitlement, quotas and billing exposure: NOT VERIFIED.

MediaHub/agent control:
- MediaHub canonical `main` HEAD: `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`.
- Main Gemini controller remains three-role.
- Agent 4 PR [#760](https://github.com/VlDMlNSh/mediahub-os/pull/760) remains OPEN / DRAFT / UNMERGED at `56bfc1b9ef324e100b4b9bd6d770d0247e8301ed`; no formal reviews.
- Gemini/Claude dispatch: NOT RUN. No credential values or account identities were inspected.

## Outstanding qualification gaps

- Actual Cloudflare Workers runtime behavior for `CF-Connecting-IP`, especially the public ingress route, is NOT VERIFIED in a deployment.
- No real Worker/DO integration test yet covers concurrent admissions, SQLite persistence across restart, DO alarm execution/cleanup, missing-edge-identity 503, and rate-limited 429 response behavior.
- Independent security review of OAuth/DO/session/rate-limit boundaries: NOT RUN.
- Live OAuth, protected browser E2E on phone/desktop, hosted persistence/recovery, Workers AI free entitlement/quota and model request: NOT RUN / NOT VERIFIED.
- Executor qualification: 0 demonstrated. Throughput, queue latency, recovery time and quota utilization: NOT MEASURED.

## Metrics and disposition

- Files changed in the implementation branch during Pass 222: 5.
- Exact-head CI workflows: 2/2 SUCCESS.
- Tests: 33/33 PASS.
- Dependency audit: 0 vulnerabilities (full + production).
- Linter: 0 warnings / 0 errors.
- Worker/client production builds: SUCCESS.
- Actual engineering elapsed time: not measured by the tool harness.
- Estimated duration: not stated; no fabricated hours.
- No performance change claimed.
- No secret read, provider/model call, Gemini/Claude dispatch, deployment, production mutation, merge or Contour B work.

**Disposition:** the OAuth-start rate-limiter implementation and exact-head CI are VERIFIED. Hosted OAuth/DO behavior, integration qualification and independent security review remain NOT VERIFIED / NOT RUN. Contour A remains NOT ACCEPTED; Contour B remains BLOCKED.

## Next bounded mission

Add Cloudflare Vitest integration coverage around the existing Worker and AuthStore DO: concurrency at the per-client/global boundaries, direct-route identity behavior, 429/503 response contracts, persistence across test-isolate restart, and alarm expiry/cleanup. Do not deploy or provision resources until the account's free entitlement/quota and independent review gates are verified. Keep PR #236 draft.

Canonical MediaHub map (separate project; Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
