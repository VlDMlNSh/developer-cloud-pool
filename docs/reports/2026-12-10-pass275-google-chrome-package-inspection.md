# Pass 275 — official Google Chrome package provenance and sandbox-helper metadata

Date: 2026-12-10

## Status

**RUNNING / NOT VERIFIED.** The latest implementation adds path normalization for the archive's `./...` paths. Exact-head push run [48504253810](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48504253810) is PENDING at the latest read; exact-head PR run is not yet visible. No package installation, helper execution, SUID/capability activation, or browser sandbox launch using the candidate package was performed.

## Target and scope

- Repository: `VlDMlNSh/developer-cloud-pool`
- Canonical base: `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`
- Working branch: `ops/agent-browser-runner-setup-2026-12-10`
- Latest implementation SHA: `62cbd354af3db63bc09fcb082d8041d9f0821c03`
- PR #246: OPEN / DRAFT / UNMERGED.
- Scope: verify Google's official Linux package signing key, use APT's signature-verified metadata to download (not install) `google-chrome-stable`, and inspect the package archive's `chrome-sandbox` entry and read-only metadata.
- Prohibited: package installation, post-install scripts, helper execution, ownership/mode/capability changes, `--no-sandbox`, firewall/route/sysctl/cgroup changes, secret access, model/provider calls, agent dispatch, merge, deployment, or production changes.

## Reuse First

- REUSE candidate: Google's official `google-chrome-stable` Debian package from `https://dl.google.com/linux/chrome/deb/`.
- Official Google Linux package signing documentation identifies primary fingerprint `EB4C1BFD4F042F6DDDCCEC917721F63BD38B4796`: https://www.google.com/linuxrepositories/
- The workflow pins that primary fingerprint, uses a temporary isolated GPG home and repository-scoped APT keyring, and does not install the package.
- Decision: **ADAPT for evaluation only; NOT QUALIFIED for browser runtime**. Do not activate a helper or replace Agent Browser-managed Chromium until archive metadata, runtime compatibility, sandbox behavior, and independent security review are complete.

## Execution evidence and defects

1. SHA `e3f167f981bdb1fb20af13b5d2610dcc14d53776`, PR run [48503572355](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48503572355): FAILED. GPG reported that default `/home/runner/.gnupg` did not exist. No package was installed.
2. SHA `8c1f0377571aee2d672f7c98495e0f8db62f7d4c`, push run [48503704884](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48503704884): FAILED after the official APT InRelease and package index were fetched and verified, and package `google-chrome-stable 159.0.8154.58-1` (amd64, 152 MB) was downloaded. Archive listing failed because an early-exit pipeline caused SIGPIPE under pipefail.
3. Corrected the isolated temporary `GNUPGHOME`, full package-list consumption before filtering, and shell summary formatting. Latest implementation SHA: `62cbd354af3db63bc09fcb082d8041d9f0821c03`.
4. Exact-head Pool Contract Validation PR run [48503872028](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48503872028): SUCCESS.
5. Exact-head Agent Browser Runner Smoke PR run [48503872083](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48503872083): RUNNING at checkpoint.
6. Exact-head Agent Browser Runner Smoke push run [48503865664](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48503865664): FAILED after package download and archive extraction reached a path check; source inspection identified a likely `./` prefix normalization mismatch, corrected in latest SHA `5ff3780cbb5176f07c01640f4516e6ca147edcf7`.
7. Latest implementation SHA `5ff3780cbb5176f07c01640f4516e6ca147edcf7`: Agent Browser Runner Smoke push [48504253810](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48504253810) PENDING at latest read.

## Results

- Official key primary fingerprint: matched in the second attempt before APT update.
- APT repository metadata and package download: signature-verified and completed in the second attempt.
- Package installation: NOT RUN.
- Package archive `chrome-sandbox` path, archive owner/mode, extracted helper hash, and candidate mount options: NOT VERIFIED; archive listing failed before recording these.
- File capabilities: NOT VERIFIED; non-root extraction metadata would not be authoritative for package xattrs.
- Helper execution and sandbox launch: NOT RUN.
- Existing Agent Browser-managed Chromium sandbox remains BLOCKED as established by Pass 273/274.

## Governance correction

The report and checkpoint were initially created without specifying the working branch, so the GitHub Contents API wrote them to the default branch. This was an unintended direct documentation write and did not follow the PR-only governance path. Copies now exist on this working branch. Corrective PR [#247](https://github.com/VlDMlNSh/developer-cloud-pool/pull/247) removes the accidental canonical-branch copies; it is OPEN / UNMERGED with 0 formal reviews. No further direct writes to the canonical branch were performed. This is a governance defect, not hidden as a successful documentation pass.

## Security and governance

- No secrets or credentials read.
- No provider/model calls; Gemini and Claude dispatch NOT RUN.
- No changes to SentinelX, Cloudflare, billing, production, runner firewall, routes, sysctls, cgroups, or persistent state.
- PR #246 remains Draft and unmerged; independent review is still outstanding.
- Contour A remains BLOCKED / NOT ACCEPTED. Contour B remains BLOCKED.

## Metrics

- Actual engineering time: NOT MEASURED.
- Latest exact-head smoke: PENDING on SHA `5ff3780cbb5176f07c01640f4516e6ca147edcf7`; earlier PR smoke on `62cbd354...` FAILED; contract validation SUCCESS only on `62cbd354...`.
- Test-harness defects: missing isolated GPG home; early-exit archive-listing pipeline; shell backtick command substitution; likely `./` archive-path normalization mismatch. Source fixes committed; final validation pending.
- Governance defect: two documentation files accidentally written to default branch; corrective PR #247 OPEN / UNMERGED.
- Browser sandbox qualification: BLOCKED.
- No project completion percentage inferred.

## Next step

Complete exact-head smoke validation on `62cbd354af3db63bc09fcb082d8041d9f0821c03`. If successful, inspect archive helper path, numeric owner/mode, package/hash evidence and candidate `/opt` mount flags. Keep the package uninstalled and helper inactive. Separately submit a corrective PR removing the two accidental default-branch documentation files; do not merge without required governance.

Canonical MediaHub map (reference only; no Contour B work): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
