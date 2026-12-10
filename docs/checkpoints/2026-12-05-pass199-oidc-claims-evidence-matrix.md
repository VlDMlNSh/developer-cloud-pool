# Pass 199 checkpoint — OIDC claims-to-evidence matrix (2026-12-05)

Status: VERIFIED (bounded source/OSS/design audit); verifier NOT RUN; controller BLOCKED; independent security review NOT RUN.

## Frozen targets
- Cloud Pool canonical `Основной`: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Documentation branch: `docs/pass195-historical-receipt-upgrade-2026-12-03`.
- Pre-pass docs head: `95ac1c164cef4ad8fb773bc740c75f21b73bf0f6` (PR #231 OPEN/DRAFT/UNMERGED).
- Context Window pre-pass blob: `60a248abcf6375382be746aa147aff5413e9d66b`.

## Main decision
Prefer GitHub Actions OIDC with an E0 digest embedded in signed custom `aud` over a new shared HMAC secret. Use two phases to avoid circularity: deterministic closed pre-token envelope E0 → digest → OIDC `aud`; then verify JWT/claims and persist post-token evidence E1. Never include `aud`, `jti`, `iat` or `exp` in E0. Never store raw JWT.

## Reuse First
- GitHub `gh-aw` main commit `584445bdadb857e2b3836cae86946164bfb7371d`, MIT. Adapt only hash-bound OIDC audience and threat-model negative-control method. Gateway is experimental; receiver/admission server/artifact verification are external.
- `panva/jose` v6.2.19, MIT, zero runtime dependencies, Cloudflare Workers support. Conditional verifier reuse candidate; no dependency installed.
- New shared HMAC secret not selected; revisit only if a separate trust gap remains.

## Matrix
- Signed claims: `iss`, `aud`, `sub`, temporal claims, `jti`, `actor_id`, `event_name`, repository/owner IDs, `ref`, `sha`, workflow ref/SHA, run/attempt/check-run and runner environment.
- Independent API/event evidence: Issue #96, issue/comment IDs/nodes, exact body, comment author and association, sender, PR-comment exclusion, repo/workflow metadata and workflow file bytes.
- D1 binding: unique `(repository_id, comment_id)` source key; unique `(issuer,jti)`; E0 digest; verified claims; workflow artifact; atomic links to approval/task/executor/attempt/route/outbox/commit receipt.
- Immutable subject format is expected because repo created after 2026-07-15; actual token/customization state NOT VERIFIED.
- Approved OIDC audience base/Worker endpoint NOT SELECTED; no token requested.

## Two-phase design
E0 contains only pre-token source facts and API evidence. Compute `H0 = SHA-256(domain || canonical(E0))`, then obtain token with a protected audience-base + `/cloud-pool/owner-next/v1/envelope/sha256/<H0>`. Verify signed audience exactly, plus issuer, signature, times, repo/ref/workflow/run/actor claims. E1 contains post-token facts (`jti`, `iat`, `exp`, `check_run_id`); never include them in E0. The token signature does not authenticate arbitrary E0 unless the approved controller code and API evidence path are independently trusted.

## Negative cases
JWT/JWKS forgery, alg/kid/key rotation, wrong issuer/audience/hash, E0 tampering, expired/not-yet-valid/max-age, missing/duplicate jti, wrong subject/repository IDs, wrong event/ref/SHA/workflow/run/check-run/runner, PR comment, non-owner/comment-author mismatch, body variants, duplicate/conflicting comment, concurrent/replayed token, stale artifact/ref, revoked route, D1 ambiguous writes/readback, lease fencing and downstream dispatch/credential bypass. Every negative must produce no new task/attempt, no dispatch, no execution authorization, no credential issuance and no token leakage.

## Current state and boundaries
- Canonical `/next` workflow absent; Issue #96 OPEN / PLANNED.
- Ruleset #26550182 active with `required_approving_review_count=0`; branch-protection endpoint unavailable.
- PR #228–#230 OPEN/DRAFT/UNMERGED, reviews 0 / threads 0. PR #230 exact-head D1 run #47202422623 SUCCESS (147/147); exact-head Pool Contract Validation NOT VERIFIED.
- PR #231 remains OPEN/DRAFT/UNMERGED; current exact-head CI NOT VERIFIED.
- No code/workflow/migration/dependency changes; local tests NOT RUN; no secrets read or OIDC tokens minted; no provider calls/dispatch/hosted D1/deployment/merge/paid resources.
- Contour A BLOCKED / NOT ACCEPTED. Contour B BLOCKED.

## Next
After independent review, select the approved admission origin/audience and controller artifact policy. Then implement a no-dispatch verifier with pinned `jose`, local D1 replay fixtures and negative tests on a dedicated feature branch. Do not create or enable a canonical controller yet.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md