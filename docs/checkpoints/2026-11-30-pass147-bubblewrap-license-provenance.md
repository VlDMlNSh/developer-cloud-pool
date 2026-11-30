# Pass 147 checkpoint — Bubblewrap license and artifact-provenance correction (2026-11-30)

## Target and scope
- Target PR #188, branch `feat/pass124-readonly-owner-next-controller-2026-11-28`; starting HEAD `c5f489a3606cce2751e4fd518a9de0c664736579`.
- Default branch `Основной`: `565404f84b6b86afb4dc2d8fa939341f42df6eca`.
- Bounded Reuse First follow-up: resolve the exact Bubblewrap license and release-artifact provenance before any capability probe or adoption.
- No runtime/code/dependency changes, no dispatch, no secrets, no provider calls, no merge/deploy/production mutation.

## Verified upstream evidence
- Bubblewrap repository: https://github.com/containers/bubblewrap
- Exact `COPYING` file fetched from upstream identifies **GNU LGPL-2.1** (not MIT and not a permissive license).
- Latest GitHub release observed: `v0.13.1`, tag published 2026-10-14; GitHub API reports `immutable=false`.
- Release asset: `bubblewrap-0.13.1.tar.xz`; published SHA-256: `0e85c8702248b8dd64144f594147553650cdd0e4c951690345faace79c217c4d`.
- Upstream README explicitly says Bubblewrap is a sandbox-construction tool, not a complete ready-made security policy; security depends on caller-supplied arguments. It also documents that a new network namespace has only loopback, subject to kernel/namespace capability.
- Exact LGPL obligations must be reviewed before redistributing modified binaries or source. No Bubblewrap code is being linked or copied into this repository in this pass.

## Reuse First decision correction
- Bubblewrap disposition: **ADAPT / PILOT CANDIDATE ONLY**, gated on legal compatibility review, immutable source commit pin, verified release asset digest/signature policy, and successful capability/e2e deny tests on the actual runner.
- The prior Pass 146 wording that left the license merely `NOASSERTION` is superseded: the fetched upstream COPYING file resolves the license as LGPL-2.1. The earlier API metadata was insufficient.
- NsJail remains the Apache-2.0 fallback/comparison; source LICENSE fetched and confirmed Apache License 2.0. It is not selected yet because runner capability/build/runtime cost remains unverified.
- Microsoft MXC remains a reference only; no dependency or runtime adoption.
- Bubblewrap GitHub release metadata says the release is not immutable. The published checksum is useful integrity evidence but does not by itself establish a signed provenance chain.

## Security boundary
- No runner capability probe or sandbox command was executed.
- User/mount/PID/network namespace availability, seccomp, cgroup v2, bwrap availability/version and egress-deny behavior remain **NOT VERIFIED**.
- No untrusted model-generated code ran. No host-network fallback is permitted.
- Standard GitHub-hosted runners remain CI/synthetic-only until the network and process boundary is positively demonstrated.

## Governance and status
- PR #188 remains OPEN / DRAFT / UNMERGED; this pass does not alter its governance.
- Default-branch `.github/workflows/next-event-controller.yml` remains NOT FOUND; live controller activation NOT RUN.
- Formal reviews remain 0 in the latest observed PR metadata. Independent qualification is still outstanding.
- Gemini roles NOT RUN; free model route NOT QUALIFIED; CODE executor NOT QUALIFIED.
- Secrets read 0; provider calls 0; dispatches 0; executor launches 0; hosted D1 writes 0; deployments 0; merges 0; paid resources 0.
- Engineering time: NOT MEASURED. No invented hours.

## Next bounded pass
Implement a credential-free capability probe on the exact Ubuntu 24.04 GitHub-hosted runner path. Probe, without assuming availability: bwrap version, unprivileged user/mount/PID/network namespaces, seccomp and cgroup v2; then run only benign positive/negative network tests inside a no-host-network sandbox. Missing prerequisites must return BLOCKED, never fall back to host networking. Pin every downloaded artifact by immutable source and digest. Do not run untrusted code or invoke providers.

## Status
- Upstream license/provenance review: VERIFIED (source-file level).
- Bubblewrap runner fit and isolation: NOT VERIFIED.
- CODE executor: NOT QUALIFIED.
- Contour A: BLOCKED / NOT ACCEPTED.
- Contour B: DEFERRED.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
