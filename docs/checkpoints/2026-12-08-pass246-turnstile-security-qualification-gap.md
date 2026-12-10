# Pass 246 checkpoint — Turnstile security qualification gap

- Canonical Cloud Pool: `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Working documentation branch: `docs/pass239-cloudflare-hosted-readiness-2026-12-08`.
- PR #244 OPEN/DRAFT at `d4e0e64a17741a81c41cda7e10033bab32162894`; exact-head CI 0, combined statuses 0, reviews 0, threads 0.
- PR #243 OPEN/DRAFT at `a3dfee6c8eeaf334e91780caaf25fbcc6cb782bd`; exact-head Jarvis Cloud Core run `48069928064` SUCCESS; reviews 0, threads 0.
- Static patch review: Turnstile validation is server-side, fail-closed, fixed endpoint, exact hostname/action, bounded request body, local token fingerprint replay ledger, then OAuth rate limit.
- Remaining Issue #239 evidence gap: no deterministic multi-identity/global-budget saturation + owner-denial + expiry/recovery tests; no replay-ledger expiry/capacity recovery tests; hosted ingress/browser E2E/Agent WS remain NOT VERIFIED. Issue #239 stays OPEN.
- Cloudflare GET-only inventory: Worker Scripts 0; DO namespaces 0; D1 preview DB 1. Subscription and billing usage GET return 403; Billing Read missing. No Billing Write requested.
- Reuse: first-party Cloudflare Turnstile + existing Vitest/workerd; no new dependency/resource.
- Local tests NOT RUN. No secrets, dispatch, billing/resource mutation, deployment, merge or production change.
- Report: [Pass 246](../reports/2026-12-08-pass246-turnstile-security-qualification-gap.md)
- Context: [GITHUB-CONTEXT-WINDOW.md](../context/GITHUB-CONTEXT-WINDOW.md)
- Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.
- Next: implement missing deterministic tests, run exact-head CI, obtain independent security review, resolve Billing Read, then protected preview qualification.
