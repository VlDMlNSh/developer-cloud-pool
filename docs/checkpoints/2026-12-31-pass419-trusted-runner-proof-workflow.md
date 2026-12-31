# PASS419 checkpoint — trusted reusable runner proof workflow (2026-12-31)

- Status: implementation SUCCEEDED on candidate branch; exact-head CI PENDING; provenance NOT VERIFIED; Contour A NOT ACCEPTED; Contour B BLOCKED.
- Canonical `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Candidate branch: `security/pass419-trusted-runner-workflow-2026-12-31`; PR #299 current candidate SHA `c1ba887ac325a1c5c0e560f098666a4fcb9d1265` at latest run trigger.
- Reusable workflow immutable candidate SHA: `9dc1456c821b1f2768c9f9023dc9e3f28cac165c`; caller workflow pins this full SHA.
- Added reusable `.github/workflows/pass419-trusted-runner-proof.yml`, wired it into the existing `.github/workflows/pool-contract-validation.yml`, and added the self-contained Node verifier plus adversarial unit tests. Removed a separate new caller workflow because GitHub did not schedule it before merge.
- Trust separation: called-workflow identity comes from GitHub `job.workflow_*` context; source is checked out from `job.workflow_repository` at `job.workflow_sha`; checkout HEAD is compared to that SHA. Candidate code is not executed.
- PR target SHA/base SHA are taken from the GitHub event payload; same-repo PRs targeting `Основной` only. Push event accepted only on canonical `Основной`. Forks/other events fail closed.
- Verifier recomputes Git SHA-1 for commit/tree/blob objects and traverses bounded raw tree graph. Gitlinks are recorded, not recursively fetched. SHA-256 Git object format and invalid names fail closed.
- Limits: commit 1 MiB, tree 8 MiB, blob 16 MiB, total 128 MiB, 100,000 objects/entries, 10,000 tree occurrences, depth 64, path 4,096 bytes.
- Uses Node built-ins, pinned checkout `11bd71901bbe5b1630ceea73d27597364c9af683`, upload-artifact `ea165f8d65b6e75b540449e92b4886f43607fa02`; zero new dependencies.
- No OIDC or attestation permissions, no secrets. Evidence remains `provenanceStatus=NOT_VERIFIED`, `dispatch=false`, `executionAuthorized=false`.
- PR #299 run `53020745038` targets exact candidate SHA `c1ba887ac325a1c5c0e560f098666a4fcb9d1265`; reusable proof job `164173090425` and validation job `164173089799` were queued at first read. Final result pending.
- PRs #294–#298 remain open/unmerged at last read. Ruleset #26550182 ACTIVE; PR required; no bypass. Gemini controller absent on canonical; dispatch NOT RUN.
- No merges, deployments, hosted D1 writes, Cloudflare writes or production changes. Actual engineering wall time NOT RECORDED.
- PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/299
- Report: https://github.com/VlDMlNSh/developer-cloud-pool/blob/security/pass419-trusted-runner-workflow-2026-12-31/docs/reports/2026-12-31-pass419-trusted-runner-proof-workflow.md
- Next: PASS420 — complete exact-head CI and inspect reusable workflow runtime, artifact and identity. No attestation until workflow is merged/protected.
- MediaHub canonical map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
