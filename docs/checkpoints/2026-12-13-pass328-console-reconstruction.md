# Pass 328 — Cloud Pool Console reconstruction on Pass 327 base

Date: 2026-12-13
Status at initial publication: RUNNING — Git tree reconstructed; exact-head CI and final read-back pending.

## Immutable inputs

- Target base branch: `integration/pass316-d1-ledger-current-base-2026-12-12`
- Target base SHA: `47eda9f01909f8dbb522b84df4ecc9c6b894c9de`
- Source PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/258
- Source branch head: `20bba612b69892e558d099c88bf5a4452e1e82ed`
- New candidate branch: `integration/pass328-console-reconstruction-2026-12-13`
- Canonical branch: `Основной` remains unchanged at the previously verified SHA; this pass does not update it.

## Scope and implementation

Reconstruct the read-only Cloud Pool Console on top of the latest D1 ledger candidate without force-pushing the source branch.

- Reuse the 12 non-overlapping Console, validation workflow and Pass 321–326 checkpoint blobs directly from the source PR.
- Preserve the updated target-base `proofs/d1-ledger/README.md`. The Console branch's one-line migration-ceiling update to 0020 is already present in the newer Pass 327 README, which additionally documents the authenticated fenced checkpoint adapter.
- Compose `docs/context/GITHUB-CONTEXT-WINDOW.md` from the Pass 327 context candidate plus the complete Console Pass 321–326 history. The resulting chronology keeps the historical pass numbers unchanged.
- Add this checkpoint and a replacement draft PR for review.
- No new runtime or development dependencies are introduced.

## Reuse First

Decision: REUSE.

- Reuse the exact reviewed Console blobs and existing Node.js 24.9.0 / npm validation workflow.
- Use GitHub Git Data tree/blob/commit operations to construct a clean descendant of the immutable target SHA; no Git history rewrite and no force update.
- Keep the existing Cloudflare Workers test harness and route-level fail-closed tests. No new framework or provider SDK.

## Security and prohibited actions

- No secret values read or copied.
- No hosted D1 writes, migrations or database creation.
- No Cloudflare Worker deployment, no paid-plan fallback and no billing-scope change.
- No task submission, executor dispatch, model/provider calls or production mutation.
- No merge; draft PR and independent review remain required.

## Validation

At publication: exact-head workflows and PR diff read-back pending. Final CI run IDs, candidate SHA, changed-file inventory and review state must be recorded after GitHub reports their results.

Acceptance boundary: this is integration reconstruction and source-level validation only. It does not qualify authenticated UI, live routing, durable task execution, quota enforcement, session persistence or Contour A acceptance.
