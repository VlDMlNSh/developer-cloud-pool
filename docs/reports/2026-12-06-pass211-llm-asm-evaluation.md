# Pass 211 — llm.asm evaluation

Date: 2026-12-06
Status: **VERIFIED — upstream source/metadata review; runtime experiment NOT RUN**.

## Target and scope
- Cloud Pool canonical `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Work branch before pass: `feat/pass207-cloud-observer-preview` @ `4dcfafbf9a0a8a493612f6649b5524f958a84f49`.
- Scope: inspect current llm.asm upstream metadata, README, Linux inference documentation, SECURITY.md and Cloud Pool governance/PR/CI. Decide reuse/adapt/build.
- No source checkout, build, binary execution, model download, hardware changes, provider call or production change.

## Upstream facts
- Repository: https://github.com/alesha-pro/llm.asm
- Reviewed main SHA: `4329d9dd47dbe6484dba1863e0409ae3583f8409`.
- License: MIT (GitHub repository API and root LICENSE entry).
- API metadata at review: 6,344 stars, 931 forks; repository actively updated on 2026-12-06.
- Current README describes a broader project than the supplied 2026-11-27 summary, including bare-metal UEFI/Ring-0 GPU inference for Qwen4-35B-A3B on RTX 3090.
- Linux Qwen3-0.6B inference README reports a 33,248-byte stripped static ELF in FAST_Q8=1, not the supplied 14,712-byte figure; BSS is 631,872 bytes.
- Q8_0 weights are documented at ~613.66 MiB; Q4_K at ~404 MiB. The binary size is not the model footprint.
- Upstream reports x86-64 AVX2/FMA/F16C requirements for its fast path (with a documented alternative build). The author benchmark claims are not independently verified by Cloud Pool.
- SECURITY.md states bare-metal kernel, NIC/GPU drivers and inference engine share privileged address space; the bare-metal network listener uses plaintext HTTP on TCP/8080; bearer tokens can be replayed until reboot; enabling remote tools grants each token holder access to model-driven tools.

## Reuse First
- Linux inference engine: OPTIONAL BENCHMARK CANDIDATE ONLY, not a production dependency or worker.
- Bare-metal OS: DO NOT ADOPT for Cloud Pool due hardware coupling and security boundary.
- MiniGPT trainer: out of scope.
- Qwen3-0.6B: not qualified for coordinator, security reviewer, repository reasoning or autonomous tool use.
- No source, dependency, binary, model artifact or submodule added.
- Detailed decision: [ADR-0211](../architecture/adr/ADR-0211-llm-asm-evaluation.md).

## Cloud Pool state audit
- Canonical branch HEAD remains `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`; Branch API reports `protected=false`.
- Ruleset #26550182 reports active PR requirement and empty bypass actors. Effective enforcement remains NOT VERIFIED due prior direct documentation commits despite the ruleset claim.
- PR #235 OPEN/DRAFT/UNMERGED; head `4dcfafbf9a0a8a493612f6649b5524f958a84f49`; 0 reviews. It remains 46 ahead / 2 behind canonical in last comparison.
- Exact-head CI for #235 head `4dcfafbf9a0a8a493612f6649b5524f958a84f49`: Observer Validation #47698155880 SUCCESS; Pool Contract Validation #47698155922 SUCCESS; Pages Preview Smoke #47698155892 SUCCESS.
- Last known preview: https://preview-pass209.developer-cloud-pool.pages.dev ; D1 connected; pool not running, 0 runners, owner auth/admission/provider execution false, dispatch disabled.
- Issue #94 still requires four isolated Gemini children for current owner-directed qualification wave; Issue #96 has a later owner amendment saying four-Gemini-child requirement is not mandatory for initial launch/per-/next and first executor can be Claude Code + ECC + FCC after free route qualification. The current master user instruction still requests four roles; resolve this version conflict in a dedicated governance update before dispatch. No controller dispatch is authorized.
- Gemini dispatch NOT RUN; controller presence and gates not qualified.
- Contour A NOT ACCEPTED; Contour B BLOCKED.

## Tests and metrics
- No llm.asm build or inference benchmark performed.
- No Cloud Pool source code changed; no new tests executed.
- Prior exact-head CI remains green for #235 head above.
- Engineering time: NOT MEASURED.
- No defects introduced by runtime code in this pass; documentation-only decision.

## Next
Resolve effective GitHub branch protection. Then implement owner-authenticated, non-dispatching D1 task admission with replay protection and append-only audit. Treat llm.asm as optional future benchmark only after worker sandbox and admission contracts exist.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
