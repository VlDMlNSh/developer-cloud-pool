# ADR-0211 — Evaluate llm.asm for Cloud Pool

Date: 2026-12-06
Status: **ACCEPTED AS RESEARCH INPUT; NOT ADOPTED AS RUNTIME**.

## Source snapshot

- Upstream: https://github.com/alesha-pro/llm.asm
- Reviewed main SHA: `4329d9dd47dbe6484dba1863e0409ae3583f8409`
- GitHub metadata: MIT license, Assembly, active repository; metadata readback reported 6,344 stars and 931 forks at review time.
- Root source tree contains `01-qwen3-inference`, `02-baremetal-os`, `03-minigpt-train`, and additional experimental projects.
- No source was cloned, built, executed, or copied in this pass.

## Important correction to supplied description

The supplied summary describes the initial Qwen3-0.6B / 14,712-byte inference build and a bare-metal OS. Current upstream `main` README has materially expanded and changed:
- The separate Linux Qwen3-0.6B inference README reports a 33,248-byte stripped static ELF for FAST_Q8=1, with 631,872-byte BSS.
- Q8_0 model weights are reported as approximately 613.66 MiB; Q4_K is reported as approximately 404 MiB. The small ELF does not imply a small model or low RAM usage.
- The current flagship README describes a bare-metal UEFI Ring-0 GPU system using Qwen4-35B-A3B and RTX 3090, not merely the original 0.6B CPU demo.
- Performance figures are upstream author claims. They are not independently reproduced by Cloud Pool and must not be used as capacity commitments.

## Security and operational assessment

The upstream `SECURITY.md` explicitly documents:
- Bare-metal kernel, NIC driver, GPU driver and inference engine share a privileged address space.
- The TCP/IPv4 interface serves plaintext HTTP on port 8080.
- Bearer credentials may be replayed by an observer until reboot.
- If remote tools are enabled at the local console, every bearer-token holder can use the current model-driven tools, including changing RAM apps and the editable web preview.
- The security policy recommends a trusted isolated LAN or an authenticated encrypted tunnel.

These are explicit limitations of the bare-metal appliance architecture. It is not an acceptable multi-tenant Cloud Pool worker, control plane, credential boundary, or production executor.

## Reuse First decision

| Component | Decision | Rationale |
|---|---|---|
| `01-qwen3-inference` Linux static ELF | **OPTIONAL BENCHMARK CANDIDATE ONLY** | MIT; compact dependency-free executable, but requires x86-64 AVX2/FMA/F16C (or documented alternate build), NASM/binutils for build, and hundreds of MiB of model weights. No runner CPU feature, memory, throughput, or quality qualification has been done. |
| `02-baremetal-os` | **DO NOT ADOPT** | Requires specific UEFI/GPU hardware; shared Ring-0 trust domain and plaintext HTTP bearer-token interface are unsuitable for cloud multi-tenancy. |
| `03-minigpt-train` | **DO NOT ADOPT IN THIS PHASE** | Separate experimental training project; not needed to establish authenticated admission, worker isolation or routing. |
| Qwen3-0.6B as coordinator/security reviewer | **REJECT** | Too small to assume reliable repository reasoning, tool orchestration, security auditing or autonomous policy decisions. |
| Architecture/performance claims | **RESEARCH INPUT ONLY** | Need independent reproducible benchmarks on our actual free runner/hardware and evaluation dataset. |

## Cloud Pool integration constraints

1. Do not add this project as a dependency, submodule, binary, runner image or privileged executor.
2. Keep provider/model routing independent of the inference runtime. A future local model is an optional low-trust endpoint behind the same policy and quota layer.
3. If a later benchmark is authorized, run only the Linux inference binary in an ephemeral, unprivileged, network-restricted sandbox with read-only model artifacts, CPU/memory/time limits, no secrets, no repository write token, and no outbound access.
4. Benchmark must record exact upstream SHA, build flags, CPU flags, model artifact digest, quantization, RAM, tokens/s, latency, context limits, error rate and quality results.
5. The benchmark must compare task quality against the project's actual baseline. Throughput alone does not qualify a model for agent work.
6. No GPU/bare-metal hardware procurement or paid runner fallback is authorized.
7. No integration work begins before Contour A's core admission, isolation, state, quotas, audit and governance foundations qualify.

## Conclusion

The useful part is a possible MIT-licensed, self-hosted CPU inference benchmark for a future optional model endpoint. It does not solve Cloud Pool's current critical path and must not distract from owner authentication, durable task admission, executor isolation and governance. Contour B remains blocked until Contour A is ACCEPTED.
