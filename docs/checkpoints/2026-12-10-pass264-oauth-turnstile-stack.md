# Pass 264 checkpoint — OAuth/Turnstile security stack requalification (2026-12-10)

- Scope: read-only Contour A review of Issue #239 and stacked PR #236 → #240 → #241 → #243.
- Canonical Cloud Pool `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Exact stack heads: #236 `c58131a5816cda78bb49a8f8dad090f8394464c8`; #240 `7522ca20745d35d406827ea600e16083ed96ab68`; #241 `bc5b79274234cb9e7ff495cb5149519f9a617f5c`; #243 `cea3dd8f49ee6ee8a8412a8b743c6ccbf9e0ba23`.
- Exact-head CI all SUCCESS: #236 run 47867725627 (plus contract validation 47867725636); #240 run 48002508009; #241 run 48004811736; #243 run 48102720733. PR #243 verify job passed dependency audits, type generation, Workers runtime tests, contracts, lint/typecheck and production build without deployment.
- Source review positives: POST-only OAuth start; fail-closed Turnstile Siteverify; exact hostname/action; bounded body; no visitor IP to Siteverify; SHA-256 token replay ledger; existing per-client/global limits; CSP/HSTS/security headers; same-origin authenticated Agent WebSocket contract.
- Gaps: no independent formal review on #240/#241/#243; #236 only owner COMMENTED review. No hosted ingress/DO/Turnstile config or live owner OAuth. Built Vite output not checked against CSP. Global limit still denies a sixth identity after five identities consume 50 valid attempts; only expiry recovery is tested, no owner-priority bypass. No deployed browser E2E.
- Ruleset #26550182 active on refs/heads/Основной; PR required, zero approvals required, thread resolution required, no bypass actors; branch API says protected=false, so rely only on explicit active ruleset data observed.
- No code changes, secrets read, resource changes, deploy, provider/model call, Gemini dispatch or server-3 use.
- Report: [Pass 264 report](../reports/2026-12-10-pass264-oauth-turnstile-stack-requalification.md).
- Next: independent review of immutable stack SHA and targeted CSP built-output verification; keep PRs Draft; no credential configuration or deployment until gates pass.
- Status: synthetic implementation/CI VERIFIED; independent review NOT VERIFIED; hosted qualification NOT RUN; Issue #239 OPEN; Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.
