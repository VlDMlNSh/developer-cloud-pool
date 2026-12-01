# Pass 174 — sandbox runtime reuse review (2026-12-02)

Status: RESEARCH VERIFIED / RUNTIME ADOPTION NOT VERIFIED / DISPATCH NOT RUN.

## Execution contract
- Cloud Pool default branch: `Основной`
- Frozen default target SHA: `34e8c055d20874966382a9de1b0c4ed341a667d2`
- Working documentation branch: `docs/next-agent-pool-operating-model-2026-12-01`
- Working documentation base PR: #219 (OPEN / DRAFT / UNMERGED)
- Scope: reconcile Pass 173 runner evidence; assess OSS sandbox alternatives against measured GitHub-hosted runner capabilities; record one reuse decision.
- Prohibited: permission changes, sudo-based host-policy bypass, KVM device changes, VM launch, package installation, agent/provider execution, secret reads, dispatch, merge, deployment, production writes, Contour B.

## Verified baseline
Default branch HEAD was read from the GitHub commit API as `34e8c055d20874966382a9de1b0c4ed341a667d2`. MediaHub OS main HEAD was `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`.

PR #224:
- URL: https://github.com/VlDMlNSh/developer-cloud-pool/pull/224
- Head: `6d905df79408f65df0e9bcaf28da8ac20a37c99f`
- Base: `34e8c055d20874966382a9de1b0c4ed341a667d2`
- State: OPEN / DRAFT / UNMERGED; mergeable=true; formal reviews=0.
- Runner Resource Probe run #46722543937, job #142911586219: SUCCESS.
- Pool Contract Validation run #46722543970, job #142911586493: SUCCESS.
- Exact-head check-runs: 2/2 SUCCESS. Combined legacy commit status endpoint: pending with zero contexts; the check-runs endpoint is the actual evidence used here.
- Contract log: dispatch gate `POOL_DISPATCH_ENABLED=false`; YAML parse PASS; pool security validator PASS; `POOL_CONTRACT_VALIDATION=PASS`.

## Runner measurements
The exact-head Runner Resource Probe log records:
- Ubuntu 24.04.5 LTS, x86_64, Linux 7.0.0-1018-aws.
- 4 vCPU; 15 GiB RAM; approximately 14 GiB available at sample.
- 145 GiB root filesystem; approximately 88 GiB available in this job.
- `/dev/kvm` exists (root:kvm, mode 0660), but runner user has `KVM_READ=NO` and `KVM_WRITE=NO`.
- AMD SVM CPU flag exposed.
- Passwordless sudo reported YES; this is not permission to change host policy and was not used for privilege escalation or device access.
- cgroup v2 controllers include cpuset, cpu, io, memory, hugetlb, pids, rdma, misc and dmem.
- Current-process seccomp reported inactive or unknown.
- Firecracker jailer absent.
- Prior same-runner-image evidence recorded bubblewrap, user namespaces and mount namespaces unavailable.
- No VM or sandbox runtime was launched.

Conclusion: Firecracker is NOT QUALIFIED on the standard GitHub-hosted runner. KVM device presence is not usable KVM capability. Do not chmod/chown the device, invoke sudo to bypass runner policy, or attempt nested VM execution. GitHub documentation states nested virtualization on hosted runners is not officially supported and is experimental.

## Reuse First — technology assessment

### Firecracker — REJECT for this runner / retain as host-qualified candidate
- Strength: mature microVM isolation model and potentially useful for a dedicated KVM-capable executor host.
- Evidence: runner lacks user access to KVM; jailer is absent; nested virtualization is not officially supported on GitHub-hosted runners.
- Decision: no installation or launch on this runner. Revisit only on a separately authorized host with usable KVM, jailer, resource controls, and independently verified host policy.

### gVisor — DEFER for this runner
- Strength: syscall-interposition sandbox with OCI integration.
- Constraint: official rootless guidance relies heavily on user namespaces; this runner's user and mount namespace probes failed. Rootful installation/runtime configuration is not authorized by this pass and would not be inferred from passwordless sudo.
- Decision: no install or runtime trial. Re-evaluate only on a host where the required namespace and privilege model is explicitly supported.

### bubblewrap — NOT AVAILABLE
- Runner probe found `bwrap` absent and user/mount namespaces unavailable.
- Decision: no apt install, no privilege workaround, no adoption claim.

