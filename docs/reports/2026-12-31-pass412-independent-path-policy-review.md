# PASS412 — independent adversarial review of Task Contract path policy

Date: 2026-12-31
Contour: A — Cloud Development Pool
Status: adversarial review SUCCEEDED WITH NO CONFIRMED IMPLEMENTATION DEFECT; inventory trust design specified; trusted inventory implementation NOT RUN; formal independent GitHub review NOT VERIFIED; PR #295 OPEN/DRAFT/UNMERGED. Contour A NOT ACCEPTED; Contour B BLOCKED.

## Frozen target and evidence

- Canonical default branch: `Основной` @ `a831f4a76c66ef12474f8ab4a7ea899d751de4fd` (re-read from GitHub default-branch commits endpoint).
- PR #295 base: `security/pass410-task-contract-json-number-lexemes-2026-12-31` @ `b7e5c98a7d703deb7a94bfe73106dda1e32465ec`.
- Reviewed candidate: `security/pass411-task-contract-path-policy-2026-12-31` @ `d0c3b35213dbe9f889d63df79b8def6f13b67bd7`.
- PR #295 remains OPEN, DRAFT, UNMERGED; mergeable=true; 4 changed files; 532 additions / 1 deletion; formal reviews 0; review threads 0.
- Re-read full PR diff, implementation blob `7316a4cae4b558f2a736f98f2d298384c6e61e25`, test blob `824fe6aca02056efa941e02bda1685a3966a5084`, PASS411 report and checkpoint.
- Exact candidate push workflow run [52979715597](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52979715597) completed SUCCESS; job [164035611968](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52979715597/job/164035611968) completed SUCCESS. Run head SHA matches candidate SHA. Reported run evidence: 15/15 test files, 238/238 tests, path policy suite 36/36, npm check, pinned zizmor and deterministic Pages staging validation successful; deployment steps skipped.
- GitHub combined commit-status endpoint for candidate returned state=pending with total_count=0 and no status contexts. This endpoint is distinct from the completed Actions run; do not represent it as a green combined status.
- Ruleset 26550182 re-read: ACTIVE on refs/heads/Основной; PR required; deletion and non-fast-forward prohibited; review-thread resolution required; configured required approvals 0; no bypass actors; current-user bypass never.
- Issues #94 and #96 remain OPEN.

## Read-only Git-tree inventory probe for the reviewed immutable candidate

- Commit object fetched for exact candidate `d0c3b35213dbe9f889d63df79b8def6f13b67bd7`; returned root tree SHA `561ee8e746735606912e060f2c411816657cb118`.
- GitHub Git Trees API recursive response for that root tree reported `truncated=false`, 163 entries, and zero entries with mode `120000`; therefore the observed candidate tree snapshot contains no Git symlinks.
- This is a read-only Git object inspection result for this exact SHA, not a persisted signed inventory artifact and not an attested producer workflow. It does not qualify a reusable runtime inventory producer, prove provenance beyond the GitHub API source, or authorize executor integration.
- A second independent non-recursive per-subtree traversal was attempted but could not be completed because the orchestration tool's per-invocation call limit was reached. Cross-check status: NOT RUN. The recursive API result is retained as scoped evidence only.

## Adversarial review performed

Reviewed bounded glob grammar and matching, candidate path validation, allow/deny precedence, malformed inputs, Unicode and separator handling, symlink inventory shape, target-SHA binding, incomplete/mismatched inventory behavior, and explicit non-authorization outputs.

### Results

No confirmed false-ALLOW or path traversal defect was demonstrated in the reviewed pure evaluator within its documented ASCII repository-path contract.

- Segment matcher memoizes (patternIndex,valueIndex); `*` cannot cross slash because matching is performed per segment.
- Globstar is accepted only as a complete segment; the segment-level DP consumes zero or more complete path segments.
- Empty, absolute, drive/tilde-prefixed, backslash, dot-segment, empty-segment, control-character and unsupported-character paths are rejected rather than normalized.
- Deny matches are evaluated before allow matches and any deny match returns DENY.
- Inventory target mismatch and incomplete inventory return NOT_VERIFIED; the helper never silently substitutes an empty inventory.
- Candidate equal to or below an inventoried symlink is denied.
- All return paths explicitly preserve dispatch=false and executionAuthorized=false.
- Bounds are explicit for candidate length/depth, pattern length/count, and symlink count.

### Scope qualifications (not defects)

1. The accepted path alphabet is intentionally narrower than Git's full pathname byte domain (ASCII only). Non-ASCII and other unsupported pathnames are rejected, not normalized. Any future caller must treat such paths as unsupported and fail closed; it must not skip entries while claiming a complete inventory.
2. The helper accepts an ordinary JSON-shaped object contract. It is not a hostile in-process JavaScript object sandbox and does not authenticate its caller.
3. The inventory's `complete` boolean and path list are assertions supplied by the caller. Same-SHA equality proves only string equality, not inventory provenance or completeness.
4. The helper protects against known symlink ancestors in the supplied tree inventory only. It does not constrain symlink creation during a multi-file execution, concurrent worktree mutation, filesystem races, hardlinks, mount points, or platform-specific path resolution. It is not an execution sandbox.
5. The helper does not establish that a candidate path is an allowed Git-tree object mode, nor does it perform writes. It must remain outside execution authorization until a trusted producer and a separate filesystem write boundary are qualified.

These limitations are consistent with the PASS411 documentation and must not be re-labelled as implementation bugs or as a security qualification.

## Trusted Git-tree symlink inventory — required design

### Source of truth and traversal

