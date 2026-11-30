# Pass 146 checkpoint — artifact hardlink guard

Date: 2026-11-30

- Implementation PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/189 (OPEN / DRAFT / UNMERGED).
- Validation-only PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/190 (OPEN / DRAFT / UNMERGED; do not merge).
- Implementation head: `2be8add49fd36f3ab4fdf149b8745e0bc5946adf`.
- Default base: `565404f84b6b86afb4dc2d8fa939341f42df6eca`.
- Change: reject artifacts with `stat.nlink !== 1`; add regression test for a hardlink whose source is in a separate temporary workspace.
- Local tests: NOT RUN (no local checkout/runtime execution in this pass).
- Exact validation merge-result: `8d51fac599cd373af32ee0ab4a4e78a3386662af` (PR #190 merge of implementation head `2be8add49fd36f3ab4fdf149b8745e0bc5946adf` into default `565404f84b6b86afb4dc2d8fa939341f42df6eca`).
- D1 Ledger Proof run `46476313819`, job `142051314805`: SUCCESS; job checked out exact merge-result `8d51fac...`.
- Pool Contract Validation run `46476314126`, job `142051316618`: SUCCESS; exact merge-result checked out; `POOL_CONTRACT_VALIDATION=PASS`; 42/42 Node tests, synthetic harness 7/7, no failures/skips.
- Hardlink regression test: PASS on exact merge-result (Subtest 3).
- PR #189 formal reviews: 0; PR #190 formal reviews: 0.
- Reviews: PR #189 has 0 formal reviews.
- No secrets, provider calls, dispatch, executor launch, hosted D1 writes, deployment, merge, production mutation or paid resources.
- Harness remains synthetic; TOCTOU, network isolation, namespace/container boundary, resource quotas and cross-tenant isolation are NOT PROVEN.
- Contour A BLOCKED / NOT ACCEPTED; Contour B DEFERRED.
- Next: Pass 147 — inspect artifact verifier TOCTOU resistance and OS-enforced sandbox boundary; keep synthetic harness non-executable for untrusted code.
