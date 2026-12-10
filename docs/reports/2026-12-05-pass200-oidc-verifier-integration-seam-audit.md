# Pass 200 — OIDC verifier integration seam audit (2026-12-05)

Status: VERIFIED (bounded source/code/governance audit); OIDC verifier NOT IMPLEMENTED; controller BLOCKED; Gemini dispatch NOT RUN; Contour A NOT ACCEPTED.

## Frozen scope

- Canonical Cloud Pool branch: `Основной` @ `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Candidate code stack: PR #230, head `fdf6a94e750834158fa0ddf1e4fe07c67fe9cbbc`, OPEN / DRAFT / UNMERGED.
- Documentation continuation branch before this pass: `docs/pass195-historical-receipt-upgrade-2026-12-03` @ `696e89e009fd5a9f2ed47c5e3b670d0286e93e57`, PR #231 OPEN / DRAFT / UNMERGED.
- Bounded scope: inspect the exact API-attested admission path and D1 schema; determine where the Pass 199 OIDC E0/E1 verifier belongs. No code, migration, dependency, workflow, infrastructure or production changes.

## Fresh primary-source read-back

### Repository / refs

- Repository ID `1445644538`; owner ID `157891068`; default branch `Основной`.
- Canonical HEAD unchanged: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Canonical `.github/workflows` contains exactly five files: DSH runtime evaluation, Pool Contract Validation, Pool Supervisor, Pool Worker and runner resource probe. No `next-event-controller.yml` and no Gemini dispatch controller are present.
- Issue #96 remains OPEN / PLANNED. Its admission contract requires exact owner-authored top-level `/next`, immutable target SHA, source comment idempotency and durable admission before dispatch.
- Issue #94 remains OPEN. Its latest owner direction (2026-12-01, comment `7318487038`) specifies four supplementary roles for each eligible `/next`: Researcher / Reuse First, Implementation Engineer, Tester, Security Auditor. It explicitly does not waive gates or authorize immediate dispatch.
- Issue #96 comment `6974279341` (2026-11-18) defers independent/external reviews until Cloud Pool is operational. This affects review sequencing, not the need for governance/security qualification before enabling dispatch or acceptance.

### Governance / PR / CI

- Active ruleset #26550182 applies to `refs/heads/Основной`, requires a PR and review-thread resolution, but `required_approving_review_count=0`; code-owner approval is false. There are no bypass actors. Direct branch-protection read returned 403 / NOT VERIFIED.
- PR #228: OPEN / DRAFT / UNMERGED; head `b93de66ce90b25248eb2f34bfb0a027a35450189`; 44 files / 49 commits; 0 formal reviews / 0 inline threads.
- PR #229: OPEN / DRAFT / UNMERGED; head `eeff6dea8691bc0ec7630b66ac0f6f8600c8c9d3`; 3 files / 5 commits; 0 formal reviews / 0 inline threads.
- PR #230: OPEN / DRAFT / UNMERGED; head `fdf6a94e750834158fa0ddf1e4fe07c67fe9cbbc`; 8 files / 14 commits; 0 formal reviews / 0 inline threads. Exact-head D1 workflow runs #47202422623 and #47202412857 both show SUCCESS. Their check name is `Clean-base Workers-runtime D1 migration tests`; they do not establish exact-head Pool Contract Validation. Pool Contract exact-head status remains NOT VERIFIED.
- PR #231: OPEN / DRAFT / UNMERGED; head `696e89e009fd5a9f2ed47c5e3b670d0286e93e57`; 11 files / 21 commits; exact-head check-runs 0, commit statuses 0, formal reviews 0, inline threads 0. Required CI/review remain NOT VERIFIED.
- Issue #96 controller is still only PLANNED. Do not request external reviews before the owner-defined operational review phase; do not treat zero required reviews in the ruleset as approval.

## Candidate code-path audit (PR #230 exact head)

Reviewed files on the PR #230 branch, not on canonical default:

- `scripts/owner-next-api-envelope.mjs`: accepts the GitHub Actions event plus runner environment, then reads repository, Issue #96, source comment, workflow run, workflow metadata, default ref and workflow file through bounded `api.github.com` GETs. It checks exact owner/repository/issue/comment/body/event/run identity, requires run attempt 1, compares the run head with the observed default ref, and verifies the workflow-file Git blob SHA.
- `proofs/d1-ledger/src/owner-next-envelope.mjs` (blob `d647cd70752ef4a1337bd459148cfc614ad2365c`): rejects unknown/missing schema keys, verifies the event/ref/run/policy fields, recomputes a deterministic SHA-256 digest over a closed tuple, and cross-checks the API-derived envelope against independent GitHub event/runner context.
- `proofs/d1-ledger/src/github-next-event.mjs` (blob `f15d96c69c82191633a4d2949177d8c1608c7710`): `admitGitHubNextAttestedEvent` calls `verifyOwnerNextEnvelopeForActions` and only then proceeds to the existing D1 admission/receipt composition. The compatibility function `admitGitHubNextEvent` unconditionally denies with `API_ATTESTATION_REQUIRED`.
- Migration 0017 creates the append-only source-comment receipt. Migration 0018 adds API-attestation metadata: schema/version, issue/comment node IDs, observed default HEAD, run head, workflow ID/state, workflow commit SHA, workflow-file blob SHA and ref SHA. It requires those fields for every new receipt insert and preserves historical rows with empty sentinels.

### Trust-boundary result

The PR #230 path is **API-attested**, not OIDC/JWT-attested:

1. The collector makes bounded GitHub REST reads and binds their result to the workflow event/runner context.
2. The envelope digest is an unkeyed SHA-256 consistency digest. Anyone who can rewrite an envelope and recompute its digest can create a self-consistent pair; the digest itself is not a GitHub signature or independent identity proof.
3. No JWT is requested or verified in this candidate path. No issuer, audience, subject, JOSE algorithm, key ID, JWKS, `jti`, `iat`, `nbf` or `exp` validation exists in the reviewed admission composition.
4. Migration 0018 has no durable OIDC claim columns or OIDC replay key. The Pass 199 E0/E1 design is therefore not implemented.
5. The collector verifies the workflow file bytes at the workflow commit and proves that the workflow is active, but there is no reviewed allowlist of an independently approved workflow artifact/SHA. The active ruleset's zero-approval requirement leaves this trusted-code gate unresolved.
6. The exported legacy helper `bindGitHubNextEvent` builds a separate digest tuple that omits some run/workflow fields; its public admission wrapper is fail-closed and the new attested path uses a different verifier. Do not reuse that helper as an authority or as the OIDC E0 digest source; any future caller must be audited and the tuple corrected or the helper retired.

**Correct integration seam:** immediately before D1 admission in `admitGitHubNextAttestedEvent`. Preserve GitHub API/event cross-checks as source evidence; add a separate JOSE verification step over the deterministic E0 digest and compare every required signed claim against E0 and the trusted workflow/run context. Persist only verified E1 claims and E0 digest. Do not treat the current API envelope digest as a signature.

## Reuse First / implementation decision

- GitHub Actions OIDC: REUSE candidate for signed workflow/job identity; no token requested in this pass.
- `panva/jose@6.2.19`: conditional verifier reuse candidate, MIT, no runtime dependencies, Workers-compatible as recorded in Pass 199; not installed.
- `github/gh-aw`: adapt only the hash-bound audience pattern; do not adopt the experimental gateway stack.
- No new HMAC secret selected. No dependency added.

No verifier implementation is started in this pass because the admission service/origin and protected audience base remain unselected, and no approved trusted-workflow artifact/SHA policy exists. Do not invent an endpoint or audience string. A future no-dispatch implementation can remain parameterized and test-only until those policy values are approved.

## Required follow-on contract (not implemented)

- Keep E0 strictly pre-token and deterministic. Bind event/action, immutable repository/owner IDs, Issue/comment IDs and body digest, owner/actor IDs, target/default ref SHA, workflow path/ref/SHA, run ID/attempt and independently verified API evidence.
- Compute the domain-separated E0 digest; request OIDC using a protected verifier audience plus the exact digest profile.
- Verify fixed issuer, exact audience, signature using pinned GitHub JWKS, RS256-only algorithm, key ID, subject/repository identity, actor/event/ref/SHA/workflow/run claims, time bounds and unique `jti`. Recompute E0 digest and compare it to the signed audience exactly.
- E1 contains post-token claims (`jti`, issue/expiry times and check-run identity); never include them in E0.
- Add a forward-only migration after 0018; never rewrite migrations 0001–0018. Persist minimum verified claims and unique keys `(repository_id, comment_id)` and `(issuer, jti)`. Never persist JWTs or bearer tokens.
- Test wrong issuer/audience/subject, algorithm/key/JWKS failures, E0 tampering, expired/future tokens, duplicate/replayed `jti`, event/owner/PR/body mismatch, workflow artifact mismatch, D1 conflicting receipt/ambiguous write and downstream dispatch/credential bypass. Every negative asserts no new task/attempt, no dispatch, no execution authorization, no credential issuance and no token leakage.
- Keep dispatch disabled until controller, durable lease/fencing/recovery, quotas, credential isolation, exact-head CI, governance and audit gates are qualified.

## Pass 200 result / metrics

- Source/code/governance read-back: VERIFIED.
- Code/workflow/migration/dependency changes: 0.
- Local tests: NOT RUN (documentation-only pass; no local checkout/test runtime used).
- Exact existing D1 tests for PR #230: SUCCESS, runs #47202422623 and #47202412857. Pool Contract Validation on exact PR #230 head: NOT VERIFIED.
- New docs validation: GitHub read-back and tree/commit/ref verification only; no local markdown lint run.
- OIDC token requests: 0; secrets read: 0; provider calls: 0; Gemini/Claude dispatch: NOT RUN; hosted D1 writes: 0; deployments/merges/production mutations: 0; paid resources: 0.
- Independent security review: NOT RUN (owner-directed deferral until the pool is operational).
- Controller: ABSENT / BLOCKED. Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.

## Next

Prepare a no-dispatch, parameterized JOSE verifier and forward-only OIDC receipt migration with synthetic JWT/JWKS fixtures on a dedicated Draft branch. No live OIDC token, external audience endpoint, provider call, child dispatch or deployment. Before enabling it, separately approve the verifier service origin/audience base and immutable workflow artifact trust policy.

Canonical MediaHub map (separate project): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
