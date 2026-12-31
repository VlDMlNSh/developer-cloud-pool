# PASS417 — GitHub-hosted runner raw Git object proof (2026-12-31)

## Status
- Raw object acquisition on ephemeral GitHub-hosted runner: SUCCEEDED.
- PASS415 commit/tree integrity verification over real repository objects: VERIFIED for the pinned target commit and its reachable trees.
- Workflow provenance / independent attestation / consumer-side verification: NOT VERIFIED.
- PR #298 OPEN/DRAFT/UNMERGED; Contour A NOT ACCEPTED; Contour B BLOCKED.

## Frozen scope
- Target/base PASS415 PR #297 exact HEAD: `12b66e3f993286538ee4fcd15df06257c82d85d7`.
- Candidate branch: `security/pass417-runner-raw-git-object-proof-2026-12-31`.
- Final candidate HEAD: `67758615cf8b082cef51d621c5687e57aab04f84`.
- PR #298: https://github.com/VlDMlNSh/developer-cloud-pool/pull/298
- Scope: read-only raw commit/tree acquisition with native Git plumbing; bounded traversal; PASS415 verifier; symlink blob SHA-1 check; non-authoritative evidence metadata.
- No dispatcher/executor/worker integration, no secrets, hosted D1, Cloudflare writes/deployments, production changes or merges.

## Reuse First
- Reuse native Git object database and `git cat-file`/`git ls-tree -z`, rather than building a Git pack parser.
- Reuse PASS415 `verifyGitCommitObject` and `verifyGitTreeObject`.
- Reuse Node built-in crypto and byte primitives; dependencies added: 0.
- Runner: ephemeral `ubuntu-24.04`; actions pinned by full commit SHA; permissions `contents: read`; checkout credentials not persisted; no secrets supplied.

## Implementation
- Added `proofs/d1-ledger/scripts/pass417-raw-git-object-proof.mjs`.
- Added `.github/workflows/pass417-raw-git-object-proof.yml`.
- Candidate proof code is checked out at the workflow event SHA. The immutable PASS415 target is fetched by its full commit SHA into the same local Git object database. This avoids the initial design error where checking out only the old target omitted the new proof script.
- Reads raw commit/tree bodies through `git cat-file`; verifies commit SHA and root tree with PASS415; enumerates every reachable tree and verifies raw tree SHA plus ordered projection against `git ls-tree -z`; validates bounded symlink blob bytes where present.
- Bounds: commit 1 MiB; tree 8 MiB; 10,000 tree occurrences; 100,000 entries; 4,096 symlinks; 4 KiB per symlink blob.
- Evidence binds repository, candidate checkout SHA, workflow ref/SHA, run ID/attempt, immutable target SHA, root tree SHA, object counts and deterministic manifest SHA-256.
- The script deliberately reports `provenanceStatus=NOT_VERIFIED`, `dispatch=false`, `executionAuthorized=false`.

## Exact-head and runtime evidence
- Initial attempt [53018404541](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53018404541): FAILED because workflow checked out only PASS415 target, omitting the new script. Corrected; no source verifier defect was found.
- Intermediate candidate run [53018528197](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53018528197): SUCCESS at earlier candidate SHA `9e56d238aed4005a9603c17d7f0a3b5c0561f493`.
- Final exact branch-head run [53018808688](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53018808688), job [164166605215](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53018808688/job/164166605215): COMPLETED / SUCCESS at exact HEAD `67758615cf8b082cef51d621c5687e57aab04f84`.
- Final PR merge-ref run [53018816222](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53018816222), job [164166630811](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53018816222/job/164166630811): SUCCESS; workflow ref `refs/pull/298/merge`. Distinct from exact branch-head run.
- Pool Contract Validation [53018808679](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53018808679): SUCCESS at exact final candidate HEAD. Workflow syntax/security job SUCCESS; browser smoke SKIPPED by design.
- D1 Ledger proof [53018521507](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/53018521507): SUCCESS at earlier source candidate `fd78d770a4ed5a3321d73c524290680e50dd36e9`; not claimed as exact-final-head.
- Both successful PASS417 runs produced the same deterministic result:
  - target commit SHA verified: `12b66e3f993286538ee4fcd15df06257c82d85d7`;
  - root tree SHA: `014ea25bf374d869c8d3092547cf72c01f4eed06`;
  - unique tree objects verified: 24;
  - tree occurrences: 24;
  - tree entries visited: 167;
  - symlink count: 0;
  - manifest SHA-256: `77c1c7adac68c86c506dbf53dcb9eaf425dc695b262cec26fe9e1378859b121d`.
- Final exact-head check list re-read: PASS417 raw object proof SUCCESS (push and PR event); Pool Contract Validation SUCCESS; browser smoke SKIPPED.

## Adversarial limits / trust boundary
- The runner obtained raw bytes and PASS415 independently recomputed Git object SHA-1 for the target commit and every reachable tree in this object graph. The GitHub REST API limitation from PASS416 is bypassed for byte acquisition.
- This is not yet a trusted provenance attestation. Workflow source and proof script are part of the candidate branch; the workflow ref/SHA and run ID are self-reported process environment values in logs. No independently authenticated consumer-side attestation verification, replay resistance, workflow policy pinning or artifact digest validation exists yet.
- Git SHA-256 object format remains unsupported by PASS415 and fails closed.
- The pinned target contains zero symlinks; the symlink blob verification branch was not exercised in this runtime pass.
- The tree projection comes from local `git ls-tree -z` and is checked against raw tree serialization; it is a parser cross-check, not an independent provider.
- No producer/executor/file-write integration; no execution authority.

## Governance
- PR #298 OPEN/DRAFT/UNMERGED; final HEAD `67758615cf8b082cef51d621c5687e57aab04f84`; formal reviews 0 at last read.
- PR #297 remains OPEN/DRAFT/UNMERGED. Earlier chain PRs #294–#296 remain unmerged.
- Ruleset #26550182 ACTIVE on canonical `Основной`: PR required, deletion/non-fast-forward prohibited, review-thread resolution required, approvals configured 0, no bypass actors.
- Canonical `Основной` HEAD: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Gemini controller absent on canonical; dispatch NOT RUN. No executor/provider agent dispatch. No secrets read, hosted D1 writes, Cloudflare writes/deployments, production changes or merges.

## Metrics
- Source/workflow files added: 2; dependencies added: 0.
- Final raw-object proof runs: 2 successful (push exact branch SHA and PR merge ref); one initial failed workflow design attempt, corrected.
- Pool Contract Validation: exact final SHA SUCCESS.
- D1 Ledger proof: SUCCESS at earlier source candidate, not final-head.
- Symlink objects observed in target: 0.
- Actual engineering wall time: NOT RECORDED.
- Critical path: authenticated provenance/attestation → independent consumer verification and anti-replay → producer integration → safe write boundary → executor integration → runtime UI/state/quota/security qualification.

## Next
PASS418 — design and implement a verifiable provenance envelope for the runner result, preferably using GitHub artifact attestations/Sigstore or an equivalent mature OSS mechanism. Research exact free-tier support, immutable workflow identity, subject digest, repository identity, issuer claims and consumer-side offline verification. Do not grant execution authority or integrate executors until independent verification is implemented and tested.

Canonical MediaHub OS map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
