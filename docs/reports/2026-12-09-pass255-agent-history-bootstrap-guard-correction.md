# Pass 255 — same-origin Agent history bootstrap guard correction

Date: 2026-12-09. Scope: isolated validation branch only; no deployment or production changes.

## Target and changes

- Isolated validation branch: `validation/pass252-authenticated-agent-browser-2026-12-09`.
- Corrective source commit: `ec64064b8b92a29676cd3c48752c8647693f9565`, parent `327615a50597f00274878f245deb932bb81f1402`.
- Earlier bounded changes on the same isolated branch added a same-origin, cookie-authenticated GET exception for the SDK history endpoint when browsers omit the `Origin` header but provide `Sec-Fetch-Site: same-origin`. Mutations and WebSocket upgrades still require exact configured Origin.
- Worker tests cover same-origin Fetch Metadata acceptance, cross-site/absent metadata rejection, and WebSocket origin enforcement.
- First CI attempt at `327615a50597f00274878f245deb932bb81f1402`, run [48397493974](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48397493974), failed in `oxlint` before tests because the route regular expression at `server.ts:322` was incorrectly escaped.
- Corrected the matcher to explicit path-segment checks: `/agents/{agent}/{name}/get-messages`, GET only, exact five path segments, and same-origin Fetch Metadata. This avoids regex escaping ambiguity and limits the exception to the read-only history endpoint.
- Corrective commit `ec64064b8b92a29676cd3c48752c8647693f9565` changes only `cloudflare/jarvis-core/src/server.ts` (3 additions, 1 deletion).

## Verification

- Latest workflow [48397700441](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48397700441), target SHA `ec64064b8b92a29676cd3c48752c8647693f9565`: RUNNING at report creation; exact-head CI NOT VERIFIED.
- Prior failure logs confirmed the only reported static-check error was four oxlint parse diagnostics on the malformed regex. Integration tests/build/browser stages were skipped.
- Browser root cause remains a strong candidate, not yet proven: the original failed fetch URL/status was not captured. The isolated guard change is being tested against the SDK history route; browser E2E must confirm the UI reaches Connected.
- Local tests NOT RUN. Hosted workflow tests pending.
- No secrets read, provider calls, Gemini/Claude dispatch, Cloudflare account writes, deployment, merge, or production mutation.

## Reuse and governance

- REUSE: existing Cloudflare Agents SDK, `@cloudflare/ai-chat`, Vitest/workerd, and pinned Agent Browser. No new dependencies.
- Changes remain on isolated validation branch. PR #243 and #244 remain separate, OPEN/DRAFT/UNMERGED; no review or merge attempted.
- No security bypass: cookie session validation remains required; only GET history path with same-origin browser Fetch Metadata is allowed without Origin. Cross-site/unknown-origin requests remain denied.

## Disposition

- Pass 255 implementation correction: SUCCEEDED at commit level.
- Static checks, runtime tests, build, browser E2E: NOT VERIFIED pending run 48397700441.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.

Next: inspect run 48397700441 to completion; if static checks pass, review integration tests and authenticated browser artifact/network evidence. Do not expand the exception beyond the history GET endpoint.
