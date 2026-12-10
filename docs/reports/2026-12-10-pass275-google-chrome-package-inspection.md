# Pass 275 — official Google Chrome package provenance and sandbox-helper metadata

Date: 2026-12-10

## Status

**RUNNING / NOT VERIFIED.** The package-inspection workflow was added to the disposable GitHub-hosted runner smoke job. The latest exact-head workflow run has not reached a terminal state at checkpoint time. No package installation, helper execution, SUID/capability activation, or browser sandbox launch using the candidate package was performed.

## Target and scope

- Repository: `VlDMlNSh/developer-cloud-pool`
- Canonical base: `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`
- Working branch: `ops/agent-browser-runner-setup-2026-12-10`
- Latest implementation SHA: `62cbd354af3db63bc09fcb082d8041d9f0821c03`
- PR #246: OPEN / DRAFT / UNMERGED.
- Scope: verify the official Google Linux package signing key, use APT's signature-verified metadata to download (not install) `google-chrome-stable`, inspect the package archive's `chrome-sandbox` entry and read-only metadata.
- Prohibited in this pass: package installation, post-install scripts, helper execution, ownership/mode/capability changes, `--no-sandbox`, firewall/route/sysctl/cgroup changes, secret access, model/provider calls, agent dispatch, merge, deployment, or production changes.

## Reuse First

- REUSE candidate: Google's official `google-chrome-stable` Debian package from `https://dl.google.com/linux/chrome/deb/`.
- Official Google Linux package signing documentation identifies primary fingerprint `EB4C1BFD4F042F6DDDCCEC917721F63BD38B4796` and the active signing authority: https://www.google.com/linuxrepositories/
- The workflow pins that primary fingerprint, uses a temporary isolated GPG home and repository-scoped APT keyring, and does not install the package.
- Decision: **ADAPT for evaluation only; NOT QUALIFIED for browser runtime**. Do not activate a helper or replace the Agent Browser-managed Chromium until archive metadata, runtime compatibility, sandbox behavior, and independent security review are complete.

## Execution evidence and defects

1. Initial exact-head attempt, SHA `e3f167f981bdb1fb20af13b5d2610dcc14d53776`, PR run [48503572355](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48503572355): FAILED. GPG reported that the default `/home/runner/.gnupg` directory did not exist. No package was installed.
2. Added an isolated temporary `GNUPGHOME`, then ran SHA `8c1f0377571aee2d672f7c98495e0f8db62f7d4c`, push run [48503704884](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48503704884): FAILED after the official APT InRelease and package index were fetched and verified, and `google-chrome-stable` package `159.0.8154.58-1` (amd64, 152 MB) was downloaded. The archive listing pipeline exited early and caused a `tar: stdout: write error` (SIGPIPE/pipefail). This is a test-harness defect, not a package signature failure.
3. Corrected the package-list handling to consume the full listing before filtering, and removed unescaped Markdown backticks from shell summary strings to prevent command substitution. Latest implementation SHA: `62cbd354af3db63bc09fcb082d8041d9f0821c03`.
4. Exact-head Pool Contract Validation PR run [48503872028](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48503872028): SUCCESS.
5. Latest exact-head Agent Browser Runner Smoke PR run [48503872083](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48503872083): RUNNING at checkpoint.
6. Latest exact-head Agent Browser Runner Smoke push run [48503865664](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48503865664): PENDING at checkpoint.

## Results

- Official key primary fingerprint: matched in the second attempt before APT update.
- APT repository metadata and package download: signature-verified and completed in the second attempt.
- Package installation: NOT RUN.
- Package archive `chrome-sandbox` path, archive owner/mode, extracted helper hash, and candidate mount options: NOT VERIFIED; the archive-listing stage failed before recording these.
- File capabilities: NOT VERIFIED; non-root extraction metadata would not be authoritative for package xattrs. Any future report must distinguish archive metadata from extracted filesystem metadata.
- Helper execution and sandbox launch: NOT RUN.
- Existing Agent Browser managed Chromium sandbox remains BLOCKED as established by Pass 273/274.

## Security and governance

- No secrets or credentials read.
- No provider/model calls; Gemini and Claude dispatch NOT RUN.
- No changes to SentinelX, Cloudflare, billing, production, runner firewall, routes, sysctls, cgroups, or persistent state.
- PR #246 remains Draft and unmerged; independent review is still outstanding.
- Contour A remains BLOCKED / NOT ACCEPTED. Contour B remains BLOCKED.

## Metrics

- Actual engineering time: NOT MEASURED.
- Workflow CI: latest exact-head smoke still RUNNING/PENDING; contract validation SUCCESS.
- Defects found in test harness: missing isolated GPG home; early-exit archive-listing pipeline; unescaped Markdown backticks. All three have been addressed in source; final validation is pending.
- Browser sandbox qualification: BLOCKED.
- No project completion percentage inferred.

## Next step

Wait for exact-head smoke runs on `62cbd354af3db63bc09fcb082d8041d9f0821c03` to finish. If successful, inspect the Actions summary/log for the archive `chrome-sandbox` entry, numeric owner and mode, package/hash evidence, and candidate `/opt` mount flags. Keep package uninstalled and helper inactive. Then perform a separate security review before considering any runtime experiment.

Canonical MediaHub map (reference only; no Contour B work): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
