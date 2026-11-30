# Pass 148 checkpoint — Bubblewrap signed-tag provenance verification (2026-11-30)

## Target and scope
- Target PR #188, branch `feat/pass124-readonly-owner-next-controller-2026-11-28`; starting HEAD `19ffd48399babc73b8c815a9ca3e0714dac84f0d`.
- Default branch `Основной`: `565404f84b6b86afb4dc2d8fa939341f42df6eca`.
- Bounded follow-up: verify the annotated Bubblewrap v0.13.1 tag object and its cryptographic signature metadata. No code or runtime changes.

## Evidence
- Upstream tag ref `refs/tags/v0.13.1` points to annotated tag object `46ec5c413a3c1da265624ddac3a715b4d1bc487d`.
- Tag object points to source commit `362936aea0d5c6e70f7af75d2d44b5a914cb4ba2`.
- GitHub tag-object verification reports `verified=true`, `reason=valid`, verified at `2026-10-14T12:18:47Z`; tagger is Alexander Larsson; the signed payload includes the release tag and Git-EVTag SHA-512.
- The commit object itself reports `verified=false`, reason `unsigned`. This does not invalidate the separately verified annotated tag signature; keep the distinction explicit.
- Release asset SHA-256 remains `0e85c8702248b8dd64144f594147553650cdd0e4c951690345faace79c217c4d`.
- GitHub release metadata still reports `immutable=false`; use the verified signed tag object plus asset digest as provenance evidence, and independently verify the downloaded archive against the digest before use.

## Decision
- Bubblewrap v0.13.1 is now pinned to tag object `46ec5c413a3c1da265624ddac3a715b4d1bc487d` / source commit `362936aea0d5c6e70f7af75d2d44b5a914cb4ba2` for future pilot evaluation only.
- License remains LGPL-2.1. No source redistribution, binary repackaging or project dependency adoption is authorized by this review.
- Candidate remains ADAPT/PILOT ONLY. Signed source provenance is one prerequisite, not evidence of host capability, sandbox correctness or safe execution.
- NsJail remains Apache-2.0 fallback/comparison; no runtime selected.

## Limitations and status
- No artifact downloaded or locally hashed in this pass; upstream-published digest was read, not independently recomputed.
- No runner capability probe, namespace test, seccomp/cgroup test or egress test was run.
- No untrusted code, credentials, provider calls, dispatch, executor launch, hosted D1 write, deployment, merge or paid resource.
- Bubblewrap provenance: VERIFIED at annotated-tag signature metadata level. Asset digest independently recomputed: NOT RUN. Runner fit/isolation: NOT VERIFIED. CODE executor: NOT QUALIFIED.
- PR #188 remains OPEN / DRAFT / UNMERGED. Contour A BLOCKED / NOT ACCEPTED; Contour B DEFERRED.
- Engineering time: NOT MEASURED.

## Next bounded pass
Add a no-secret capability probe to the exact Ubuntu 24.04 GitHub-hosted runner path. It must verify the installed/pinned bwrap binary and tag/artifact provenance, detect user/mount/PID/network namespace, seccomp and cgroup availability, and run benign network-deny tests only when all required prerequisites are present. Missing prerequisites => BLOCKED, never host-network fallback.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
