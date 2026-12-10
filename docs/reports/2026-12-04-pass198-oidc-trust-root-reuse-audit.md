# Pass 198 — GitHub Actions OIDC trust-root reuse audit

Date: 2026-12-04 (Europe/Vilnius)
Status: VERIFIED (bounded documentation/source audit); implementation NOT RUN; controller BLOCKED; independent review NOT RUN.

## Frozen targets

- Canonical default branch: `Основной` @ `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Documentation continuation branch: `docs/pass195-historical-receipt-upgrade-2026-12-03`.
- Documentation branch target before this pass: `c25b85f31d1ab088918aec012da3a486926bcd58` (PR #231; OPEN/DRAFT/UNMERGED).
- No default-branch or runtime changes.

## Primary-source state

- Repository metadata confirms default branch `Основной`.
- Current Context Window and Pass 197 report/checkpoint were read from the documentation branch. The context file carries a stale historical November section; its Pass 196/197 dated addenda correctly warn that older sections must not be treated as current evidence.
- Issues #1, #22, #26, #94, #96 and #140 remain OPEN in the read-back. Issue #94's 2026-12-01 amendment explicitly sets the target to four isolated children per eligible `/next`; Issue #96's 2026-11-17 correction describes one CODE profile first and Gemini as optional. The newer Issue #94 owner direction supersedes the older #96 operating-mode wording for desired target behavior, but neither issue authorizes dispatch. Account identities, independent quota domains and executor qualification remain NOT VERIFIED.
- PR #228: head `b93de66ce90b25248eb2f34bfb0a027a35450189`, OPEN/DRAFT/UNMERGED; PR checks #47179263852 SUCCESS; 0 formal reviews. Its diff is 44 files / 49 commits, so the complete cumulative stack requires review.
- PR #229: head `eeff6dea8691bc0ec7630b66ac0f6f8600c8c9d3`, OPEN/DRAFT/UNMERGED; PR checks #47190774327 and #47190774358 SUCCESS; 0 formal reviews.
- PR #230: head `fdf6a94e750834158fa0ddf1e4fe07c67fe9cbbc`, OPEN/DRAFT/UNMERGED; exact-head D1 PR run #47202422623 SUCCESS (10/10 files, 147/147 tests, scoped zizmor workflow audit no findings); exact-head Pool Contract Validation NOT VERIFIED; 0 formal reviews.
- PR #231: documentation branch head `c25b85f31d1ab088918aec012da3a486926bcd58`, OPEN/DRAFT/UNMERGED; exact-head PR workflow lookup returned no runs; 0 formal reviews. CI remains NOT VERIFIED.
- PR #24/#25/#30/#31: review submissions queried again; all returned empty. Current exact-head metadata/runs for these historical PRs could not be established through the available read interface; CI and merge status NOT VERIFIED.
- Canonical default HEAD was independently confirmed by the repository's exact commit query used in this pass; default remains `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Default-branch push workflow query returned Pool Contract Validation run #46480793940 SUCCESS. This does not establish web runtime or executor readiness.

## Bounded technical evaluation: OIDC as a trust-root candidate

GitHub's current OIDC reference documents the issuer `https://token.actions.githubusercontent.com`, audience and subject claims, JWT JOSE header parameters, expiry/issued/not-before claims, and workflow identity/context claims including `repository_id`, `repository_owner_id`, `event_name`, `actor_id`, `ref`, `workflow_ref`, `workflow_sha`, `run_id` and `run_attempt`. It also documents `job_workflow_ref` and `job_workflow_sha` for reusable workflows.

Source: https://docs.github.com/en/actions/reference/security/oidc

This makes GitHub Actions OIDC a stronger candidate for cryptographic workflow-origin evidence than the current unkeyed SHA-256 envelope digest. It does NOT, by itself, prove owner authorization for the issue comment, source-comment idempotency, exact target-SHA policy, D1 admission consistency, or worker execution authority. The trust contract must independently pin and validate:
1. issuer and exact audience;
2. signature algorithm allowlist, `kid`, issuer JWKS discovery and key rotation;
3. immutable repository and owner numeric IDs;
4. exact event type, ref, workflow path/ref/SHA and approved workflow revision;
5. run ID and attempt, expiry/issued/not-before and replay policy;
6. actor identity and owner authorization using trusted GitHub evidence, not merely a caller-supplied claim;
7. distinction between target/event SHA and workflow-code SHA;
8. fail-closed behavior on missing, stale, ambiguous or mismatched claims.

Do not assume the OIDC token alone proves the issue_comment body or comment ID. Those require a separately trusted GitHub API read and durable binding to the same event/run context. OIDC is a candidate to evaluate, not an approved implementation.

## Governance and controller

Pass 197's ruleset read-back recorded active ruleset #26550182 with zero required approving reviews. A fresh detailed ruleset/branch-protection read was not available in this pass; current effective configuration is therefore NOT VERIFIED. Direct branch-protection access was previously denied (403). No ruleset or repository settings were changed.

The canonical `.github/workflows/next-event-controller.yml` remains absent in the Pass 197 primary-source audit. Current controller activation is BLOCKED. No workflow, agent, provider, DSH, Resource Probe, deployment, hosted D1 write, secret/variable inspection or production action was run.

## Disposition

- OIDC/JWT: REUSE CANDIDATE for signed workflow-origin evidence; NOT IMPLEMENTED / NOT QUALIFIED.
- Existing SHA-256 envelope digest: integrity/self-consistency only; not independent cryptographic source authentication.
- Issue #94/#96 desired operating mode: newer #94 direction takes precedence for target behavior; security gates in #96 remain applicable.
- Exact-head CI: #228/#229 SUCCESS; #230 D1 SUCCESS but Pool Contract NOT VERIFIED; #231 NOT VERIFIED.
- Independent reviews: 0 on #228–#231; 0 on #24/#25/#30/#31 review queries.
- Runtime, authenticated UI, executor routing, durable production state, quotas and independent acceptance: NOT QUALIFIED.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: DEFERRED.

## Next bounded step

Create a claim-to-evidence matrix for OIDC token claims versus GitHub API event fields, explicitly marking which fields are cryptographically signed, which require an independent API read, and which must be bound durably in D1. Keep all dispatch and execution authorization false. Obtain independent security review before implementing a verifier or controller.