### Wasmtime 51.0.0 — WATCH / ADAPT for WASI extensions only
- Upstream: https://github.com/bytecodealliance/wasmtime
- Latest observed release: v51.0.0, published 2026-11-20; GitHub release page reports immutable release and verified signature.
- License: Apache-2.0 with LLVM exception (review actual LICENSE before vendoring).
- Security posture: upstream published multiple security advisories in November 2026, including filesystem sandbox and runtime/compiler issues. A current release is not a substitute for a pinned dependency/SBOM/advisory audit.
- Security model: WASI programs have no filesystem access by default; the embedder explicitly preopens directories and can select read-only or mutable access.
- Fit: potentially suitable for bounded WASI-compatible extensions, deterministic transforms, or plugin-style tasks. It does NOT provide a general shell, arbitrary native toolchain, or drop-in coding-agent executor.
- Decision: WATCH / ADAPT candidate only. No package install, no PoC, no binary execution, no dependency adoption, no runtime qualification. Any future PoC must pin a verified release/artifact, preopen only task-scoped directories, disable ambient host capabilities, set memory/fuel/time limits, test path traversal and guest escape cases, and scan the complete dependency graph.

### GitHub-hosted ephemeral runner VM — retain as current baseline candidate, not yet qualified executor
- Existing GitHub Actions jobs already run in disposable hosted VMs and the read-only probe proves the available resource envelope.
- The VM boundary does not by itself qualify the worker architecture: secrets must remain outside untrusted task processes; repository permissions must be least-privilege; checkout credentials must not persist; model access must be mediated by a separately authorized broker; task inputs/outputs and network egress still require explicit controls.
- Decision: keep as a candidate for no-secret, bounded CI execution. Do not equate this with ACCEPTED agent isolation or a qualified model executor.

## Technology decision
1. Do not pursue Firecracker on standard GitHub-hosted runners under the measured configuration.
2. Do not pursue rootless gVisor or bubblewrap on this runner until namespace prerequisites are available through an authorized host configuration.
3. Keep Wasmtime on the watchlist for WASI-only extension workloads; do not use it as the primary Claude Code / coding-agent runtime.
4. Prioritize a current-default-based durable admission/lease/fencing/recovery integration and an independently qualified execution boundary. Keep dispatch fail-closed.

## Governance and agent status
- Active ruleset #26550182 targets `refs/heads/Основной`, enforcement active, requires PR and review-thread resolution, has 0 required approvals and no bypass actors.
- Direct branch-protection endpoint returned 403 (NOT VERIFIED); ruleset details were readable.
- PR #219 (documentation continuation) remains OPEN / DRAFT / UNMERGED; exact-head check-runs were 0 at this inspection; CI NOT RUN for its docs-only head. Formal reviews=0.
- PR #224 remains OPEN / DRAFT / UNMERGED; formal reviews=0. No merge performed.
- Gemini Agents 1–3: NOT RUN in this chat pass. Chat message did not trigger the GitHub issue_comment controller. No workflow_dispatch or alternate transport used.
- Claude Code: NOT RUN. No qualified host session.
- Secrets read: 0. Provider calls: 0. Agent executions: 0. Deployments: 0.

## OSS / technology sources
- GitHub-hosted runner documentation: https://github.com/github/docs/blob/main/content/actions/concepts/runners/github-hosted-runners.md (nested virtualization is not officially supported).
- gVisor rootless constraints: https://gvisor.dev/docs/user_guide/rootless/
- gVisor install/runtime requirements: https://gvisor.dev/docs/user_guide/install/
- Wasmtime releases: https://github.com/bytecodealliance/wasmtime/releases/
- Wasmtime license: https://github.com/bytecodealliance/wasmtime/blob/main/LICENSE
- Wasmtime security advisories: https://github.com/bytecodealliance/wasmtime/security/advisories
- Wasmtime WASI preopened directory API: https://docs.wasmtime.dev/c-api/wasi_8h.html

## Metrics
- Runner jobs measured on exact PR head: 2; both SUCCESS.
- Measured CPU: 4 vCPU; RAM: 15 GiB; root disk: 145 GiB.
- Usable KVM access: no.
- Namespace/bubblewrap isolation: unavailable on measured runner.
- Qualified agent executors: 0 established by this pass.
- Gemini/Claude/provider calls: 0.
- Performance delta: NOT MEASURED; this pass is a capability and reuse assessment, not a throughput benchmark.
- Actual engineering wall time: not instrumented; do not infer active work hours.
- Defects: no new code defect introduced; key architectural blocker confirmed.

## Next mission
Pass 175: perform a bounded current-default integration audit of Issue #140 / PR #218. Freeze the current default SHA; map the existing D1 admission, trusted event context, lease, fencing and recovery modules; compare PR #218's stacked base with default; identify the smallest safe current-base integration slice. No hosted D1 writes, secrets, dispatch, provider calls, merge or deployment. Keep execution authorization false.
