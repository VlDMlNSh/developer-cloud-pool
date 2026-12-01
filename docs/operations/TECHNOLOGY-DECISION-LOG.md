# Technology Decision Log — Cloud Development Pool

## TDL-2026-12-02-01 — Do not use Firecracker on standard GitHub-hosted runner

- Decision: REJECT for the measured standard runner; retain as a candidate for a separately authorized KVM-capable host.
- Evidence: PR #224 head `6d905df79408f65df0e9bcaf28da8ac20a37c99f`; run #46722543937; `/dev/kvm` exists but KVM read/write are unavailable to runner user; jailer absent.
- Rationale: device presence is not usable KVM; nested virtualization is not officially supported by GitHub-hosted runners.
- Prohibited workaround: chmod/chown, sudo device permission changes, or host-policy bypass.
- Status: VERIFIED for this runner configuration; not a universal statement about all runner products.

## TDL-2026-12-02-02 — Defer gVisor and bubblewrap on measured runner

- Decision: DEFER.
- Evidence: bubblewrap unavailable; unprivileged user and mount namespace probes unavailable; gVisor rootless guidance relies on user namespaces.
- Status: NOT QUALIFIED; no install or runtime trial.

## TDL-2026-12-02-03 — Evaluate Wasmtime only for WASI extensions

- Decision: WATCH / ADAPT candidate; not primary coding-agent runtime.
- Evidence: Wasmtime v51.0.0 release dated 2026-11-20; Apache-2.0 with LLVM exception; WASI preopened directories explicitly grant filesystem access; multiple recent security advisories require pinned, patched versions and dependency review.
- Fit: bounded WASI modules/plugins; does not replace a general shell/native development environment.
- Status: research verified; PoC, SBOM, artifact provenance and runtime security qualification NOT RUN.

## TDL-2026-12-02-04 — Keep GitHub-hosted runner as no-secret CI candidate

- Decision: retain as baseline candidate only.
- Evidence: PR #224 exact-head Runner Resource Probe and Pool Contract Validation both SUCCESS.
- Conditions: task process receives no provider secrets; model access only through a separately authorized broker; checkout credentials not persisted; least-privilege permissions; bounded workspace/network; durable state outside ephemeral runner.
- Status: capability measured; executor and model-routing qualification NOT VERIFIED.
