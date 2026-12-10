# Pass 245 checkpoint — Cloudflare entitlement and runtime gate

- Canonical Cloud Pool: `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Working docs branch: `docs/pass239-cloudflare-hosted-readiness-2026-12-08`.
- Cloudflare account identity VERIFIED; account ID `c3bdc38d5b8dd4a3525add3674f4536a`.
- Fresh inventory: Worker Scripts 0; Durable Object namespaces 0; D1 preview database 1 (`developer-cloud-pool-preview`).
- Subscription GET and billing usage GET return 403; missing accepted permission is Billing Read (`billing:read`). Billing Write was not requested or used. Free-tier entitlement NOT VERIFIED.
- PR #244 head `4f60192b83ba492d4e55839f74c2fbe6b415f6f1`: exact-head CI 0, reviews 0, threads 0.
- PR #243 head `a3dfee6c8eeaf334e91780caaf25fbcc6cb782bd`: exact-head run `48069928064` SUCCESS, reviews 0, threads 0.
- PR #241 head `bc5b79274234cb9e7ff495cb5149519f9a617f5c`: run `48004811736` SUCCESS; reported 15/15 Workers HTTP tests, 33/33 Node tests.
- PR #240 head `7522ca20745d35d406827ea600e16083ed96ab68`: run `48002508009` SUCCESS.
- PR #236 review is author-side preliminary COMMENT on old SHA, not independent qualification. Issue #239 OPEN.
- No source changes, tests locally, secrets, dispatches, billing/resource mutations, deployment, merge or production change.
- Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.
- Report: [Pass 245](../reports/2026-12-08-pass245-cloudflare-entitlement-runtime-gate.md)
- Context: [GITHUB-CONTEXT-WINDOW.md](../context/GITHUB-CONTEXT-WINDOW.md)
- Next: obtain Billing Read only, repeat read-only plan/usage checks; independent review code stack; close Issue #239 before protected preview.
