# Developer Cloud Pool

A governed, cloud-first agent execution platform. Contour A only; Contour B remains prohibited until Contour A is ACCEPTED.

## Live preview — read-only

- [Cloud Pool Web Console preview](https://preview-pass209.developer-cloud-pool.pages.dev)
- [Health API](https://preview-pass209.developer-cloud-pool.pages.dev/api/v1/health)
- Cloudflare Pages project: `developer-cloud-pool`
- Preview branch: `preview-pass209`
- Hosted D1: `developer-cloud-pool-preview` (EU jurisdiction)
- Current durable state: `pool_status=not_running`, `active_runners=0`, `dispatch_enabled=false`.

The preview is a real deployed, mobile-responsive observer. It reads the preview D1 runtime snapshot. It does not authenticate owners, accept tasks, execute models, access secrets, or dispatch workers. HTTP mutation methods are rejected. This is not yet an operational task-execution pool.

## Current implementation boundary

- Cloudflare Pages observer + health endpoint: DEPLOYED (preview).
- EU D1 preview runtime state and append-only audit: DEPLOYED; schema/readback verified.
- GitHub Actions Pool Supervisor: legacy label dispatch RETIRED; heartbeat-only.
- Legacy DSH worker: RETIRED and fail-closed.
- Owner authentication/session: NOT IMPLEMENTED.
- Durable task admission and trusted route evidence: NOT QUALIFIED for live use.
- First CODE executor and bounded execution route: NOT QUALIFIED.
- Retries, cancellation, checkpoint/resume and DLQ/recovery: NOT QUALIFIED end-to-end.
- Persistent SentinelX executor: NOT AVAILABLE in the latest inventory.
- Independent qualification and acceptance: NOT RUN.

**Do not set `POOL_DISPATCH_ENABLED=true` and do not use the retired `pool:ready` label flow.** The legacy dispatch path is intentionally disabled and the worker is retired. A future executor must be bound to the qualified D1 admission receipt and an approved controller.

## Architecture and evidence

- [20-slot cloud architecture](docs/architecture/CLOUD-POOL-20-RUNNER-ARCHITECTURE.md)
- [GitHub Pool Supervisor and recovery architecture](docs/architecture/GITHUB-POOL-SUPERVISOR-AND-RECOVERY.md)
- [Qualified route evidence and atomic admission contract](docs/contracts/QUALIFIED-ROUTE-EVIDENCE-AND-ATOMIC-A0-D1-ADMISSION.md)
- [Cloudflare Pages runtime details](cloudflare/pages/README.md)
- [GitHub Context Window](docs/context/GITHUB-CONTEXT-WINDOW.md)

## Development checks

- `npm ci --ignore-scripts --no-audit --no-fund`
- `npm run check`
- `npm test`
- `npm run validate:ui`

All external GitHub Actions must remain pinned to full commit SHAs. No paid fallback, provider credential access, cross-account routing, or production mutation is permitted without explicit authorization and completed gates.

## Security

- Browser code receives no PAT, App private key, provider key, or privileged workflow token.
- Preview API is read-only; task-admission and dispatch capabilities are false.
- D1 audit and migration history are append-only.
- Worker errors do not disclose storage internals.
- Never print or copy secrets, keys, tokens, or authorization headers.
- GitHub-hosted runners are ephemeral and do not constitute persistent executors.
- A successful smoke test is not security qualification or Contour A acceptance.

## Latest engineering evidence

- [PASS372 persistent-host inventory](docs/reports/2026-12-27-pass372-persistent-host-inventory.md)
- [PASS373 verified teardown remediation](https://github.com/VlDMlNSh/developer-cloud-pool/pull/284)
- [PASS374 live preview source reconciliation](docs/reports/2026-12-27-pass374-live-preview-source-reconciliation.md)

Contour A: NOT ACCEPTED. Contour B: BLOCKED.
