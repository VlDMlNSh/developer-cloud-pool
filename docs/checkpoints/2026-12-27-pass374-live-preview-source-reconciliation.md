# PASS374 checkpoint — live preview source reconciliation

- Date: 2026-12-27.
- Canonical target: `Основной` @ `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Working branch: `reconcile/pass374-live-preview-source-of-truth`; docs/code are not canonical until review and merge.
- Live Pages preview: https://preview-pass209.developer-cloud-pool.pages.dev
- Latest deployment ID: `7c9a0ba3-4b50-4489-8084-0ad165c130ab`, source `preview-pass209` @ `133a6f27714bbf2eb79fd285ef5b54da58ec6638`, stage SUCCESS.
- EU D1 `developer-cloud-pool-preview`: migration 1, runtime `not_running`, active_runners 0, dispatch false, 2 audit rows, 4 append-only triggers. Direct SQL verified tables despite stale list API num_tables=0.
- Canonical target lacked source for deployed observer; PASS374 restores Pages Worker, responsive UI, Hono source, tests, migration, package lock, Wrangler config and validation workflows.
- Preview smoke now targets PASS209 and requires D1 connected + valid state/source SHA + dispatch false.
- README corrected: never set `POOL_DISPATCH_ENABLED=true`; old label-based DSH flow is retired.
- No D1 writes, deployment, production mutation, secret access, provider calls or dispatch.
- PR exact-head CI and public HTTP smoke: PENDING.
- Contour A NOT ACCEPTED; Contour B BLOCKED.
- Next: inspect PR exact-head CI; then authenticated owner session and D1-backed task admission, without enabling dispatch until qualification.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
