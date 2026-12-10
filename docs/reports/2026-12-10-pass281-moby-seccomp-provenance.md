# Pass 281 — Moby seccomp provenance pin and Docker proof gate

Date: 2026-12-10

## Status

**VERIFIED: exact-head workflow evidence and immutable upstream seccomp provenance. BLOCKED: Docker/Chromium sandbox proof not run. Browser Worker NOT QUALIFIED. Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.**

This was a documentation/provenance pass. No runtime, workflow, seccomp policy, host, firewall, namespace, helper, production or persistent-state change was made.

## Target and scope

- Repository: `VlDMlNSh/developer-cloud-pool`
- Working branch: `ops/agent-browser-runner-setup-2026-12-10`
- Target SHA: `ef06ebd2fdd14d4d3bb46fc90115b7b35d503bcf`
- Canonical `Основной`: `c0ab6a2e610901e3f070c59e895897416416c9a1`
- DoD: reconcile exact-head CI logs; pin and inspect a current upstream seccomp source; verify immutable commit, license and SHA-256; update report/checkpoint/Context Window; do not weaken runtime policy or merge.

## Exact-head CI evidence

- Agent Browser Public Web Browse run [48509917620](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48509917620), job [149025268118](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48509917620/job/149025268118): SUCCESS on exact target SHA. Log evidence: curated domain and public DNS preflight accepted `https://example.com/`; click/fill/eval denials passed; off-list `iana.org` navigation denial passed; bounded page snapshot length 1,284 characters. No credentials, cookies, saved state, downloads or uploads used.
- Agent Browser Runner Smoke run [48509917634](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48509917634), job [149025268092](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48509917634/job/149025268092): SUCCESS on exact target SHA. Agent Browser 0.45.0 and Chromium installed; ordinary local browser control passed.
- The smoke log records separate-UID Chromium and Chromium in an isolated loopback-only network namespace as UNAVAILABLE due fatal `No usable sandbox!`. Runner UID 1001; unprivileged user namespaces unavailable; bubblewrap absent; cgroup v2 root/subtree delegation not writable. No network-control mutations, helper activation or `--no-sandbox`.
- These green workflows do not prove Chromium isolation. The smoke workflow explicitly records unsupported probes as UNAVAILABLE while completing successfully.

## Reuse First — upstream provenance

Retain Vercel Labs Agent Browser Apache-2.0 pinned 0.45.0. For the seccomp baseline, the current Docker/Moby source is preferable to a mutable branch URL or an old copied profile:

- Repository: https://github.com/moby/profiles
- Immutable source: https://github.com/moby/profiles/blob/9ee3204f0d0cfa19ca2c6a7b0fcf5a2b353954ae/seccomp/default.json
- File: `seccomp/default.json`
- Commit: `9ee3204f0d0cfa19ca2c6a7b0fcf5a2b353954ae`, committed 2026-11-10; GitHub reports signature verification `verified=true`, reason `valid`.
- Git blob SHA: `9c0fcd1c2ab524e1044af172b003b8b5563388f5`
- File size: 18,182 bytes
- SHA-256: `3320527d4568265ac97a077609b1bfd4cfd0d789eeb9239b7e094b1526675406`
- License at the same immutable revision: Apache License 2.0; LICENSE blob SHA `d645695673349e3947e8e5ae42332d0ac3164cd7`.

The profile parses as JSON, defaults to `SCMP_ACT_ERRNO`, and contains 62 syscall rules. Its namespace-related policy includes a CAP_SYS_ADMIN-conditional allow for `setns` and `unshare`; `clone` has constrained argument rules. This baseline is pinned and hash-verified, not yet adapted for a non-root Chromium sandbox.

The Playwright Docker documentation describes adding `clone`, `setns`, and `unshare` allowances, but the complete Playwright profile's only path-history commit is dated 2021-01-03. That old file contains an unconditional allow rule for all three syscalls. I do not adopt that rule blindly: it broadens the syscall surface and requires a separate review of arguments, container capabilities, user namespaces and host AppArmor behavior. The Playwright prebuilt image remains rejected as a production base; its docs say it is not recommended for untrusted websites.

## Why the Docker proof remains NOT RUN

A pinned current baseline solves provenance, not the policy decision. The missing step is to determine the smallest syscall allowance that supports Chromium's user-namespace sandbox without opening unrelated namespace operations. The runner-level probe already shows unprivileged user namespaces unavailable outside Docker; a Docker seccomp override may not override host AppArmor/kernel restrictions.

Do not use `seccomp=unconfined`, `apparmor=unconfined`, `--privileged`, `SYS_ADMIN`, host networking/IPC, `--no-sandbox`, or an unreviewed setuid helper. The next proof must be offline-only, use a synthetic local fixture, non-root UID, dropped capabilities, no-new-privileges, read-only root filesystem, bounded tmpfs/PIDs/resources and `--network none`. First prove user-namespace creation, then verify Chromium launches with its sandbox active. If host policy blocks it, stop and record the candidate FAILED rather than relaxing host controls.

## Governance and dispatch

- PR #246 OPEN/DRAFT/UNMERGED; head `ef06ebd2fdd14d4d3bb46fc90115b7b35d503bcf`; base `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`; 73 commits / 33 changed files; mergeable=false; formal reviews 0; review threads 0.
- PR #247 OPEN/UNMERGED; head `72addb0c12806b60f48e39920d627696cb7e563f`; base canonical; 2 commits / 2 files; mergeable=true; formal reviews 0; review threads 0.
- Ruleset 26550182 active for `refs/heads/Основной`: PR required, review-thread resolution required, approvals configured 0, bypass actors none. Classic branch API reports `protected=false`; keep discrepancy explicit.
- Issues #1 and #5 OPEN. Canonical `.github/workflows/gemini-batch-dispatch-controller.yml` absent; Gemini roles 1–3 NOT RUN. Claude Code server 3 NOT VERIFIED. No dispatch attempted.

## Metrics and defects

- Runtime/workflow/code changes: 0.
- Docs changes: report, checkpoint, Context Window.
- Exact-head workflows: 2/2 SUCCESS.
- Sandbox probes: local browser control PASS; separate-UID and isolated-netns Chromium UNAVAILABLE.
- Actual engineering time: NOT MEASURED. Completion percentage: NOT REPORTED.
- Defect/risk: diagnostic CI is green while sandbox prerequisites remain unavailable; do not promote CI green to a qualification claim.
- Critical path: minimally scoped namespace syscall policy → offline Docker userns proof → Chromium sandbox proof → independent security review → PR/governance gates → worker qualification.

## Next step

Review a narrowly scoped namespace-syscall extension to the pinned Moby profile. Then implement a separate fail-closed offline Docker proof. No external egress until both user-namespace creation and Chromium sandbox activation are demonstrated. If host-level controls deny the operation, stop without weakening them.

Canonical MediaHub architecture map (reference only; no Contour B work): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md

