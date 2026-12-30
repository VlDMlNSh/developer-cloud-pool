# PASS402 — bounded GitHub REST path hardening

Date: 2026-12-30
Contour: A — Cloud Development Pool
Status: **SUCCEEDED** for the bounded source/test change and exact-head CI; PR review and merge remain **NOT VERIFIED**. Cloudflare Pages remains **BLOCKED** by account identity mismatch. Deployment: **NOT RUN**.

## Target, scope and constraints

- Source base: PR #288 source branch `integration/pass386-d1-proof-rebase-canonical-2026-12-27` @ `bf966bfeb4598bc0f8d23e38560489e0f3c110f4`.
- Canonical branch `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- Scope: harden the bounded, read-only GitHub REST API path validator used by Issue #96 owner-event attestation; add a focused regression test.
- Prohibited: dispatch, provider calls, D1 operations, secret access, Cloudflare writes/deployments, production changes, merges, and Contour B work.

## Reuse First

The implementation already uses Node.js built-ins: WHATWG `URL`, `fetch`, `AbortController`, bounded streaming response reads, and Vitest. Reuse these existing components. No new package, external service, or dependency was added.

## Finding and change

The existing path guard rejected a pair of raw backslashes but not a single raw backslash. WHATWG URL parsing treats raw backslashes as path separators for special schemes such as HTTPS. That creates a parser-normalization discrepancy between the pre-parse allowlist and the final URL.

Change:
- Reject any raw backslash in the supplied path before URL parsing.
- Add a regression assertion for a single raw backslash in an otherwise same-repository API path.
- Preserve the existing fixed API origin, repository-root allowlist, encoded slash/backslash/dot rejection, redirect denial, GET-only method, timeout and response-size bounds.

Files:
- `scripts/owner-next-api-envelope.mjs`
- `proofs/d1-ledger/test/owner-next-api-envelope.test.ts`

## Branch and PR

- Branch: `security/pass402-reject-backslash-api-paths-2026-12-30`.
- PR #289: https://github.com/VlDMlNSh/developer-cloud-pool/pull/289
- PR #289 is OPEN / DRAFT / UNMERGED; base is the PR #288 source branch (stacked dependency), not canonical. This keeps the diff limited to the two intended files and avoids duplicating the full PR #288 candidate diff.
- Exact PR #289 HEAD: `12e2cbee5326ad910d468e96c214193f520184e1`.
- Compare against source base: 2 commits ahead / 0 behind; exactly 2 files changed, 4 additions / 1 deletion.
- Formal reviews: 0. No merge performed.

## Exact-head CI

Both runs are for exact HEAD `12e2cbee5326ad910d468e96c214193f520184e1` and event `pull_request`:

- Pool Contract Validation [52708276369](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52708276369): COMPLETED / SUCCESS. Security contract and YAML validation passed. Optional SentinelX Chrome lifecycle job was SKIPPED.
- Isolated D1 Ledger Proof [52708276443](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52708276443): COMPLETED / SUCCESS. Pinned zizmor, Node checks, local Workers/D1 test suite, deterministic Pages package test, staging build and artifact upload all passed.
- CI establishes the test workflow passed at this exact HEAD. A numeric test count for the new regression was not separately extracted from the run output and is not asserted here.

## State and governance recheck

- Canonical `Основной` remains `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`; no canonical write.
- PR #288 remains OPEN / DRAFT / UNMERGED at `bf966bfeb4598bc0f8d23e38560489e0f3c110f4`; its exact-head CI runs 52699440211 and 52699440310 remain SUCCESS; formal reviews 0.
- PR #283 remains OPEN / DRAFT / UNMERGED; docs branch HEAD after PASS401 `b5a1d4c2aafdc459e030cc5ccd054a22f774f56f`; formal reviews 0.
- Ruleset #26550182 remains ACTIVE on `refs/heads/Основной`, PR required, deletion/non-fast-forward prohibited, review-thread resolution required, 0 mandatory approvals, no bypass actors.
- Issue #96 remains OPEN; controller is read-only and fail-closed. No admission or dispatch was attempted.
- Cloudflare account enumeration again exposes only `c3bdc38d5b8dd4a3525add3674f4536a`; intended Pages owner account `236595d3-f486-4aff-b485-f1c06dad2ea2` remains absent. No Pages GET was repeated and no deployment was attempted.
- GitHub Actions Secrets metadata remains NOT VERIFIED; no secret values were read.

## Safety ledger

- Code changes: 1 guard hardening.
- Regression assertions: 1 added.
- New dependencies: 0.
- Workflow runs for PR #289 exact HEAD: 2/2 SUCCESS.
- SentinelX browser job: SKIPPED; browser lifecycle NOT VERIFIED by this pass.
- Gemini/Claude/provider execution: NOT RUN.
- D1 operations: 0.
- Cloudflare mutations/deployments: 0.
- Secret values read: 0.
- Production changes: 0.
- Merge: NOT RUN.

## Decision and next step

The bounded path-normalization issue is fixed in the stacked draft candidate and exact-head CI is green. This does not qualify Issue #96 dispatch, provider routing, worker execution, UI, durable admission, or Contour A.

Next: PASS403 — continue the next independent Cloud Pool qualification gap while Cloudflare identity remains blocked; keep PR #289 stacked and unmerged until its dependency PR #288 is reconciled, reviews/governance are satisfied, and exact-head checks remain green. Recheck Cloudflare only after the correct account is authorized.

Contour A: NOT ACCEPTED. Contour B: BLOCKED.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
