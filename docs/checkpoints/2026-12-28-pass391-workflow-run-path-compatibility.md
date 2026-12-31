# PASS391 checkpoint — workflow_run.path compatibility

Date: 2026-12-28

## Result
- Fixed the GitHub REST workflow-run path mismatch in the local Cloud Pool API attestation collector.
- Exact allowed workflow path formats: plain `.github/workflows/next-event-controller.yml` and the same path suffixed only with `@Основной`.
- Added 3 regression tests including rejection of an untrusted branch.
- Source/CI status: VERIFIED on PR #288 exact head `17fe443cd7e2e5c1473b00961e11bf2b329d04ed`.
- Live controller/hosted D1/dispatch: NOT QUALIFIED / NOT RUN.

## Evidence
- PR #288: https://github.com/VlDMlNSh/developer-cloud-pool/pull/288
- Isolated D1 Ledger Proof: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52324333821 — SUCCESS, 11/11 files, 162/162 tests, npm check, zizmor 1.33.1 no findings.
- Pool Contract Validation: https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/52324333764 — SUCCESS; dispatch-disabled, YAML and contract checks.
- Current canonical Cloud Pool SHA: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`.
- MediaHub canonical main SHA: `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`.
- Active ruleset #26550182 applies to `refs/heads/Основной`; formal reviews 0; external review deferred per Issue #96 comment #6974279341.

## Boundaries
- Issue #96 remains OPEN and is the only intended owner-only `/next` control surface.
- Canonical `.github/workflows/next-event-controller.yml` is absent.
- D1 proof is local/synthetic; no hosted D1, live event provenance, runner identity/clock, task sender, result collector or provider call is verified.
- MediaHub PR #767 remains unmerged/unconfigured; no cross-repo dispatch.
- No secrets read, no provider calls, no live dispatch, no deployment, no merge or production mutation.
- Gemini assignments: NOT RUN. Contour A NOT ACCEPTED; Contour B BLOCKED.

## Next
Build and validate the trusted-main Issue #96 controller wrapper with dispatch disabled; qualify the hosted durable data plane and trusted runtime dependencies before enabling any sender. Executors remain on GitHub-hosted ephemeral Actions runners.

Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
