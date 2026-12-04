# Pass 197 — Cloud Pool /next provenance trust-boundary audit

Date: 2026-12-04  
Status: VERIFIED (bounded source/GitHub read-back); controller qualification BLOCKED; independent security review NOT RUN.

## Mission and frozen inputs

- Canonical/default branch: `Основной` @ `34e8c055d20874966382a9de1b0c4ed341a667d2`.
- D1 implementation PR #230: `fix/pass194-require-api-attestation-inserts-2026-12-03` @ `fdf6a94e750834158fa0ddf1e4fe07c67fe9cbbc`.
- Stacked prerequisites: PR #228 @ `b93de66ce90b25248eb2f34bfb0a027a35450189`; PR #229 @ `eeff6dea8691bc0ec7630b66ac0f6f8600c8c9d3`.
- Documentation PR #231 branch before this pass: `docs/pass195-historical-receipt-upgrade-2026-12-03` @ `f203b220005c622e3d120cd632234c763392fcdf`.
- Cloud Pool control issue #96: OPEN / PLANNED.
- Cross-project reference: MediaHub OS main @ `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`; Issue #301 OPEN; PR #437 MERGED; PR #441 OPEN / dirty / mergeability false.

## Scope and exclusions

One bounded read-only audit of the current PR stack, canonical event/controller workflow inventory, API collector, envelope verifier, D1 admission adapter, migration 0018, exact-head CI/logs and governance rules. No source-code changes, migration edits, dependency installs, tests run in this chat, dispatch, hosted D1, secret or secret-metadata access, provider calls, executor launch, Gemini/Claude dispatch, deployment, production writes, merge, paid resources or Contour B implementation.

## Reviewed source files

All paths below were read at PR #230 head `fdf6a94e750834158fa0ddf1e4fe07c67fe9cbbc`:

- `scripts/owner-next-api-envelope.mjs` — blob `ffe88af1f6edfc08255c49a641b5811afc66d882`.
- `scripts/owner-next-api-attestation-envelope.mjs` — blob `6c8d88629dc19ccf15f65f380db79d9dc2a60b4a`.
- `proofs/d1-ledger/src/owner-next-envelope.mjs` — blob `d647cd70752ef4a1337bd459148cfc614ad2365c`.
- `proofs/d1-ledger/src/github-next-event.mjs` — blob `f15d96c69c82191633a4d2949177d8c1608c7710`.
- `proofs/d1-ledger/migrations/0018_api_attested_source_comment_receipts.sql` — blob `feac7eccf01b8e0be0a94cbfe43d6e8de1354878`.
- `proofs/d1-ledger/README.md` — blob `bf3a64aaa7e85c2a66ade00653b011af404d408e`.

## Findings

### F197-01 — No canonical `/next` event controller exists

The canonical `Основной` branch `.github/workflows` directory currently lists five workflows: DSH runtime evaluation, Pool Contract Validation, Pool Supervisor, Pool Worker and runner resource probe. It does not contain `.github/workflows/next-event-controller.yml`. The API collector hard-codes that path and requires matching `GITHUB_WORKFLOW_REF`, `GITHUB_WORKFLOW_SHA`, an `issue_comment` event and Actions run metadata. Cloud Pool Issue #96 remains OPEN / PLANNED and explicitly states that no controller implementation or dispatch is authorized. Therefore the existing collector-to-D1 path is a local synthetic proof, not a live owner-only `/next` intake.

Disposition: BLOCKING for live event intake and execution qualification.

### F197-02 — SHA-256 envelope digest is not origin authentication

The collector has meaningful controls: fixed `api.github.com` origin and repository path allowlist, GET-only requests, redirects rejected, 3-second timeout, 256 KiB response bound, repository/issue/comment/Actions-run/workflow/default-ref API read-back, runtime-context comparison and verification of the retrieved workflow file Git blob SHA-1.

However, the reviewed envelope digest uses ordinary unkeyed SHA-256 (`crypto.subtle.digest` / `createHash("sha256")`). The verifier recomputes a caller-supplied digest over a caller-supplied envelope and compares it with caller-supplied Actions context. No HMAC, JWS/signature verification or other independent cryptographic source-authentication mechanism appears in the reviewed files. A hash supplied alongside the same envelope proves self-consistency/integrity, not who created the envelope.

