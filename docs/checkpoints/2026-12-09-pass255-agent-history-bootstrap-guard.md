# Pass 255 checkpoint — Agent history bootstrap guard correction

- Isolated validation branch: `validation/pass252-authenticated-agent-browser-2026-12-09`.
- Corrective commit: `ec64064b8b92a29676cd3c48752c8647693f9565`; parent `327615a50597f00274878f245deb932bb81f1402`.
- Corrected malformed route matcher using path-segment checks for exactly `/agents/{agent}/{name}/get-messages`.
- Security scope: GET only; cookie-backed owner session still required; when Origin is omitted, require `Sec-Fetch-Site: same-origin`; WebSocket upgrades and mutations still require exact configured Origin.
- Tests added earlier in this isolated branch for same-origin history fetch acceptance and cross-site/absent metadata rejection.
- Prior run [48397493974](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48397493974) failed oxlint at server.ts:322 due malformed regex escaping; tests were skipped.
- Corrected commit run [48397700441](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48397700441) was RUNNING when checkpoint written; CI NOT VERIFIED.
- No local tests, secrets, provider calls, agent dispatch, Cloudflare writes, deployment, merge or production mutation.
- Next: poll run 48397700441; inspect exact-head lint/typecheck, worker tests, build and browser E2E artifacts. Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.
- Report: [Pass 255](../reports/2026-12-09-pass255-agent-history-bootstrap-guard-correction.md).
