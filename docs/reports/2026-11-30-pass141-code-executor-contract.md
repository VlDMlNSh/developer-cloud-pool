# Pass 141 — minimal isolated CODE executor contract

Date: 2026-11-30  
Status: VERIFIED — contract design and current exact-head CI. Executor runtime and free model route remain NOT QUALIFIED. Contour A remains BLOCKED / NOT ACCEPTED.

## Target and scope

- Repository: `VlDMlNSh/developer-cloud-pool`
- PR #188 documentation HEAD at pass start: `cd1167d4d8402a2259cc4ec6b4aeb37785cd5865`
- Default branch `Основной`: `565404f84b6b86afb4dc2d8fa939341f42df6eca`
- Exact CI merge-result: `a44d14e` (merge of `cd1167d8402a2259cc4ec6b4aeb37785cd5865` into default branch).
- Scope: refresh PR/CI/governance; define a minimum executor boundary contract and qualification tests; update report/checkpoint/Context Window.
- No runtime implementation, dependency changes, provider calls, secrets, dispatch, runner launch, hosted D1 writes, deployment, merge or production mutation.

## Repository and exact-head CI refresh

- PR #188 remains OPEN / DRAFT / UNMERGED.
- Current PR head at pass start: `cd1167d8402a2259cc4ec6b4aeb37785cd5865`.
- Default branch: `565404f84b6b86afb4dc2d8fa939341f42df6eca`.
- Exact merge-result checked by both latest CI jobs: `a44d14e` (log line: `HEAD is now at a44d14e Merge cd1167...`).
- Pool Contract Validation run [46467957028](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46467957028), job `142021761816`: SUCCESS; worker dispatch invariant passed; YAML/security checks passed; CLI 5/5, contract tests 42/42.
- Isolated D1 Ledger Proof run [46467957161](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46467957161), job `142021723855`: SUCCESS; all job steps completed. Previous validated test inventory remains 9 files / 140 tests; this run was successful on the new docs HEAD merge-result.
- Formal PR reviews: 0. Owner comment #6974279341 defers independent/external reviews until operational readiness; no review requested.
- Default-branch trusted `.github/workflows/next-event-controller.yml`: NOT FOUND at last verified check; live activation NOT RUN.

## Minimal executor contract (design; not implementation)

### Trust boundary and lifecycle

1. **Admission**: accept only a controller-authenticated, canonical task envelope. Reject unknown fields, oversized values, invalid IDs, stale target SHA, non-allowlisted profile, missing approval, duplicate task identity or invalid envelope digest. Task text is data, never a workflow name, shell fragment, path, permission or arbitrary command.
2. **Workspace**: create a unique disposable workspace for one task. Checkout only the exact authorized repository and 40-character target SHA. No shared writable workspace, host home mount, Docker socket, runner credential mount or cross-task cache.
3. **Identity and permissions**: start with no provider secrets and no write-capable GitHub token. If a future task needs a narrowly scoped capability, issue it only after admission, for one task, for the shortest feasible lifetime; never expose it to model-generated shell environment or logs.
4. **Execution profile**: immutable allowlisted image/runtime digest, fixed entrypoint, fixed environment, bounded CPU/memory/disk/process count/wall time/output size, non-root user, read-only root filesystem where feasible, explicit writable task directory, dropped Linux capabilities, seccomp/AppArmor or equivalent host policy. Network is disabled by default; any allowlisted egress is explicit, destination-scoped and independently tested.
5. **Result**: return structured status, exit code, start/end timestamps, resource measurements, target SHA, runtime/image digest, artifact manifest, per-artifact SHA-256 and bounded logs. Do not return secrets, arbitrary host paths or unbounded output.
6. **Teardown**: terminate process group/container on timeout or cancellation; revoke task capabilities; remove workspace and ephemeral volumes; ensure no task process remains. Teardown failure is a failed task and blocks reuse of the runner.
7. **Audit**: append an immutable event record for admission, approval identity, lease/fencing token reference, runtime digest, task start/finish, artifact digests, timeout/cancel and teardown. Do not log secret values or bearer tokens.

