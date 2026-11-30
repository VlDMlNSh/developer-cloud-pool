# Pass 146 — synthetic artifact hardlink rejection

Date: 2026-11-30

## Scope and target

- Contour: A only.
- Implementation branch: `feat/pass146-artifact-hardlink-guard-2026-11-30`.
- Implementation head after source/test changes: `2be8add49fd36f3ab4fdf149b8745e0bc5946adf`.
- Canonical base observed in validation PR #190: `565404f84b6b86afb4dc2d8fa939341f42df6eca`.
- Implementation PR #189: OPEN / DRAFT / UNMERGED, stacked on PR #188.
- Validation-only PR #190: OPEN / DRAFT / UNMERGED, targeting `Основной`; must not be merged.

## Change

- `verifyArtifact` now rejects regular files whose `stat.nlink !== 1` with `ARTIFACT_HARDLINK_FORBIDDEN`.
- Added a regression case that creates a hardlink from a separate temporary task workspace into the artifact workspace and expects rejection.
- External fixture cleanup is explicit.
- No runtime dependency, permission, workflow, provider, secret, D1, dispatch or deployment changes.

## Security reasoning

A hardlink can expose an inode under a workspace path even when another name for the same inode exists outside that workspace. Requiring a single link count is a narrow defense-in-depth check for artifact export.

This does not establish a secure executor boundary. Remaining limitations include filesystem TOCTOU races, mount/namespace isolation, process escape outside the process group, OS-enforced network egress denial, resource quotas, secret isolation, cross-tenant isolation, leases/fencing, audit and crash recovery. The harness remains synthetic and must not execute untrusted model-generated code.

## Reuse First

No new OSS runtime added. Reused Node.js built-in filesystem and crypto APIs already present in the harness. This is preferable to adding a package for a single inode metadata check. Container/VM sandbox adoption remains deferred until a free, enforceable runtime boundary is demonstrated.

## Verification

- Source diff committed: `2be8add49fd36f3ab4fdf149b8745e0bc5946adf`.
- Local test execution: NOT RUN (no repository checkout/runtime test execution performed in this pass).
- Exact-head CI for validation PR #190: NOT VERIFIED; commit workflow-run lookup returned an empty result at the time of this report.
- PR #189 formal reviews: 0.
- PR #190 validation-only; never merge it.
- The hardlink test is pending CI confirmation. No success claim is made.

## Safety and governance

- Secrets read: 0.
- Provider calls: 0.
- Dispatches / executor launches: 0.
- Hosted D1 writes: 0.
- Deployments / merges / production mutations: 0.
- Paid resources: 0.
- Contour A: BLOCKED / NOT ACCEPTED.
- Contour B: DEFERRED.

## Next

1. Read exact-head jobs for PR #190 and confirm the hardlink test passes on the merge-result.
2. If CI fails, correct the fixture/test and rerun exact-head CI.
3. Continue with artifact-export race resistance and sandbox boundary qualification; do not claim the synthetic harness is a secure executor.
4. Keep all activation and dispatch gates fail-closed.
