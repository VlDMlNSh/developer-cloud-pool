# Checkpoint — Pass 222 OAuth-start rate limiting

Date: 2026-12-07  
Status: implementation SUCCEEDED; exact-head CI VERIFIED; hosted behavior and independent review NOT VERIFIED.

- Canonical Cloud Pool branch Основной: 8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd.
- Implementation PR #236: OPEN / DRAFT / UNMERGED; branch docs/pass214-cloud-pool-runtime-secrets-audit-2026-12-07.
- Target at Pass start: b77841029becd8c8c10e11f60652ddfbe3556a6c.
- Final implementation + README head: 0074e2a85df7698892b00003a68f129367ca2aef.
- Added Cloudflare edge identity validation: only one valid CF-Connecting-IP from the direct incoming edge route; no proxy-header fallback; missing/invalid identity fails closed with 503.
- Existing AuthStore DO now holds a random HMAC key and an SQLite event ledger containing only HMAC pseudonyms + timestamps; no raw client IP is persisted or application-logged.
- Rolling admission: 10 per client / 10 minutes, 50 global / 10 minutes; 429 + Retry-After when blocked; event expiry via per-request pruning and DO alarm. IPv6 is canonicalized, no midnight reset.
- Five files changed: auth-policy.mjs, auth-policy.d.mts, server.ts, new oauth-start-rate-limit.test.mjs, and Jarvis Core README. No new dependencies, Worker or DO namespace.
- TDD RED: run 47774464418 on test-only SHA 27d300c9cd4f4c0ec03e605d32246bee660be0a2: 23 existing tests pass, 8 new assertions fail on missing policy exports (expected RED phase).
- Final Jarvis CI [47775415098](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47775415098), job 146481398358: SUCCESS; 33/33 tests, full + production npm audit 0 vulnerabilities, Wrangler types, Oxlint 0 warnings/errors, TypeScript, Worker/client production build SUCCESS.
- Final Pool Contract Validation [47775415104](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47775415104), job 146481398445: SUCCESS; dispatch validation disabled, YAML checks passed, POOL_CONTRACT_VALIDATION=PASS.
- Vite still warns about a bundle chunk above 500 kB; Node dependency deprecation warnings include punycode/url.parse. Non-blocking, but performance/dependency maintenance follow-up.
- Issue #239 remains OPEN; Pass 222 implementation evidence comment 7475525166. Hosted Worker/DO concurrency, restart, alarm cleanup and 429/503 integration tests remain NOT RUN; independent review NOT RUN.
- Active ruleset #26550182 has zero required approvals; project independent security review remains mandatory. Existing review #6217222421 is an owner COMMENT on an older SHA.
- Cloudflare: Pages project exists; latest preview is still Pass209 from 2026-12-06; production Pages deployments 0, Worker scripts 0, DO namespaces 0. Free entitlement/quota NOT VERIFIED. No resource creation/deploy.
- MediaHub main 1694cde38c7b7d69baf9676b4908c1bb6e197fbe; Gemini controller remains three-role; Agent 4 PR #760 OPEN/DRAFT/UNMERGED with 0 formal reviews. No Gemini/Claude dispatch.
- Qualified general-purpose executors: 0. Throughput/latency/uptime/quota usage NOT MEASURED. Actual time NOT MEASURED. No completion percentage claimed.
- No secrets read, provider calls, dispatch, deployment, production mutation, merge or Contour B work. Contour A NOT ACCEPTED; Contour B BLOCKED.
- Next: add Cloudflare Vitest integration coverage for AuthStore/Worker concurrent admission, storage persistence/restart, alarm cleanup, trusted edge identity and 429/503 behavior. Keep PR #236 draft and do not deploy before free-tier and independent-review gates.

Detailed report: [Pass 222 report](../reports/2026-12-07-pass222-oauth-start-rate-limiting.md).  
Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