### Canonical envelope (version 1 design)

Required fields:
- `schema_version`: fixed integer `1`.
- `task_id`: immutable UUID/ULID assigned by trusted controller.
- `repository_id` and `repository_full_name`: numeric ID plus canonical owner/name.
- `target_sha`: exact 40-character commit SHA.
- `profile_id`: enum mapped to a reviewed immutable runtime profile; never free-form.
- `approval_ref`: immutable approval/event identity from trusted control plane.
- `issued_at`, `expires_at`: UTC timestamps; short maximum lifetime; reject expired/future-skewed envelopes.
- `input_manifest`: bounded list of file references/digests, not arbitrary local paths.
- `limits`: selected only from controller-owned presets; executor rejects caller-supplied limit increases.
- `envelope_digest`: canonical serialization digest, recomputed by executor.

Forbidden fields:
- arbitrary `command`, `shell`, `workflow`, `image`, `entrypoint`, `env`, `mounts`, `network`, `permissions`, `token`, `secret`, `host_path`, or caller-selected runner labels.
- Model prompt output may propose a patch or bounded action request, but it cannot mutate admission policy or these forbidden fields.

### Result envelope

- `schema_version`, `task_id`, `target_sha`, `runtime_digest`, `status`, `exit_code`, `started_at`, `finished_at`.
- `resource_usage`: peak RSS, CPU time, workspace bytes, output bytes, elapsed time.
- `artifacts[]`: relative path within export root, media type, byte size, SHA-256; no absolute paths, symlinks escaping export root, devices, sockets or special files.
- `log_digest`, bounded sanitized log reference, `teardown_status`, `audit_event_id`.
- Export only after path normalization, symlink checks, size/count limits and digest recomputation.

### Fail-closed state machine

`RECEIVED → VALIDATED → APPROVED → LEASED → RUNNING → COLLECTING → TEARDOWN → SUCCEEDED|FAILED|CANCELLED`

- Any invalid envelope, stale SHA, duplicate/replayed task, expired approval, lease/fencing mismatch, resource limit, output overflow or runner-policy mismatch transitions to FAILED without execution or export.
- A lease loss fences the worker immediately; stale workers cannot publish artifacts or status.
- Cancellation and timeout kill the full process tree before the workspace is eligible for cleanup.
- Recovery reconciles durable task state and outbox idempotency; never reruns a task merely because a delivery acknowledgement was lost.

## Required adversarial qualification tests

- Envelope mutation: unknown fields, invalid digest, duplicate ID, expired/future approval, wrong repo ID/name, wrong target SHA, wrong profile, oversized payload.
- Authority: replayed approval, wrong owner, missing approval, stale lease, fencing token rollback, duplicate outbox delivery.
- Workspace: cross-task file visibility, host path traversal, symlink escape, hardlink escape, workspace reuse, cleanup failure.
- Process: timeout, child-process survival, fork bomb/resource exhaustion, signal handling, cancellation race.
- Network: no egress by default; blocked DNS/HTTP; only explicitly approved destination can connect; no metadata-service or host-network access.
- Secrets: environment and filesystem do not contain credentials; logs/artifacts do not leak canary values; runner token is absent or read-only and unavailable to model-generated subprocesses.
- Artifacts: tampered digest, path traversal, symlink/device/socket, excessive file count/size, partial upload, duplicate upload and replay.
- Recovery: worker crash at every state transition; lease expiry; outbox delivery retry; idempotent reconciliation; no stale result accepted.
- Measurement: cold startup, peak RSS, CPU, disk, wall time, output size and teardown duration; report actual measurements, not estimates.

## Reuse First — updated candidate disposition

