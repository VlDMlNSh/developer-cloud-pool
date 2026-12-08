# Pass 236 checkpoint — Jarvis auth/session security review

Date: 2026-12-08

## Result
- Author-side static security review completed for exact PR #241 stack HEAD `bc5b79274234cb9e7ff495cb5149519f9a617f5c`.
- Review classification: **NOT INDEPENDENT**; formal independent review remains **NOT RUN**.
- Disposition: **NOT QUALIFIED**; PRs #236/#240/#241 remain OPEN / DRAFT / UNMERGED.
- No code changed and no tests executed in this pass. Prior exact-head CI run #48004811736 remains SUCCESS for PR #241 HEAD.

## Findings
1. **F-01 MEDIUM — distributed OAuth-start lockout:** five independent client IPs can each use the 10-request per-client budget and fill the 50-event/50-state global budget in the 10-minute window. A legitimate owner can then be denied OAuth start until expiry. Issue #239 remains open; mitigation and multi-identity recovery test are required.
2. **F-02 deployment gate — Cloudflare client-IP trust:** `CF-Connecting-IP` is used exclusively, which is preferable to spoofable proxy fallbacks, but public ingress topology and origin-bypass prevention remain NOT VERIFIED.
3. **F-03 functional/test gap — positive Agent transport:** authenticated same-origin Agent request, WebSocket upgrade/lifecycle, live session revocation and built-asset/browser behavior remain NOT RUN / NOT VERIFIED.

## Positive source controls
PKCE S256, state-cookie binding and one-time state consumption, fixed HTTPS GitHub redirect, single configured issuer, read:user scope, owner-ID allowlist, opaque hashed session token, expiry/revocation, exact-Origin logout/Agent checks and response security headers were observed in the source. These observations do not equal hosted qualification.

## Evidence
- Canonical branch: `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- PR #236 HEAD: `c58131a5816cda78bb49a8f8dad090f8394464c8`.
- PR #240 HEAD: `7522ca20745d35d406827ea600e16083ed96ab68`.
- PR #241 HEAD: `bc5b79274234cb9e7ff495cb5149519f9a617f5c`.
- CI: [run 48004811736](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48004811736), exact PR #241 HEAD, SUCCESS (previous run; not rerun here).
- Active ruleset #26550182 on canonical requires PR and review-thread resolution, but configured approval count is zero. Project independent-review requirement remains unmet.
- Review report: [Pass 236](../reports/2026-12-08-pass236-jarvis-security-static-review.md).

## Metrics and boundaries
- Code changes: 0.
- New tests executed: 0.
- Static files inspected: 7.
- Formal independent reviews: 0.
- Gemini/Claude: NOT RUN.
- Secrets accessed: 0.
- Merge/deploy/production actions: 0.
- Actual engineering elapsed time: NOT MEASURED.
- No production/secret/provider operation was attempted.

## Next
Implement distributed-abuse mitigation for OAuth start with multi-identity and window-recovery tests; retain synthetic/offline test boundaries; run exact-head CI; then obtain an independent final-SHA review. No merge/deploy before all gates.

**Contour A: NOT ACCEPTED. Contour B: BLOCKED.**
