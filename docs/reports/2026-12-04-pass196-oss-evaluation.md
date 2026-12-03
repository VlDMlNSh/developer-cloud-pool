# Pass 196 — OSS evaluation: OmniTools, Cap and Ghostty

Date: 2026-12-04  
Status: VERIFIED (source and repository metadata review); adoption NOT APPROVED / NOT REQUIRED

## Mission and scope

Evaluate three owner-nominated repositories for concrete reuse in the Cloud Development Pool, while preserving the Contour A priority. This is a source/metadata/CI review only. No third-party code was vendored, installed, built, deployed or connected. No Contour B implementation was started.

## Frozen repository state

- Cloud Pool canonical/default branch: `Основной`
- Cloud Pool observed HEAD: `34e8c055d20874966382a9de1b0c4ed341a667d2`
- Cloud Pool code PR #230: `fix/pass194-require-api-attestation-inserts-2026-12-03` @ `fdf6a94e750834158fa0ddf1e4fe07c67fe9cbbc`; Draft/open/unmerged.
- PR #230 exact-head D1 workflow #47202422623: SUCCESS; 10/10 test files, 147/147 tests; review submissions 0, inline threads 0. Independent security review and Pool Contract Validation for this exact stacked head remain NOT VERIFIED.
- Documentation PR #231: `docs/pass195-historical-receipt-upgrade-2026-12-03` @ `c83c0110767ec914185b41658e3a1da793b7dbe3` at the start of this pass; advanced with Pass 196 report/checkpoint/context commits. Latest pre-final-refresh head read-back was `cc3310cd2ec99a25f956a1c6a127e60007be0051`; Draft/open/unmerged. No PR workflow run found for that head; reviews 0 and threads 0. Required checks therefore NOT VERIFIED.
- MediaHub OS default branch: `main` @ `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`.
- MediaHub Issue #301 remains OPEN; PR #441 remains OPEN. Exact-head workflow runs/reviews for PR #441 were not returned by the current read-back, so they remain NOT VERIFIED. Its stated disposition is no Gemini dispatch, no host/Claude/browser execution, no merge or acceptance.
- The MediaHub main-branch Gemini controller currently exposes `probe`, `agents` (three roles) and `review` modes. It is a separate MediaHub governance surface, not the Cloud Pool controller. No dispatch was attempted.

## Evaluation method and limitations

Reviewed upstream README, license, package/build metadata, selected deployment/CI configuration and recent commit/run metadata. Exact upstream source refs are listed below. CI conclusions are limited to the named successful Actions run attached to the selected commit. No independent SAST/SCA, SBOM, fuzzing, runtime PoC, performance benchmark, dependency provenance audit or formal security review was performed. Missing root SECURITY.md paths returned 404; that is not proof that no security policy exists elsewhere.

## 1. iib0011/omni-tools

- Repository: https://github.com/iib0011/omni-tools
- Reviewed main commit: `9244e02923d99cde143ddd5b8d761d9ed0997da4`
- License: MIT (LICENSE blob `b36c2c14d0a2c17b993f544c046806e766e14a02`).
- Package metadata: `package.json` blob `0f21b87af3c5832974645980372a7a8b40f905fc`, package version 0.7.0. React/TypeScript/Vite/Material UI application; browser utilities span image, video, audio, PDF, text, data, math and date/time. README states file processing is client-side.
- Container: Dockerfile blob `5077cf77f7977bd27f2a3a2ef4c3cec588d842a5`; Node 20 build stage, `npm install`, Nginx Alpine static serving. Image tag and base images are not pinned by digest in the reviewed Dockerfile.
- CI: workflow blob `57dbdd066847c4bde584b38224793f32721a1d98`; Node 20, `npm ci`, Vitest, build, Playwright E2E; deploy jobs also publish Docker images and deploy Netlify using repository secrets. Several Actions are referenced by mutable major-version tags rather than full commit SHAs.
- Latest selected commit CI: run #40093029118, name `CI`, COMPLETED/SUCCESS.
- Reuse decision: **ADAPT selectively, deferred**. Potentially reuse ideas or isolated, audited client-side utility modules for a future owner-facing utility surface. Do not adopt the full app as Cloud Pool control plane, task scheduler, artifact store or execution runtime. It provides no durable task orchestration, identity/authorization boundary, worker isolation, model routing, quota engine or audit ledger.
- Risks: large browser dependency surface (including media/PDF/OCR/ONNX-related packages), memory/CPU pressure on mobile, browser parsing attack surface, no independent SCA/SBOM evidence in this pass, mutable image/base tags, and CI deploy credentials. Client-side processing reduces file transfer but does not remove XSS, supply-chain or malicious-file risks.
- Phase decision: no integration now. Most use cases belong to a later product utility/media surface, so they remain deferred until Contour A is ACCEPTED.

## 2. CapSoftware/Cap

