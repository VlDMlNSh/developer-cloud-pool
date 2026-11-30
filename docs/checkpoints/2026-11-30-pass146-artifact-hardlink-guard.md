# Pass 146 checkpoint — artifact hardlink guard

Date: 2026-11-30

- Implementation PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/189 (OPEN / DRAFT / UNMERGED).
- Validation-only PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/190 (OPEN / DRAFT / UNMERGED; do not merge).
- Implementation head: `2be8add49fd36f3ab4fdf149b8745e0bc5946adf`.
- Default base: `565404f84b6b86afb4dc2d8fa939341f42df6eca`.
- Change: reject artifacts with `stat.nlink !== 1`; add regression test for a hardlink whose source is in a separate temporary workspace.
- Local tests: NOT RUN.
- Exact-head CI: NOT VERIFIED; workflow-run lookup empty at report time.
- Reviews: PR #189 has 0 formal reviews.
- No secrets, provider calls, dispatch, executor launch, hosted D1 writes, deployment, merge, production mutation or paid resources.
- Harness remains synthetic; TOCTOU, network isolation, namespace/container boundary, resource quotas and cross-tenant isolation are NOT PROVEN.
- Contour A BLOCKED / NOT ACCEPTED; Contour B DEFERRED.
- Next: verify PR #190 exact merge-result CI, then continue artifact path race and enforceable sandbox boundary tests.
