# Pass 196 checkpoint — OSS evaluation (2026-12-04)

Status: VERIFIED (source/metadata/CI review); no component adopted.

## Target and current project state

- Cloud Pool canonical `Основной`: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Code PR #230 head: `fdf6a94e750834158fa0ddf1e4fe07c67fe9cbbc`, Draft/open/unmerged. Exact-head D1 run #47202422623 SUCCESS (147/147 tests). Formal reviews 0, threads 0; independent security review and Pool Contract Validation NOT VERIFIED.
- Docs PR #231 branch: `docs/pass195-historical-receipt-upgrade-2026-12-03`; Pass 196 advanced the head from `c83c0110767ec914185b41658e3a1da793b7dbe3`; latest pre-final-refresh read-back `cc3310cd2ec99a25f956a1c6a127e60007be0051`. Exact-head PR workflow not found; reviews 0, threads 0; required checks NOT VERIFIED.
- MediaHub main observed HEAD: `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`. Issue #301 open; PR #441 open, its current exact-head CI/reviews NOT VERIFIED. Gemini controller supports three dispatch roles; no dispatch.

## OSS decisions

- OmniTools `iib0011/omni-tools` @ `9244e02923d99cde143ddd5b8d761d9ed0997da4`: MIT, React/TS/Vite client-side tools; CI run #40093029118 SUCCESS. ADAPT selected isolated browser utility modules only in a future phase; no integration.
- Cap `CapSoftware/Cap` @ `2d1ea51b096e903298a41b3ba085635b5dd557bd`: AGPL-3.0 except documented MIT camera/capture crate families; self-host stack needs MySQL, MinIO and media server; development fallback credentials must be replaced before exposure. CI runs #47105518965, #47105518826, #47105518831 SUCCESS; release v0.6.3 dated 2026-11-11. Defer as separate optional recording/evidence tool; no code vendoring or deployment.
- Ghostty `ghostty-org/ghostty` @ `5207048aea7d069085138ae3c756ea221d2f99cf`: MIT; Test #47024429238 and Nix #47024427117 SUCCESS. Conditional REUSE candidate is documented `libghostty-vt` (including WASM); upstream warns API signatures are in flux. Do not use internal `include/ghostty.h`; it is not designed for external embedding. No integration.

Detailed analysis: [Pass 196 OSS evaluation](../reports/2026-12-04-pass196-oss-evaluation.md).

## Boundaries and next

- No install, build, PoC, SCA/SBOM, benchmark, secrets, provider call, agent dispatch, deployment, merge, hosted D1 write or paid resource.
- No Contour B work. Contour A remains NOT ACCEPTED.
- Next: resume Cloud Pool critical path around canonical D1/controller trust chain, durable claims/leases/recovery and authenticated web console. Keep PR #230/#231 Draft pending exact checks, independent review and governance.
