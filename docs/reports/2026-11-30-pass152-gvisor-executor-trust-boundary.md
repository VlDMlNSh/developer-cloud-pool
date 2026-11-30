# Pass 152 — gVisor executor trust-boundary assessment

Date: 2026-11-30

## Target and scope

- Contour: A only.
- Target default `Основной` HEAD: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Scope: read-only source and trust-boundary review of Pass 148 artifact verification, Pass 150 Docker boundary and Pass 151 gVisor capability survey against the executor contract.
- No runtime installation, Docker daemon change, host policy change, container/VM launch, task code execution, secrets, provider calls or dispatch.

## Reuse First and source findings

### Artifact lifecycle (Pass 148 / PR #195)

The verifier opens the final artifact component with `O_RDONLY | O_NOFOLLOW`, uses `fstat` before and after reading, and hashes bytes read from that same descriptor. This is materially stronger than a separate pathname check followed by `readFile(path)`. It does not pin parent-directory ancestry, and metadata snapshots do not prevent every hostile concurrent in-place mutation. The contract still requires a workspace made immutable to the worker before verification (writer termination + workspace ownership/permission transition) or a separately qualified OS path-resolution primitive. Descriptor-bound hashing alone is not a complete artifact trust boundary.

### Docker boundary (Pass 150 / PR #201)

The probe checks useful defense-in-depth controls: network mode none, read-only root filesystem, all capabilities dropped, no-new-privileges, non-root UID, PID/memory/CPU limits and one explicit artifact bind mount. The probe itself explicitly warns that access to the rootful host Docker daemon is host-root-equivalent. The container shares the host kernel. Therefore a workflow job with daemon control is not isolated from the host merely because the created container has a constrained configuration. It is a configuration probe, not CODE executor qualification.

### gVisor routes (Pass 151 / PR #203)

- Rootless runsc: NOT AVAILABLE / NOT VERIFIED on this runner. Pass 149 observed user namespace mapping denied with `Operation not permitted`; Pass 151 confirms runsc is absent/unregistered. Rootless runsc depends on user namespaces.
- KVM platform: BLOCKED. `/dev/kvm` exists but is neither readable nor writable by the workflow identity; KVM ioctl was NOT RUN.
- Rootful Docker + runsc: NOT RUN. It requires installing runsc, editing Docker daemon runtime configuration and restarting the daemon. This introduces host-daemon mutation and does not remove the daemon's host-root-equivalent authority from the workflow job.
- gVisor default systrap does not require KVM, but that fact does not remove the rootless user-namespace requirement or authorize a rootful daemon integration on a shared runner.

## Decision

REUSE gVisor/runsc as the preferred upstream OCI-runtime candidate; do not build a bespoke syscall virtualization layer. However, no safe no-host-policy-change route is evidenced on the standard GitHub-hosted Ubuntu 24.04 runner. No gVisor execution route is QUALIFIED.

The external capability gap is a dedicated, disposable, owner-authorized runner image/host where runsc is preinstalled and pinned; runtime registration is controlled outside untrusted job context; and isolation, egress denial, cgroups/resource limits, secret-free task identity, artifact export, teardown and attestation can be independently tested. Do not try to simulate this by mutating a shared runner daemon inside a PR job.

## Verification and governance

- Pass 151 PR #203: OPEN/DRAFT/UNMERGED; head `d4eb07ea78496d7c6410b7022685af232c0d69cb`; exact-head Pool Contract Validation run [46489779415](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46489779415), job `142098916019`: SUCCESS. The job steps for dispatch-disabled assertion, YAML parse, pool contract validator and read-only survey completed successfully.
- Pass 151 PR #204: OPEN/DRAFT/UNMERGED; docs head `3bd6dae35f7079871c2a44c1ca1bba473f7a071d`.
- Formal reviews on PR #203 and #204: 0 / 0. No merge.
- Current detailed ruleset and persistent `POOL_DISPATCH_ENABLED` value: NOT VERIFIED in this pass.
- D1: NOT RUN (no ledger changes). Gemini roles: NOT RUN. Claude Code: NOT RUN.
- Secrets read: 0; provider/model calls: 0; dispatches: 0; untrusted workloads executed: 0; runtime installs: 0; daemon/host policy changes: 0; deployments/merges/production mutations: 0; paid resources: 0.

## Status

- Source trust-boundary assessment: VERIFIED.
- gVisor runtime fit: NOT QUALIFIED.
- CODE executor: NOT QUALIFIED.
- Contour A: BLOCKED / NOT ACCEPTED.
- Contour B: DEFERRED.
- Actual engineering time: NOT MEASURED.

## Next bounded step

Assess a free, owner-authorized dedicated runner substrate and its real entitlement/cost boundary. If none is available without billing or identity mixing, record the hosting/runtime gap and continue only with synthetic, fail-closed contract work. Do not execute untrusted code.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
