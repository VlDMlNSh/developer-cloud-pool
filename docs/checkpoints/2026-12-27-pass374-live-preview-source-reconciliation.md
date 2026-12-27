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
- Code/test head `fcac030a3f4579675360a062790c3d1ccdd8e076`: Observer Validation run 52149497795/job 161256849178 SUCCESS (11/11 tests; syntax/check and UI validation PASS); Pool Contract run 52149497802/job 161256849299 SUCCESS; public PASS209 + live D1 smoke run 52149497851/job 161256849283 SUCCESS.
- First observer run 52149431320 caught a 404/405 mutation-response mismatch; fixed in fcac030a and rerun passed.
- PR #285 remains Draft/open; no merge or production deployment.
- Contour A NOT ACCEPTED; Contour B BLOCKED.
- Next: inspect PR exact-head CI; then authenticated owner session and D1-backed task admission, without enabling dispatch until qualification.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
