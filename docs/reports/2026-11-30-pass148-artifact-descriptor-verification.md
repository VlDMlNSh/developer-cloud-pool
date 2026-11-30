# Pass 148 — descriptor-bound artifact verification

Date: 2026-11-30

## Target and scope
- Contour: A only.
- Target implementation parent: Pass 146 branch head `ac1f9fe93cbcf9332760da9d5832b6fd0ea55eca`.
- Implementation PR: #195, branch `feat/pass148-artifact-descriptor-verification-2026-11-30`.
- Final implementation/test head: `017048bde802ada76f1d589c8abac98a7eceb0ea`.
- Validation-only PR: #196, against default branch `Основной` @ `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Exact merge-result validated: `03a5f2680b613526a966e9f638e31612317a3c19`.
- No untrusted code execution, production deployment, dispatch, provider calls, secrets, hosted D1 writes or production mutations.

## Change
Updated `scripts/synthetic-executor-harness.test.mjs`:
- Open the final artifact with `O_RDONLY | O_NOFOLLOW`; fail closed with `ARTIFACT_NOFOLLOW_UNSUPPORTED` if the platform does not expose the required flag.
- Convert open-time `ELOOP` to `ARTIFACT_SYMLINK_FORBIDDEN`; other open failures fail closed.
- Use `fstatSync(fd, { bigint: true })` before and after reading.
- Require a regular file, `nlink === 1`, bounded size, and stable device/inode/mode/link-count/size/mtimeNs/ctimeNs.
- Read bytes using the same descriptor and hash those bytes; reject metadata or length changes as `ARTIFACT_CHANGED_DURING_READ`.
- Close the descriptor in `finally`.
- Add deterministic regression coverage that forces the pathname lstat precheck to miss a symlink, proving `O_NOFOLLOW` blocks the open; verify positive reads pass through an integer descriptor.
- Preserve prior hardlink rejection and existing path traversal, manifest, output and process-group tests.

## Reuse First
Reuse Node.js built-in `fs.openSync`, `fs.constants.O_NOFOLLOW`, `fs.fstatSync`, descriptor-based `fs.readFileSync`, and existing `crypto`. No package or runtime dependency added. No native helper introduced.

## Verification
- Exact-head Pool Contract Validation run [46483614612](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46483614612), job `142077203341`: SUCCESS. Runner log explicitly checked out PR #196 merge-result `03a5f268...`; `POOL_CONTRACT_VALIDATION=PASS`; 42/42 contract tests and 8/8 synthetic harness tests; zero failures/skips. The descriptor/no-follow regression passed.
- Exact-head Isolated D1 Ledger Proof run [46483614639](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/46483614639), job `142077202624`: SUCCESS; runner log checked out the same merge-result `03a5f268...`. This proves the repository's isolated local Workers-runtime D1 migration/authority suite only; it does not qualify hosted D1.
- Earlier Pool Contract run `46483529745` FAILED on pre-correction head `06093c9...` because the test spy was restored before the successful descriptor read. Corrected in commit `017048b...`; later exact-head run above passed.
- Earlier D1 run `46483529829` succeeded on pre-correction head; corrected-head D1 run above is the authoritative evidence.
- Local test execution: NOT RUN; no local checkout was used.
- PR #195 formal reviews: 0; inline review threads: 0. Independent security review: NOT RUN.

## Governance and safety
- Active ruleset #26550182 was re-read: selector `refs/heads/Основной`; PR required; zero required approvals; review-thread resolution required; no bypass actors; current user cannot bypass.
- Project policy still requires an independent security review before merge; that gate is NOT RUN.
- Exact current `POOL_DISPATCH_ENABLED` variable value: NOT VERIFIED. CI confirms the value is not the literal `true` (disabled or unset), not the exact value.
- No secrets read; provider calls 0; dispatches/executor launches 0; hosted D1 writes 0; deployments/merges/production mutations 0; paid resources 0.
- PR #195 remains OPEN / DRAFT / UNMERGED. PR #196 is validation-only and must not be merged. Duplicate validation PR #197 was closed unmerged.

## Residual limitations
- Final-component symlink substitution is blocked at open time where `O_NOFOLLOW` is supported.
- Parent-directory ancestry is not pinned by descriptor-relative traversal; path-string checks can still be invalidated by hostile parent-directory mutation.
- Before/after fstat snapshots do not constitute an OS-enforced prohibition on concurrent in-place writes.
- A trusted immutable workspace lifecycle (all untrusted writers stopped and unable to regain access before verification), or a separately qualified OS primitive such as Linux `openat2(RESOLVE_BENEATH | RESOLVE_NO_SYMLINKS)`, is still required.
- This change does not qualify a sandbox, process isolation, network egress denial, resource quotas, secret isolation or cross-tenant isolation. The synthetic harness must not execute untrusted model-generated code.

## Status
- Pass 148 code and exact merge-result CI: VERIFIED.
- Independent security review: NOT RUN.
- Secure executor / sandbox qualification: NOT VERIFIED.
- Contour A: BLOCKED / NOT ACCEPTED.
- Contour B: DEFERRED.

## Next
Independently review the implementation and qualify immutable workspace lifecycle plus OS-enforced filesystem/network isolation without executing untrusted code. Keep all dispatch and activation gates fail-closed.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