- Input is one immutable, fully resolved commit SHA. Resolve it once and record both commit SHA and root tree SHA from the commit object; do not accept a branch name as the inventory identity.
- Use Git's object model as the source of truth (REUSE: Git plumbing, e.g. `git ls-tree`; do not introduce a custom filesystem crawler as the authority).
- Traverse the exact commit tree completely. Preferred implementation is a full local Git object traversal of that commit, with repository object availability checked and no shallow/partial/promisor omissions. A recursive GitHub Trees API response may be used only if `truncated=false`; any truncation or inaccessible subtree is NOT_VERIFIED. A safer bounded API traversal must enumerate each subtree independently and verify every returned tree object and child reference.
- Identify symlinks by Git tree entry mode `120000`, not filename suffix or checkout filesystem metadata. Record exact repository path bytes (or an unambiguous lossless encoding), entry mode, object type and blob object ID. Verify each referenced object is retrievable and is a blob. Do not follow symlink target text.
- Enumerate all entries, including directories, and validate every child tree object link. A missing object, malformed tree entry, traversal error, unsupported encoding, duplicate/collision, exceeded resource bound, truncated response, or count/digest mismatch makes the inventory incomplete and therefore NOT_VERIFIED. Never emit a partial list with complete=true.
- Preserve raw path bytes while traversing. Because the current evaluator only accepts ASCII paths, a non-ASCII path must not be silently dropped; record it losslessly in the manifest and prove it cannot be a prefix of any accepted ASCII candidate, or conservatively reject the entire inventory as unsupported until that rule is implemented and reviewed.

### Deterministic manifest

Manifest v1 should contain:
- schema/version and traversal implementation version;
- repository immutable identity;
- commit SHA and root tree SHA;
- complete=true only after successful full traversal;
- total tree/blob/symlink entry counts;
- sorted symlink entries with lossless path encoding, mode=120000, type=blob and blob SHA;
- deterministic serialization rules and manifest digest;
- producer workflow identity, workflow revision/ref, run ID, attempt, event, actor/issuer identity and exact checkout/verification inputs;
- artifact digest and provenance/attestation reference.

The evaluator should consume a validated manifest projection, not a caller-constructed bare `{targetSha,complete,paths}` object, once that integration is separately designed. Preserve compatibility only through an explicit versioned adapter; do not silently widen the helper's trust claim.

### Provenance and trust

- The producer must run in a trusted, least-privilege GitHub Actions workflow pinned to the target commit and reviewed workflow definition.
- Authenticate the producer identity and artifact-to-run binding using a supported GitHub artifact attestation/Sigstore verification path or an independently governed signing service. A run ID or artifact digest alone is not authentication.
- Verify attestation subject digest, repository, workflow identity/ref, event, commit SHA, issuer and transparency/inclusion evidence before accepting the manifest.
- Reject fork/untrusted pull_request code execution, mutable workflow references, untrusted artifact uploaders, missing attestations, wrong repository/ref/SHA, stale run attempts, and any unverified claims.
- The verifier must independently recompute the manifest digest and validate the attestation; do not trust a `complete` field supplied by the worker or PR author.
- No secret values should be read or placed in logs/artifacts. Prefer OIDC/Sigstore ephemeral identity where the platform supports it; no long-lived signing key should be introduced without a separate threat-model and ownership decision.

### Execution boundary after inventory qualification

Even an authenticated complete Git-tree inventory is only a property of the immutable source tree. Before enabling writes, a separate executor boundary must:
- bind checkout/worktree to the same commit/tree SHA;
- prevent untrusted mutation between inventory verification and file operation;
- reject symlink creation and re-check path components with no-follow semantics at the actual write boundary;
- use isolated per-task worktrees and one fenced writer lease;
- constrain writes to the approved repository-relative root and reject hardlink/mount/device/special-file surprises;
- verify resulting diff paths and object modes against the same policy before producing evidence;
- keep dispatch=false/executionAuthorized=false until the independent authorization composition is accepted.

No such producer, attestation verifier, executor integration or write-boundary test was implemented in PASS412.

## Reuse First

- REUSE Git's native object database/tree model and Git plumbing for deterministic source enumeration.
- REUSE GitHub Actions provenance plus a supported artifact-attestation verification mechanism only after exact platform entitlement and threat-model validation.
- BUILD only a narrow manifest adapter/verifier if existing Git/GitHub capabilities cannot express the required binding.
- No dependencies added; no external provider or paid service invoked.

## Governance and safety

- No source code or workflow changes.
- No PR review or approval was submitted; this report is an internal adversarial review, not a substitute for an independent reviewer.
- No agent dispatch, Gemini controller, provider calls, secret reads, hosted D1 operations, Cloudflare writes/deployments, production mutations or merges.
- No dispatch or execution authorization is granted.
- PR #295 remains DRAFT/UNMERGED pending formal review and subsequent gates.

## Verdict and next step

- PASS412 adversarial review: SUCCEEDED WITH NO CONFIRMED IMPLEMENTATION DEFECT within documented evaluator scope.
- Trusted Git-tree inventory design: SPECIFIED; implementation NOT RUN.
- Provenance attestation and verification: NOT RUN.
- Executor integration: NOT RUN / BLOCKED pending trusted inventory, provenance, race-safe write boundary and independent security review.
- Formal independent GitHub review of PR #295: NOT VERIFIED.
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.

Next bounded pass: PASS413 — implement a read-only, deterministic Git-tree symlink inventory producer pinned to immutable commit/tree SHA, with fail-closed traversal completeness and manifest tests. Do not integrate it into the executor or enable dispatch. First verify free GitHub Actions provenance/attestation capabilities and workflow trust constraints; if unavailable, record BLOCKED rather than weaken provenance.

Canonical MediaHub OS map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
