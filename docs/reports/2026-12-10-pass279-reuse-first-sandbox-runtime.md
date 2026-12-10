# Pass 279 — Reuse First evaluation for sandboxed browser runtime

Date: 2026-12-10

## Status

**RESEARCH / ARCHITECTURE DECISION: Docker-contained Agent Browser is the first candidate for a bounded offline sandbox proof. NOT IMPLEMENTED / NOT TESTED. Browser Worker remains NOT QUALIFIED. Contour A BLOCKED / NOT ACCEPTED.**

No runtime, workflow, firewall, package, helper, or host state was changed in this pass.

## Scope and target

- Repository: `VlDMlNSh/developer-cloud-pool`
- Canonical branch `Основной`: `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Working branch: `ops/agent-browser-runner-setup-2026-12-10`.
- Target SHA before this documentation pass: `fa2db0674c3cd60789f9e397589ae87a99a767eb`.
- PR #246: OPEN / DRAFT / UNMERGED; head `fa2db0674c3cd60789f9e397589ae87a99a767eb`; base `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`; 70 commits / 29 changed files; mergeable=false.
- PR #247: OPEN / UNMERGED; head `72addb0c12806b60f48e39920d627696cb7e563f`; base canonical `c0ab6a2e610901e3f070c59e895897416416c9a1`; 2 commits / 2 files; mergeable=true.
- PR #246 and #247 each have zero formal reviews. No merge or rebase was attempted.

## Current CI and governance read-back

- Agent Browser Runner Smoke [48508346513](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48508346513): completed SUCCESS on push, exact SHA `fa2db0674c3cd60789f9e397589ae87a99a767eb`; job [149019906761](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48508346513/job/149019906761): SUCCESS.
- All steps in that diagnostic workflow completed, including install, package metadata inspection, helper metadata inspection, read-only isolation probe, and local browser-control. This does not convert optional failed capability probes into a pass.
- PR-event workflow run for `fa2db0674c3cd60789f9e397589ae87a99a767eb`: none returned; exact-head PR CI NOT VERIFIED.
- Active ruleset [26550182](https://github.com/VlDMlNSh/developer-cloud-pool/rules/26550182) targets `refs/heads/Основной`, requires PR and review-thread resolution, has zero required approvals and no bypass actors.
- Issue #5 remains OPEN; browser worker acceptance gates remain unsatisfied.
- Issue #1 remains OPEN; dispatch remains fail-closed. Do not enable workers.
- Canonical workflow listing does not include `.github/workflows/gemini-batch-dispatch-controller.yml`; Gemini roles 1–3 NOT RUN. Claude Code on server 3 NOT VERIFIED.

## Reuse First — component evaluation

### Retain: Vercel Labs Agent Browser

- Project: https://github.com/vercel-labs/agent-browser
- License: Apache-2.0.
- Decision: REUSE, keep version 0.45.0 pinned for the existing harness.
- Reason: mature browser-control CLI, accessibility snapshots, task/session separation, native Linux binaries, version-matched skill instructions. No need to build a custom browser-control protocol.
- Constraint: Agent Browser is an automation/control layer, not a security boundary. It does not replace OS/browser sandboxing, egress controls, secret isolation, or audit.

### Candidate: Docker Engine container boundary on the ephemeral GitHub VM

- Docker Engine is a mature OCI container runtime already aligned with the GitHub-hosted Ubuntu job model.
- GitHub documents that standard hosted runners (except single-CPU slim runners) are fresh VMs. This repository is public; GitHub documents standard hosted runner usage as free and unlimited for public repositories.
- Microsoft Playwright's Docker guidance documents a non-root browser user plus a seccomp profile allowing the user-namespace syscalls `clone`, `setns`, and `unshare` to run Chromium with its sandbox.
- Decision: ADAPT as the first candidate for an isolated offline proof, not accepted as a production runtime.
- Important caveat: Microsoft explicitly says its published Playwright image is intended for testing/development and is not recommended for visiting untrusted websites. Therefore do not adopt that image as the production browser base. Reuse only its documented non-root + seccomp pattern; build a minimal pinned image around the required Agent Browser/Chromium dependencies after the offline proof.
- Host-level evidence currently shows unprivileged user namespaces unavailable and cgroup v2 delegation not writable. Container-level user-namespace behavior on this runner has not been tested; success must not be assumed.

### Defer: gVisor

- Mature open-source application-kernel sandbox, but adds a runtime layer and compatibility/provenance work.
- gVisor documentation states KVM requires KVM device access; its systrap platform can be used inside a VM, but this exact GitHub-hosted runner configuration and Chromium compatibility are NOT VERIFIED.
- Decision: DEFER; do not introduce another runtime before the simpler Docker/seccomp candidate is tested.

### Reject for this project constraint: Vercel Sandbox as primary executor

- Vercel documents a free included allocation of 5 active CPU hours/month, with metered pricing beyond the included allocation.
- Decision: REJECT as the primary pool runtime because the project requires free-tier-only operation without paid fallback. This is not a statement that the product is technically unsuitable.

### Reject: privileged Docker / weakened Chromium sandbox

- No `--privileged`, `--cap-add=SYS_ADMIN`, host networking, host IPC, exposed Docker socket to the browser worker, `--no-sandbox`, or unreviewed setuid helper activation.
- These are not acceptable shortcuts to make the smoke pass.

## Proposed qualification sequence (not executed)

1. Create a separate workflow on the working branch, with no secrets and `permissions: {}`.
2. Build or pull an immutable, digest-pinned minimal browser image; install Agent Browser 0.45.0 and its supported Chromium build as a non-root user.
3. Run one local synthetic HTML page inside a disposable container with `--network none`, `--read-only`, bounded tmpfs, bounded PIDs/memory/CPU, dropped Linux capabilities, and `no-new-privileges`.
4. Supply a reviewed seccomp profile derived from the documented Docker default with only the user-namespace syscall additions required by Chromium; keep AppArmor enabled and do not add SYS_ADMIN.
5. Assert Chromium reports its sandbox active and that the browser can produce the expected snapshot. Fail closed if the sandbox is disabled, if browser startup requires `--no-sandbox`, or if namespace creation is unavailable.
6. Verify the browser worker cannot reach host services, metadata endpoints, sibling jobs, or the public network in the offline test.
7. Only after the offline test passes, separately design an allowlist-enforcing egress proxy and test HTTPS redirects, DNS/IP resolution, private-address denial, bounded downloads, and artifact scrubbing. No unrestricted browser egress.
8. Obtain independent security review and exact-head PR CI before any Worker profile integration.

## Why no workflow was added yet

The evidence establishes a promising reusable pattern but not compatibility with the actual runner kernel. A workflow change that assumes Docker-in-container user namespaces work would be speculative. The next bounded implementation should be a fail-closed proof, not a production worker or a permission workaround.

## Metrics

- Actual engineering time: NOT MEASURED.
- Code/runtime changes: none.
- Documentation: one report, one checkpoint, and Context Window update planned in this pass.
- CI: smoke push SUCCESS on `fa2db0674c3cd60789f9e397589ae87a99a767eb`; PR-event CI NOT VERIFIED.
- Defects: host-level Chromium sandbox unavailable in separate-UID and network-namespace probes.
- Risks: container-level sandbox compatibility unknown; no egress policy; PR #246 stale base and mergeable=false; zero independent reviews.
- Completion percentage: NOT REPORTED.

## Next step

Implement only the offline Docker/seccomp sandbox proof on an ephemeral GitHub-hosted runner. Do not enable external browsing, worker dispatch, secrets, or persistent services. If user-namespace/Chromium sandbox activation cannot be proven, mark the candidate FAILED and evaluate the next architecture without weakening security.