- **mini-SWE-agent**: MIT; latest release listing surfaced v2.4.6 and upstream activity through 2026-11-23. Its project dependencies include LiteLLM; current metadata explicitly excludes compromised LiteLLM 1.82.7 and 1.82.8. It is a small agent implementation, not an isolation boundary. Decision: **REUSE agent loop only after pinned dependency/SBOM review; pair with a separately qualified executor sandbox**. No provider calls or package install performed.
- **SWE-ReX**: MIT; upstream v1.4.0 release adds Daytona backend, remote runtime stability and Podman support. It can be the execution adapter, but Docker/Podman/remote backend security and free-host availability remain separate gates. Decision: **candidate adapter; defer runtime**.
- **OpenHands Agent Canvas**: official docs recommend Docker sandbox, but self-hosting docs warn that an exposed agent server grants filesystem, command and network access to callers. Requires hardened ingress/authentication, private binding/firewall and persistent host. Decision: **reuse UI/control-plane concepts; defer runtime until host and ingress are qualified**.

No component is accepted as the complete executor: agent logic, sandbox, controller, authority and audit remain separate trust domains.

Upstream sources:
- mini-SWE-agent releases: https://github.com/SWE-agent/mini-swe-agent/releases
- mini-SWE-agent dependency metadata: https://github.com/SWE-agent/mini-swe-agent/blob/main/pyproject.toml
- SWE-ReX release v1.4.0: https://github.com/SWE-agent/SWE-ReX/releases
- SWE-ReX repository: https://github.com/SWE-agent/swe-rex
- OpenHands Docker sandbox: https://github.com/OpenHands/docs/blob/main/openhands/usage/sandboxes/docker.mdx
- OpenHands self-hosting security warning: https://github.com/OpenHands/OpenHands/blob/main/docs/SELF_HOSTING.md

## Qualification decision

- Executor contract: **DESIGNED / NOT IMPLEMENTED**.
- Synthetic runner execution: **NOT RUN** (no workflow/code change in this pass).
- First CODE executor: **NOT QUALIFIED**.
- One permitted free model route: **NOT QUALIFIED**; account/quota/eligibility NOT VERIFIED.
- Gemini roles: **NOT RUN**; controller/gates not qualified.
- DSH: **NOT QUALIFIED**; retain manual, credential-free, no-model-call smoke only.
- Security findings: existing zizmor high `dangerous-triggers` and low `adhoc-packages` remain unsuppressed.
- No secrets read, provider calls, dispatches, executor launches, hosted D1 writes, deployments, merges, production mutations or paid resources.

## Metrics and maturity

- Pass 141 active engineering time: NOT MEASURED. Historical cumulative actual time: NOT MEASURED / NOT RECOVERABLE.
- Remaining estimate: 52–95 focused engineering hours, LOW–MEDIUM confidence; unchanged because no runtime qualification gate closed.
- CI: 2/2 current PR-head runs SUCCESS; exact merge-result `a44d14e`; Pool Contract 47 tests total across CLI + contract; D1 proof workflow SUCCESS.
- New runtime code/dependencies: 0 / 0. Tests added: 0. Documentation artifacts: report, checkpoint, Context Window.
- Stage 2/7 VERIFIED local integration proof; Stage 3 runtime/governance qualification BLOCKED.
- Contour A BLOCKED / NOT ACCEPTED; Contour B DEFERRED.

## Next bounded pass

Implement the smallest synthetic executor harness using an ephemeral GitHub-hosted runner, no secrets, no provider calls and no write permissions. It must prove workspace isolation, timeout/process-tree teardown, artifact digest validation, bounded output and no-network default. Use a controller-owned static test task, never issue/comment text as commands. Measure resource usage and cleanup. Keep DSH out of the trusted executor path until lockfile/integrity and sandbox evidence exist.

## Canonical links

- PR #188: https://github.com/VlDMlNSh/developer-cloud-pool/pull/188
- Context Window: https://github.com/VlDMlNSh/developer-cloud-pool/blob/feat/pass124-readonly-owner-next-controller-2026-11-28/docs/context/GITHUB-CONTEXT-WINDOW.md
- MediaHub canonical map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