- Repository: https://github.com/CapSoftware/Cap
- Reviewed main commit: `2d1ea51b096e903298a41b3ba085635b5dd557bd`
- License: mixed. Most project code is AGPL-3.0; `cap-camera*` and `scap-*` crate families are MIT; third-party components retain their upstream licenses (LICENSE blob `0c747229fc2afaa86c40a9f843321fe772bc6719`). Any server-side modification/self-hosting or code reuse needs a deliberate AGPL compliance decision; do not assume the whole repository is MIT.
- Architecture: Turborepo monorepo; Rust/GPUI native desktop recorder/editor, Next.js web dashboard, Drizzle/MySQL database, media server, MinIO/S3-compatible object storage, CLI and shared recording/rendering/export crates. Requires Node 24+, Bun 1.4.4, Rust 1.88 toolchain and Docker for the documented local stack.
- Self-host Compose reviewed: blob `044e41882b2c9a72160ab124016330ffdf2f8f90`. It includes web, media server, MySQL and MinIO. The Compose file has development fallback credentials/secrets; documentation warns to replace defaults and configure production URLs before internet exposure. Never expose the default Compose configuration publicly.
- CI on selected commit: Engine verify run #47105518965 SUCCESS; Recording Reliability run #47105518826 SUCCESS; CI run #47105518831 SUCCESS.
- Latest release evidence found: v0.6.3, released 2026-11-11; signed GitHub release. Release notes include transcript editing, Voice EQ, shape track and reliability/performance fixes.
- Reuse decision: **ADAPT as a separate optional product tool, deferred; no code vendoring now**. Its recording and media-review workflow could later help capture reproducible bug reports, walkthroughs and asynchronous engineering evidence. It is not a scheduler, task runtime, worker supervisor or model router.
- Risks: AGPL network-use obligations; substantial operational footprint (MySQL, object storage, media server, native toolchains); storage/egress/compute may exceed free-tier limits; optional transcription/AI integrations can require external paid services; the self-host stack has a wide trust boundary and needs hardening. Repository is large (GitHub metadata size 1,295,622 KB), increasing build, review and maintenance cost.
- Phase decision: Contour B-adjacent capability only. Do not deploy or integrate before Contour A acceptance and a separate license/cost/security review.

## 3. ghostty-org/ghostty

- Repository: https://github.com/ghostty-org/ghostty
- Reviewed main commit: `5207048aea7d069085138ae3c756ea221d2f99cf`
- License: MIT (LICENSE blob `0a07a66cd1ad6ea35cc3b8150e2c37702fe5989d`).
- Architecture: native, GPU-accelerated terminal emulator; exposes `libghostty` and a narrower `libghostty-vt` terminal parsing/state library. Upstream README says `libghostty-vt` is available for Zig/C and WebAssembly on macOS, Linux, Windows and browser/runtime contexts, but its API signatures remain in flux.
- Important API boundary: upstream `include/ghostty.h` describes the internal embedder API as tailored to the macOS app and not designed for external use; external embedders should use `libghostty-vt` or related documented interfaces instead.
- Build metadata: `build.zig.zon` blob `049444a95ed83cdfcee1fba1ec165fd02315eaf6` declares minimum Zig 0.17.0 for the current main build.
- CI on selected commit: Test run #47024429238 SUCCESS; Nix run #47024427117 SUCCESS.
- Reuse decision: **REUSE candidate: libghostty-vt only, conditional and deferred**. If the Cloud Pool web console later requires a high-fidelity terminal emulator, prototype the documented VT library/WASM interface behind a strict terminal rendering boundary. Do not use the internal `ghostty.h` API. A terminal renderer is not a shell, PTY broker, sandbox, remote execution service or authorization system.
- Risks: API signatures are explicitly still in flux; Zig/native toolchain and WASM integration add build/compatibility work; GPU/native Ghostty GUI itself is not a web console component; terminal output is untrusted input and must be safely rendered. No compatibility PoC or performance comparison with the current UI stack was run.
- Phase decision: no integration now. The existing Cloud Pool UI has not been qualified as an interactive terminal product; preserve a simple, separately authorized terminal UI as a future option only.

## Comparative decision

| Project | Strong fit | Reuse decision | Contour A action |
|---|---|---|---|
| OmniTools | Isolated client-side utility modules | ADAPT selectively, later | No integration |
| Cap | Screen recording, editing and evidence walkthroughs | ADAPT separately, later; AGPL review required | No integration |
| Ghostty | Terminal VT parsing/rendering via documented libghostty-vt | REUSE candidate, conditional | No integration |

None of the three projects addresses the current critical-path gaps in durable admission/scheduling, claims/leases/fencing, executor qualification, model routing, quota isolation, authenticated web console, persistence/recovery or independent security/governance acceptance.

## Execution contract and boundaries

- Target SHA: Cloud Pool canonical `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Scope: read-only OSS review plus documentation on existing Pass 195 documentation continuation branch.
- Prohibited: dependency installation, vendoring, production deployment, secret reads, provider calls, Gemini/Claude dispatch, hosted D1 writes, paid resources, PR merge, and all Contour B implementation.
- DoD: source refs and license boundaries recorded; upstream CI evidence attached; reuse decisions and phase gating explicit; Context Window/checkpoint updated and read back.

## Results

- Source review: VERIFIED for the paths and refs listed above.
- Upstream CI evidence: VERIFIED for the three selected commits/runs listed above.
- SCA/SBOM/CVE/security qualification: NOT RUN.
- Compatibility PoCs / benchmarks: NOT RUN.
- Component adoption: NONE.
- Gemini agents 1–4: NOT RUN. No dispatch was attempted; Cloud Pool and MediaHub controller gates remain separate.
- Production or hosted resource changes: 0.
- Contour A: NOT ACCEPTED.
- Contour B: BLOCKED pending Contour A ACCEPTED.

## Next mission

Return to Cloud Pool critical path: reconcile the stacked D1 attestation PR with the canonical event/controller trust chain, then qualify durable claims/leases/recovery and the authenticated web console. Keep PR #230 and docs PR #231 Draft until exact required checks, independent security review, provenance and governance are satisfied.
