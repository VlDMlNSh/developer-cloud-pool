# Pass 200 checkpoint — OIDC verifier integration seam audit (2026-12-05)

Status: VERIFIED (source/code/governance audit); OIDC verifier NOT IMPLEMENTED; controller BLOCKED; Gemini dispatch NOT RUN; Contour A NOT ACCEPTED; Contour B BLOCKED.

## Frozen refs

- Canonical `Основной`: `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Code candidate PR #230: `fdf6a94e750834158fa0ddf1e4fe07c67fe9cbbc` (OPEN/DRAFT/UNMERGED).
- Docs branch pre-pass: `docs/pass195-historical-receipt-upgrade-2026-12-03` @ `696e89e009fd5a9f2ed47c5e3b670d0286e93e57` (PR #231).
- Scope: locate the OIDC verifier seam against the exact API-attested D1 path; no implementation or runtime changes.

## Findings

1. PR #230 collector reads repository, Issue #96, comment, Actions run, workflow metadata, default ref and workflow blob through bounded GitHub REST GETs; it cross-checks event/runner context and a deterministic closed envelope.
2. Its SHA-256 envelope digest is unkeyed and proves consistency, not independent cryptographic source authentication. No OIDC JWT/JWKS/issuer/audience/subject/time/replay verification is implemented.
3. D1 migration 0018 persists API-attestation metadata only; no OIDC claims or unique `(issuer,jti)` replay key.
4. Correct seam is immediately before D1 admission in `admitGitHubNextAttestedEvent`. Add E0-bound OIDC verification there; store only minimal E1 claims/digest in a new forward-only migration.
5. The workflow file is checked for bytes and active state, but no independently approved workflow artifact/SHA allowlist exists. Ruleset #26550182 currently requires zero approving reviews.
6. Issue #94's latest owner direction (2026-12-01) specifies four roles: Researcher, Implementation Engineer, Tester, Security Auditor. Controller absent, so all four Gemini dispatches remain NOT RUN.
7. Issue #96 owner direction (2026-11-18) defers independent/external reviews until the pool is operational; this does not waive security/governance gates for dispatch or acceptance.

## Evidence / exact state

- Default branch HEAD `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- PR #230 head `fdf6a94e750834158fa0ddf1e4fe07c67fe9cbbc`; D1 workflow runs #47202422623 and #47202412857 SUCCESS; Pool Contract Validation exact-head NOT VERIFIED; reviews 0 / threads 0.
- PR #231 head `696e89e009fd5a9f2ed47c5e3b670d0286e93e57`; OPEN/DRAFT/UNMERGED; exact-head check-runs 0, statuses 0, reviews 0, threads 0.
- Active ruleset #26550182 applies to `refs/heads/Основной`, requires PR/thread resolution, approving review count 0; branch-protection API 403 / NOT VERIFIED.
- Canonical workflows: five existing workflows; no `next-event-controller.yml` and no Gemini dispatch controller.
- Issue #96 OPEN / PLANNED; Issue #94 OPEN.

## Reuse First

- GitHub Actions OIDC: REUSE candidate.
- `panva/jose@6.2.19`: conditional verifier candidate, MIT, no runtime deps, Workers-compatible; not installed.
- `github/gh-aw`: adapt only hash-bound audience pattern; do not adopt its experimental gateway.
- No new HMAC secret or dependency selected.

## Boundaries / metrics

- Source-code/doc read-back: VERIFIED.
- New code/workflow/migration/dependency changes: 0.
- Local tests: NOT RUN.
- Tokens minted: 0; secret values read: 0; provider calls: 0; Gemini/Claude dispatch: NOT RUN; hosted D1 writes: 0; deploy/merge/production mutation: 0; paid resource changes: 0.
- Independent security review: NOT RUN (owner-directed deferral).
- Controller ABSENT / BLOCKED; Contour A NOT ACCEPTED; Contour B BLOCKED.

## Next

Implement a test-only, no-dispatch, parameterized JOSE verifier and forward-only OIDC receipt migration with synthetic JWT/JWKS fixtures on a dedicated Draft branch. Do not mint a live token, deploy, dispatch or enable execution. Keep service origin/audience and workflow artifact trust policy as separate approval gates.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
