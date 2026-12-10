# Technology Watchlist — Cloud Development Pool

Last reviewed: 2026-12-02. Scope: Contour A only. Entries are research candidates, not authorization to install or dispatch.

| Technology | Latest evidence | Fit | Status | Gate / next proof |
|---|---|---|---|---|
| Firecracker | GitHub-hosted runner probe 2026-12-01: KVM node exists but runner user cannot read/write it; jailer absent | Strong microVM boundary only on a host with usable KVM | NOT QUALIFIED on standard hosted runner | Separate authorized host, KVM access, jailer, resource limits, provenance, isolation tests |
| gVisor | Rootless mode depends on user namespaces; runner user/mount namespaces unavailable | OCI syscall sandbox on compatible host | DEFER | Confirm supported host privilege/namespace model; pinned release, SBOM, advisory scan, PoC |
| bubblewrap | Probe reports binary and user/mount namespaces unavailable | Lightweight namespace sandbox | NOT AVAILABLE on measured runner | Re-evaluate only where required namespace support is explicitly available |
| Wasmtime | v51.0.0 released 2026-11-20; signed/immutable release; Apache-2.0 + LLVM exception | WASI plugin/extension sandbox, not full shell executor | WATCH / ADAPT | Pinned artifact, SBOM/advisories, WASI capability tests, filesystem escape tests, resource limits |
| GitHub-hosted ephemeral runner VM | Exact PR #224 read-only probe and contract CI passed | No-secret bounded CI task execution candidate | BASELINE CANDIDATE; executor NOT QUALIFIED | Separate broker for model access, no secret exposure to task code, least-privilege token, workspace and egress controls, durable state outside runner |

## Policy
- No floating tags or unpinned dependencies in execution paths.
- No install/adoption from this watchlist without pinned provenance, license review, SBOM/advisory scan, reproducible PoC, security review and rollback plan.
- A runner resource probe is not executor qualification.
- Never alter hosted runner device permissions or bypass host policy.
