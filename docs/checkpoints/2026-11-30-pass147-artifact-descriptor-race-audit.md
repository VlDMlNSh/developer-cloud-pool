# Pass 147 checkpoint — artifact descriptor / TOCTOU audit

Date: 2026-11-30

- Target SHA: `ac1f9fe93cbcf9332760da9d5832b6fd0ea55eca`.
- Working branch: `docs/pass147-artifact-descriptor-race-audit-2026-11-30` (documentation-only; not a runtime branch).
- Pass 146 implementation PR #189 remains OPEN / DRAFT / UNMERGED.
- Pass 146 validation-only PR #190 remains OPEN / DRAFT / UNMERGED; do not merge.
- Pass 146 exact merge-result CI: `8d51fac599cd373af32ee0ab4a4e78a3386662af`; D1 run `46476313819` SUCCESS; Pool Contract run `46476314126` SUCCESS (42/42 Node tests; harness 7/7).
- Pass 147 finding: string-based path checks followed by separate lstat/readFile calls are vulnerable to concurrent path replacement; nlink is only a point-in-time snapshot; parent directory ancestry is not pinned.
- Reuse First: Node built-in descriptor APIs (open/fstat/read via same fd) are the preferred next adaptation; no new dependency added.
- Remediation: PLANNED / NOT IMPLEMENTED. Parent-directory race requires immutable workspace lifecycle or separately qualified OS primitive.
- Local tests: NOT RUN; no code changed.
- Security review: NOT RUN.
- No secrets, provider calls, dispatch, executor launch, hosted D1 writes, deployment, merge, production mutation or paid resources.
- Contour A BLOCKED / NOT ACCEPTED; Contour B DEFERRED.
- Next: implement descriptor-bound artifact verification with deterministic tests in an isolated code branch; keep synthetic harness inert.
- Report: `docs/reports/2026-11-30-pass147-artifact-descriptor-race-audit.md`.
