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
- Exact validation merge-result: `8d51fac599cd373af32ee0ab4a4e78a3386662af` (PR #190 merge of implementation head `2be8add49fd36f3ab4fdf149b8745e0bc5946adf` into default `565404f84b6b86afb4dc2d8fa939341f42df6eca`).
- D1 Ledger Proof run [46476313819](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46476313819), job `142051314805`: SUCCESS; runner log explicitly checked out exact merge-result `8d51fac...`.
- Pool Contract Validation run [46476314126](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46476314126), job `142051316618`: SUCCESS; runner log checked out exact merge-result; `POOL_CONTRACT_VALIDATION=PASS`; 42/42 Node tests, synthetic executor harness 7/7, zero failures/skips.
- Hardlink regression test passed as subtest 3 on the exact merge-result.
- Formal reviews: PR #189 = 0; PR #190 = 0. Exact CI does not replace independent review/governance.
- PR #190 is validation-only; never merge it.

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

1. Continue with artifact-export race resistance and sandbox boundary qualification; do not claim the synthetic harness is a secure executor.
2. Keep all activation and dispatch gates fail-closed.
