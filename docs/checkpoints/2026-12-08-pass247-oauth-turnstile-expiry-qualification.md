# Pass 247 checkpoint — deterministic OAuth and Turnstile expiry qualification

- Canonical Cloud Pool default: `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Code branch: `feat/pass238-turnstile-oauth-gate-2026-12-08`.
- PR #243 HEAD: `90d80678088f59f302948d7dadff7876374a18c8`, parent `a3dfee6c8eeaf334e91780caaf25fbcc6cb782bd`, base PR #241 @ `bc5b79274234cb9e7ff495cb5149519f9a617f5c`.
- One commit adds optional deterministic timestamp to OAuth admission and three DO runtime tests: 5-client global saturation/owner denial/window recovery; Turnstile replay-ledger expiry boundary; 50-entry capacity overflow/recovery.
- Files changed: `cloudflare/jarvis-core/src/server.ts`; `cloudflare/jarvis-core/runtime-tests/auth-store.test.ts`.
- Exact-head CI run [48101285899](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48101285899) completed SUCCESS. Logs: 2 Workers runtime test files / 22 tests passed (AuthStore 9, Worker HTTP 13); Node 41/41; lint 0 warnings/errors; TypeScript check and production build passed. Local tests NOT RUN.
- PR #243 formal reviews 0, review threads 0; independent security review NOT RUN.
- PR #244 docs HEAD `b1b88c94a692fd2267af2368fd66e5d0beb73f2f`, exact-head CI 0, reviews 0, threads 0.
- Active ruleset #26550182 protects canonical `Основной`: PR required, no deletion/non-fast-forward, review-thread resolution required, approvals required=0, bypass actors none.
- Cloudflare read-only inventory: Worker Scripts 0; DO namespaces 0; D1 preview DB 1. Subscription and billing usage GET 403; Billing Read missing. No writes/deployments.
- No secrets, provider calls, dispatch, deployment, merge or production changes.
- Issue #239 OPEN; Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.
- Report: [Pass 247](../reports/2026-12-08-pass247-oauth-turnstile-expiry-qualification.md)
- Context: [GITHUB-CONTEXT-WINDOW.md](../context/GITHUB-CONTEXT-WINDOW.md)
- Next: obtain independent security review on exact SHA, then close hosted ingress/browser E2E and account-plan gates before protected preview.