The separate GitHub API observations improve checks inside the workflow process. But D1 does not independently query GitHub or verify a signed statement from an independent trust authority. Migration 0018 enforces field shape and equalities (observed default HEAD = target SHA, run HEAD = target SHA, workflow file ref SHA = workflow commit SHA, active workflow metadata and valid blob-SHA shape); it does not authenticate the origin cryptographically. Issue #96 includes HMAC-mismatch adversarial coverage among its required controller tests; the current PR #230 files do not implement HMAC or signed-attestation verification.

Disposition: BLOCKING trust-contract gap until the controller trust root and cryptographic provenance boundary are explicitly resolved and tested. This finding narrows what “API-attested” proves; it does not invalidate the local D1 SQL/adapter test results.

### F197-03 — Governance does not require independent approval

Active repository ruleset #26550182 (“Основной — verified”) targets `refs/heads/Основной` and enforces PR-based changes, deletion protection, non-fast-forward protection and review-thread resolution. Its `required_approving_review_count` is **0** and code-owner approval is not required. PR #228, #229 and #230 each have zero formal review submissions and zero inline review threads. The direct branch-protection endpoint returned 403 / Resource not accessible by integration; additional branch-protection settings are therefore NOT VERIFIED.

Disposition: BLOCKING independent governance gate; direct branch-protection state NOT VERIFIED.

### F197-04 — PR #228 scope narrative understates its actual diff

PR #228 is described as an isolated D1 workflow addition, but the live diff contains 44 files and 49 commits, including D1 proof sources, migrations and tests. PR #229 has 3 changed files; PR #230 has 8. The stack must be reviewed cumulatively, including all changes introduced by #228, rather than treating #228 as a workflow-only patch.

Disposition: Reviewability/scope clarification required before promotion.

## Exact-head CI and review evidence

- PR #228 head `b93de66...`: two attached check-runs SUCCESS; D1 run #47179247624 and Pool Contract / workflow-security validation run #47179263852. Reviews 0; threads 0.
- PR #229 head `eeff6dea...`: three attached checks SUCCESS; D1 PR run #47190774358, Pool Contract validation #47190774327 and D1 push run #47190724024. Reviews 0; threads 0.
- PR #230 head `fdf6a94...`: exact-head PR run #47202422623 SUCCESS, job #144597388553 SUCCESS. Its log confirms Node 24.9.0, `npm ci --ignore-scripts --no-audit --no-fund`, Worker syntax check, scoped zizmor 1.33.1 audit (“No findings to report”) for the D1 workflow, 10/10 test files and 147/147 tests. Push run #47202412857 on the same head also SUCCESS. These checks do not include Pool Contract Validation for the exact PR #230 head. Reviews 0; threads 0; independent security review NOT RUN.
- The zizmor job audits only `.github/workflows/d1-ledger-proof-validation.yml`; it is not an independent SAST/SCA audit of the imported JavaScript modules.
- PR #231 docs head `f203b220...`: exact-head check-runs endpoint returned 0; reviews 0; threads 0. Required CI is NOT VERIFIED; keep Draft.

## Reuse First / remediation direction

No new third-party library is needed for this audit; no dependency was installed or adopted. Before implementing a signing/authentication fix, compare GitHub Actions OIDC/JWT provenance and maintained JWT-verification components with a custom HMAC/signature design. The trusted issuer, audience, repository, workflow identity, ref, run, actor, expiry and replay semantics must be explicit. No remediation mechanism is approved or implemented by this pass.

## Result and boundaries

- Source/GitHub read-back: VERIFIED for the exact refs and files listed above.
- API collector hardening controls: VERIFIED by source inspection only.
- Cryptographic origin authentication: NOT VERIFIED; F197-02 open.
- Canonical `/next` controller implementation: BLOCKED / absent.
- PR #230 Pool Contract Validation: NOT VERIFIED.
- Independent security review: NOT RUN.
- Formal PR reviews on #228–#231: 0; no approvals recorded.
- Tests executed in this chat: NOT RUN. Existing exact-head #230 CI log read-back: 10/10 files, 147/147 tests passed.
- Runtime/code changes: 0. Documentation changes only.
- Secrets read: 0. Provider calls: 0. Agent dispatches: 0. Hosted D1 writes: 0. Deployments/merges: 0. Paid resource changes: 0.
- Contour A: NOT ACCEPTED. Contour B: BLOCKED.

## Next mission

Define and independently review the `/next` trust-root contract before implementation: evaluate GitHub Actions OIDC/JWT and existing verifier reuse, specify issuer/audience/workflow/ref/run/actor claims, replay/idempotency and negative fixtures, then update the D1 adapter only after the contract is reviewable. Keep PRs #228–#231 Draft until exact required checks, independent security review, provenance and governance gates pass.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md