# Pass 147 — artifact verifier descriptor and TOCTOU audit

Date: 2026-11-30

## Target and scope
- Target SHA: `ac1f9fe93cbcf9332760da9d5832b6fd0ea55eca` (Pass 146 implementation plus CI-closure documentation).
- Scope: source-level security audit of `scripts/synthetic-executor-harness.test.mjs` artifact path resolution and verification.
- Out of scope: runtime changes, untrusted code execution, hosted D1, provider calls, dispatch, deployment, production mutation and Contour B.

## Findings
1. **Path check/use race remains.** `resolveArtifactPath` checks each path component with `existsSync` / `lstatSync`, then `verifyArtifact` separately calls `lstatSync(file)` and `readFileSync(file)`. A concurrently mutable workspace can change a path between those operations. The final-component symlink check and hardlink count are not atomically bound to the bytes later read.
2. **Hardlink count is a snapshot.** `stat.nlink === 1` rejects an already-linked inode at check time. It is not an OS-enforced prohibition on adding another link concurrently.
3. **Directory ancestry is not pinned.** String-based `path.resolve` containment and per-component lstat do not pin directory file descriptors. A hostile concurrent actor able to mutate parent directories can invalidate earlier checks.
4. **The harness has no trusted-workspace lifecycle guarantee.** The source does not prove that all untrusted child processes have exited and lost write access before artifact verification begins.

## Recommended bounded correction
- Open the final artifact once with read-only and no-follow semantics where supported; fail closed if the required flag is unavailable.
- Run `fstat` on the opened descriptor and require a regular file, expected size bound and `nlink === 1`.
- Hash/read from that same descriptor rather than reopening by pathname; compare descriptor identity/metadata after reading.
- Add tests for final-component symlink rejection through the open path and for descriptor-bound hashing.
- Explicitly state that parent-directory race resistance still requires a workspace that is immutable and inaccessible to untrusted writers during verification, or a separately qualified OS primitive such as Linux `openat2(RESOLVE_BENEATH | RESOLVE_NO_SYMLINKS)`. Node's path-string checks alone do not prove this.
- Do not add a native helper or sandbox dependency until its license, maintenance, runner compatibility and enforceability are separately reviewed.

## Reuse First
- Reuse Node.js built-in `fs.openSync`, `fs.fstatSync`, descriptor-based `fs.readFileSync`, `fs.constants.O_NOFOLLOW` and `crypto`; no new package is needed for the final-component descriptor binding.
- This is a source-level fit assessment only. No code was changed and no behavior was claimed as fixed.

## Verification
- Inspected implementation source at Pass 146 head `2be8add49fd36f3ab4fdf149b8745e0bc5946adf`.
- Pass 146 exact merge-result CI remains valid for the existing hardlink guard: `8d51fac599cd373af32ee0ab4a4e78a3386662af`.
- Pass 146 D1 run `46476313819`: SUCCESS.
- Pass 146 Pool Contract run `46476314126`: SUCCESS; 42/42 Node tests and synthetic harness 7/7.
- Pass 147 local tests: NOT RUN; no runtime change.
- Independent security review: NOT RUN.

## Status and safety
- Pass 147: VERIFIED as a source-level finding; remediation PLANNED, not implemented.
- Secrets read: 0; provider calls: 0; dispatch/executor launches: 0; hosted D1 writes: 0; deployments/merges: 0; paid resources: 0.
- Synthetic harness is not a secure sandbox and must not execute untrusted model-generated code.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: DEFERRED.

## Next
Implement descriptor-bound final-file verification in an isolated code branch, add deterministic regression tests, then require exact merge-result CI and independent security review. Keep the harness inert and dispatch disabled.
