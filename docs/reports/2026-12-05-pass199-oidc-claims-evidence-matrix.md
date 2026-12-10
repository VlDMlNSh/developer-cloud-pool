# Pass 199 — OIDC claims-to-evidence matrix and replay contract

Date: 2026-12-05 (Asia/Singapore)  
Status: VERIFIED (bounded source/OSS/design audit); verifier NOT RUN; controller BLOCKED; independent review NOT RUN.

## Frozen target and scope

- Cloud Pool canonical `Основной`: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Docs branch: `docs/pass195-historical-receipt-upgrade-2026-12-03`.
- Pre-pass docs head: `95ac1c164cef4ad8fb773bc740c75f21b73bf0f6` (PR #231, OPEN/DRAFT/UNMERGED).
- Pre-pass Context Window blob: `60a248abcf6375382be746aa147aff5413e9d66b`.
- Issue #96 remains OPEN / PLANNED. Canonical default branch has no `.github/workflows/next-event-controller.yml`.

One bounded read-only design/reuse pass. Excluded: code/workflow/migration/dependency changes, OIDC token request, secret/secret-metadata access, provider calls, hosted D1, dispatch, executor launch, deployment, merge, production writes, paid resources and Contour B implementation.

## Decision

Prefer GitHub Actions OIDC JWT with a deterministic pre-token source-envelope digest in the signed `aud` claim, verified server-side with a maintained JOSE library. Do not add a shared HMAC secret for this purpose unless an independent gap later requires one.

OIDC proves GitHub-issued workflow/job identity and signed claims. It does NOT itself prove issue-comment body/ID, owner association, independently fetched API responses, code review approval, route qualification, executor identity or successful execution. These remain separate gates.

## Reuse First

**GitHub Actions OIDC** — official issuer `https://token.actions.githubusercontent.com`, JWKS discovery at its fixed well-known endpoint. Claims include `iss`, `aud`, `sub`, `exp`, `iat`, `nbf`, `jti`, `actor_id`, `event_name`, `repository_id`, `repository_owner_id`, `ref`, `sha`, `workflow_ref`, `workflow_sha`, `run_id`, `run_attempt`, `check_run_id`, and `runner_environment`. A custom audience can be requested using `core.getIDToken(audience)`. `id-token: write` can be scoped to one job and only permits token retrieval, not repository writes.

Cloud Pool was created 2026-11-04, after GitHub's 2026-07-15 immutable-subject rollout; therefore an immutable owner/repository-ID `sub` is expected. The current subject customization and actual token claim set are NOT VERIFIED. Do not rely on a predicted subject string before an authorized token probe.

**GitHub Agentic Workflows (`github/gh-aw`)** — MIT, reviewed main SHA `584445bdadb857e2b3836cae86946164bfb7371d`; spec blob `2e13f28cad0324d7acc5e72f5a022ea21a762206`. Its experimental webhook-gateway spec places a configuration digest in a custom OIDC audience and requires the server to compare the signed audience with independently verified source/artifact content. It limits `id-token: write` to the admission job. The gateway is explicitly experimental; receiver/admission service, artifact verification and durable dispatch are external, not shipped components. Decision: **ADAPT the hash-bound audience pattern and negative-control test method only**; do not adopt the gh-aw stack as Cloud Pool controller.

**`panva/jose`** — MIT v6.2.19; package metadata blob `ecbe825d86aaf85c11709724df44c28e10053fdd`; zero runtime dependencies, Cloudflare Workers support. `jwtVerify` validates JWS signature and JWT claims with issuer/audience/algorithm/age/required-claim controls; the app still owns authorization and replay. Decision: **conditional REUSE candidate**, pin v6.2.19 if implementation is authorized. No package installed.

A new HMAC was not selected: it creates shared-secret distribution/rotation and does not improve on the available GitHub-issued asymmetric job identity for this trust boundary.

## OIDC claims-to-evidence matrix

Legend: **S** = covered by GitHub's signed JWT; **A** = independently sourced from the original event or GitHub REST API; **D** = persisted in durable D1 state. “Signed” means the JWT verifier validates the token signature and exact claims, not that GitHub has authenticated unrelated fields supplied in the request body.

| Invariant | S — signed OIDC | A — independent evidence | D — durable binding |
|---|---|---|---|
| JWT trust | `alg`, `kid`, `typ`, `iss` | Fixed GitHub discovery/JWKS URL; allowlist RS256; reject token-supplied `jku`/`x5u`, redirects and arbitrary hosts | Verified issuer, algorithm, kid, verifier profile/version; never raw JWT |
| Audience/content | Exact signed `aud` | Recompute canonical pre-token envelope digest; exact full audience match, never prefix match | E0 digest, audience profile and envelope schema/version |
| Subject/repo | `sub`, `repository_id`, `repository_owner_id`, repository/owner names | Compare immutable numeric IDs and names with GitHub repository API and configured constants | Owner/repository IDs immutable; include repo ID in receipt key |
| Actor | `actor_id`, `actor` | Original event sender and REST comment author `user.id/login`; compare separately | Store workflow actor and comment author separately |
| Trigger/ref | `event_name`, `ref`, `ref_type` | Original event action must be `created`; exact `issue_comment`; default branch; reject any alternate trigger | Event name/action/ref and attestation version |
| Event SHA | `sha` | Compare `GITHUB_SHA` and run API metadata; for `issue_comment`, enforce default-branch event semantics | Immutable `target_sha`, distinct from workflow SHA |
| Workflow | `workflow_ref`, `workflow_sha` | Workflow API metadata and file blob fetched at signed revision; expected path, active state and exact blob bytes | Workflow path/ref/SHA/blob SHA and approved artifact identity |
| Reusable workflow | `job_workflow_ref`, `job_workflow_sha`, when applicable | Verify caller and reusable workflow separately; fail closed if an unexpected identity appears | Persist both when intentionally supported; initial v1 should avoid reusable-workflow indirection until qualified |
| Run/job | `run_id`, `run_attempt`, `check_run_id`, `runner_environment` | Actions run, jobs and check-run API metadata; compare run/event/workflow/sha/attempt and expected job | Run ID/attempt/check-run ID; constrain token replay |
| Time/replay | `iat`, `nbf`, `exp`, `jti` | Trusted verifier clock, expiry and max-age policy | Unique `(issuer,jti)`; issue/expiry timestamps; no raw token |
| Issue | No dedicated claim | Event `issue.number/node_id`; REST issue read; require #96, no `pull_request` property | Issue number/node ID bound to repository ID |
| Comment | No dedicated claim | Event comment ID/node ID; REST comment read; exact issue URL/body/user ID/login/`author_association=OWNER` | Unique `(repository_id, source_comment_id)`; comment node ID and body digest |
| Command body | `event_name` identifies only event family | Exact UTF-8 body `/next`; no trimming/normalization | Body digest and event digest |
| Route/authority | No provider/account/quota authority claims | Separate route qualification, issuer/account/credential-handle reference, capability, evidence, expiry and revocation | Atomic link to route qualification, quota-domain reference, approval, task, executor, attempt, outbox and commit receipt |
| Executor/result | OIDC authenticates admission job, not child executor | Separate executor identity/capability/lease and result provenance | Worker identity, lease generation/fencing, attempt and audit evidence |
| Runtime | `runner_environment` | Require `github-hosted` for current free GitHub-hosted target | Persist runner environment; this does not independently prove isolation |

OIDC does not provide the exact issue body, comment ID/node ID, issue number/node ID, PR-comment presence, author association or a complete authenticated REST response. These require event-context extraction and GitHub REST read-back. OIDC also does not prove code review, route qualification, provider account/quota separation, executor qualification or task success.

Because the repository was created after 2026-07-15, immutable `sub` is expected, but the actual token and customization setting remain NOT VERIFIED. Always require explicit numeric repo/owner ID claims too.

## Two-phase envelope: avoid a circular digest

Do not hash an envelope containing the token's own `aud`, `jti`, `iat` or `exp` before requesting the token. Those values exist only after token issuance.

1. **E0 — pre-token source envelope:** a closed, versioned, deterministic structure containing only values known before token issuance: event/action, repository/owner IDs, issue number/node ID, comment ID/node ID/body digest, author ID/login/association, sender/actor context, default ref/target SHA, workflow path/ref/SHA, run ID/attempt and bounded GitHub API read-back fields. Reject unknown keys and noncanonical values.
2. Compute `H0 = SHA-256(domain_separator || canonical(E0))`.
3. Request OIDC using a trusted, deployment-configured audience base and an exact profile suffix, e.g. `/cloud-pool/owner-next/v1/envelope/sha256/<H0>`. The audience base must be a protected canonical HTTPS service identity, not an event, issue, payload or user-controlled value. No approved Worker/admission origin exists yet, so this report does not invent one.
4. **E1 — post-token attestation:** send E0 and the OIDC token to the verifier over HTTPS. Verify signature/JWKS and exact issuer/audience/time/identity claims; recompute H0; compare token claims to E0. `check_run_id`, `jti`, `iat`, `exp` belong in E1 / durable verified claims, not E0.
5. D1 persists verified claims and the E0 digest only after all gates pass. Never persist raw JWT or `ACTIONS_ID_TOKEN_REQUEST_TOKEN`.

The signed audience proves GitHub issued a token containing the supplied audience and GitHub-owned claims. It does not by itself authenticate arbitrary envelope contents. The verifier must independently approve the controller workflow SHA/artifact, and source/API checks must be performed by trusted, pinned controller code. The current ruleset requires zero approving reviews, so this prerequisite is not met.

## D1 durable-binding proposal

Migration 0018 stores the API-attested source-comment tuple but not a verified OIDC claim set. Any implementation must be forward-only; do not rewrite migrations 0001–0018.

Candidate fields (names/schema to be decided in implementation):
- `oidc_issuer`, `oidc_subject`, `oidc_audience`, `oidc_algorithm`, `oidc_kid`, `oidc_jti`;
- `oidc_issued_at`, `oidc_not_before`, `oidc_expires_at`, `oidc_check_run_id`, `oidc_runner_environment`;
- E0 digest/schema/version, approved controller artifact identity, GitHub API read-back digest;
- unique `(repository_id, comment_id)` and unique `(issuer, jti)`.

Never store raw JWT, OIDC request URL/token, GitHub API bearer token or provider key. Persist minimum verified claims for audit/replay.

The atomic admission transaction must retain the current immutable chain: source receipt → consumed owner approval → canonical task identity → executor ID → attempt → current route qualification/evidence → task-ready outbox → admission commit receipt. After ambiguous writes, require primary-first readback. Same comment + same E0 digest is idempotent; same comment + conflicting E0 digest is denied. A new `jti` must not turn an already admitted comment into a second task. A replayed `jti` must not authorize a new attempt. Lease/fencing/recovery remains separate authority.

## Negative-case test contract

Before dispatch qualification, add positive fixtures and negative cases for:

1. **JWT/JWKS:** bad signature/issuer; `none` or non-RS256 algorithm; unknown/rotated `kid`; malformed JWKS; wrong JWKS host; token-supplied `jku`/`x5u`; redirect/timeout/stale cache; missing required claims.
2. **Audience/hash:** default audience; wrong base/path/version; E0 tampering; wrong/nonhex/uppercase digest; unsigned body/header-only hash; conflict between body digest and signed `aud`; prefix-match acceptance.
3. **Time/replay:** expired/not-yet-valid/future-issued/max-age failure; missing/duplicate `jti`; repeated token; cross-repository replay; concurrent duplicate; same comment with conflicting E0; attempt > 1; replay after restart.
4. **Repository/subject:** wrong owner/repo IDs; right names with wrong IDs; rename/transfer; wrong immutable `sub`; custom-sub mismatch; absent IDs; wrong host/visibility.
5. **Event/owner:** wrong event/action; issue/node mismatch; PR comment; missing `issue.pull_request` absence; comment ID/node mismatch; body not exactly `/next`; whitespace/newline/suffix; non-owner sender; author ID/login mismatch; sender differs from OIDC actor; `author_association != OWNER`; edit/delete; malformed API response.
6. **Workflow/run/job:** wrong ref/SHA; stale default ref; target SHA conflated with `workflow_sha`; wrong workflow path/ref/SHA; inactive workflow; changed blob; unapproved artifact; wrong run/attempt/check-run/job; unexpected reusable workflow; non-`github-hosted` runner; missing required claims.
7. **D1/authority/recovery:** source key collision; exact/conflicting prior receipt; duplicate jti; approval/route revoked between E0 and commit; stale route; executor mismatch; outbox/commit receipt mismatch; primary read unavailable; commit/lost-ack; before-commit; partial readback; ambiguous response; lease-generation mismatch; stale worker; dispatch attempt while disabled; token/credential leakage.
8. **Fail-closed integration:** API rate-limit/403/404/5xx; oversized API/event input; absent event; cancelled/timed-out job; missing OIDC permission; token endpoint error; workflow rerun; downstream-condition bypass; child job before admission; missing audit evidence; unpinned verifier.

Every negative test must assert: no new durable task/attempt; no dispatch; no execution authorization; no credential issuance; no token/secret leakage. For ambiguous writes preserve the same comment idempotency key and require primary-first readback.

## Reuse decisions

| Candidate | Decision | Rationale |
|---|---|---|
| GitHub Actions OIDC | REUSE CANDIDATE | Signed job identity and custom audience can bind E0 digest; no implementation/token probe |
| gh-aw webhook gateway | ADAPT selectively | Hash-in-signed-audience pattern; experimental gateway and external receiver/admission server |
| panva/jose v6.2.19 | Conditional REUSE | MIT, zero runtime dependencies, Workers support, JWT/JWKS primitives; application owns policy/replay |
| New shared HMAC | NOT SELECTED | Additional secret distribution/rotation; OIDC already supplies GitHub-signed job identity |
| Full gh-aw stack | REJECT direct adoption | Experimental and not a drop-in Cloud Pool receiver/controller |

## Current blockers and result

- Canonical `/next` controller ABSENT; Issue #96 OPEN / PLANNED.
- Approved OIDC audience base/Worker endpoint NOT SELECTED / NOT VERIFIED.
- Actual repository OIDC `sub` and customization state NOT VERIFIED; no token requested.
- Verifier/JWKS code NOT IMPLEMENTED; `jose` NOT INSTALLED.
- Ruleset #26550182 has zero required approvals; direct branch-protection read NOT VERIFIED.
- PR #228–#230 remain OPEN/DRAFT/UNMERGED; reviews 0, threads 0. PR #230 exact-head D1 CI SUCCESS (10/10 files, 147/147 tests); exact-head Pool Contract Validation NOT VERIFIED.
- PR #231 remains OPEN/DRAFT/UNMERGED; current exact-head required CI NOT VERIFIED; reviews 0 / threads 0.
- Independent security review NOT RUN.
- Code/workflow/migration/dependency changes 0; local tests NOT RUN.
- Secrets read 0; OIDC tokens minted 0; provider calls 0; agent dispatch 0; hosted D1 writes 0; deployments/merges 0; paid resource changes 0.
- Contour A BLOCKED / NOT ACCEPTED. Contour B BLOCKED.

## Next

Only after independent review: select the approved admission origin/audience and controller artifact policy; then implement a no-dispatch JWT verifier using pinned `jose`, local D1 replay fixtures and negative tests on a dedicated feature branch. Keep the canonical controller absent/fail-closed until control and governance gates are qualified.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
