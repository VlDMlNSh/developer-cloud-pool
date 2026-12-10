# Pass 278 — exact-head smoke and Chromium isolation evidence

Date: 2026-12-10

## Status

**SMOKE WORKFLOW: SUCCEEDED. Browser isolation qualification: BLOCKED / NOT QUALIFIED. Contour A: BLOCKED / NOT ACCEPTED.**

The CI result is a successful diagnostic workflow, not a pass of every optional capability probe. The job deliberately records unavailable isolation modes without failing the overall job.

## Scope and refs

- Repository: `VlDMlNSh/developer-cloud-pool`
- Canonical `Основной`: `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Working branch before this documentation commit: `ops/agent-browser-runner-setup-2026-12-10` @ `aff2ad612f02570399a93169ea440eba1ba7c2e6`.
- Tested implementation and smoke SHA: `aff2ad612f02570399a93169ea440eba1ba7c2e6`.
- PR #246 OPEN / DRAFT / UNMERGED; head `aff2ad612f02570399a93169ea440eba1ba7c2e6`; base `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`; 69 commits / 27 changed files; mergeable=false.
- PR #247 OPEN / UNMERGED; corrective deletion of two unintended docs commits from canonical; 0 reviews; mergeable=true. No merge performed.

## Exact-head CI evidence

- Workflow run [48507617583](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48507617583): completed SUCCESS on push, exact head `aff2ad612f02570399a93169ea440eba1ba7c2e6`.
- Job [149017968670](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48507617583/job/149017968670): completed SUCCESS on ephemeral `ubuntu-24.04`.
- All named workflow steps completed successfully: pinned Node.js 22; Agent Browser 0.45.0 + Chromium install; Google Chrome stable package metadata/archive inspection; Chromium helper metadata inspection; read-only isolation capability probe; local browser-control smoke.
- Job logs are available and were read. Workflow artifact list is empty; GitHub API does not expose the step-summary payload, so do not claim summary-only values that are not in logs.
- No `pull_request` event run was returned for this SHA. Exact-head PR-event CI remains NOT VERIFIED.

## Browser / sandbox findings from job logs

- Standard runner-context local browser control succeeded: `agent-browser` launched Chromium, wrote synthetic page content, and snapshot returned `AGENT_BROWSER_RUNNER_SMOKE_OK`.
- Runner identity: UID 1001 (`runner`).
- Available: passwordless sudo, root network namespace, root mount namespace, read access to iptables/ip6tables/nft rules, drop-to-nobody, root CAP_NET_ADMIN and CAP_SYS_ADMIN.
- Unavailable: unprivileged user namespaces; bubblewrap absent; cgroup v2 root and `cgroup.subtree_control` not writable.
- Separate-UID browser launch: **UNAVAILABLE**; Chrome exited before DevToolsActivePort and stderr reported `No usable sandbox!`.
- Network-namespace probe verified loopback-only interface and no IPv4/IPv6 default route, but browser launch inside that namespace was **UNAVAILABLE** with the same `No usable sandbox!` fatal error.
- Thus the network namespace itself was observed as isolated, but Agent Browser did not successfully run inside it. Do not represent this as a qualified network-isolated browser.
- No firewall, routing, namespace policy, sysctl, cgroup, package installation, helper ownership, or persistent runner state was changed by the probe.
- No `--no-sandbox` was used.
- Official Google Chrome stable package identified in logs: `google-chrome-stable`, version `159.0.8154.58-1`, architecture `amd64`. It was downloaded/inspected only; not installed. The helper inspection summary is not available through the retrieved API payload, so exact helper ownership/mode/xattrs are NOT VERIFIED.
- Agent Browser's bundled Chromium binary observed: `chrome-160.0.8195.19/chrome`; SHA-256 `eee6647fcd39aee31cbc3e343fc9bf36193baf72d7d984bd6cbf4d131711fcf9`.
- Browser package and local smoke success does not prove public external navigation, task-level egress restrictions, durable task isolation, or a persistent service.

## Security interpretation

The runner has useful privileged namespace primitives, but the available Chromium build cannot start in the tested separate-UID or network-namespace configurations because no usable sandbox is available. The unprivileged user namespace path is unavailable and cgroup delegation is not writable. This is a hard blocker for the proposed isolated browser Worker profile.

Do not activate an extracted helper or mutate ownership/mode/capabilities based on metadata inspection alone. A future helper path requires a separately reviewed provenance and installation design, followed by positive sandbox tests. Do not use `--no-sandbox`.

## PR / governance state

- PR #246 has 0 formal reviews and 0 inline review threads.
- PR #247 has 0 formal reviews.
- PR #246 latest commit check-runs show the smoke workflow SUCCESS; commit status contexts remain empty/pending and no PR-event workflow run is present.
- PR #246 remains 2 commits behind canonical and GitHub reports mergeable=false. No rebase, force update, approval, or merge performed.
- Ruleset 26550182 remains active on `refs/heads/Основной`, PR required, thread resolution required, 0 required approvals, no bypass actors. Legacy branch protection API still reports disabled. The historical direct canonical documentation commits remain a governance discrepancy.
- Canonical `.github/workflows` directory does not contain `gemini-batch-dispatch-controller.yml`; Gemini roles 1–3 NOT RUN. Claude Code on server 3 NOT VERIFIED.
- Issue #5 acceptance criteria remain open: sandboxed execution, per-task isolation, allowlisted external navigation, bounded/scrubbed artifacts, provenance, and independent security review are not all satisfied.
- Issue #1 remains open; keep dispatch disabled and do not enable pool workloads.

## Reuse First

- Retain upstream Vercel Labs Agent Browser (Apache-2.0), pinned to 0.45.0, rather than building a custom browser-control CLI.
- No new dependency or OSS component was introduced in this pass.
- Google Chrome stable was evaluated as a package candidate only; no runtime replacement decision is made.

## Metrics

- Actual engineering time: NOT MEASURED.
- Code changes in this pass: none; documentation and evidence reconciliation only.
- CI: exact-head push smoke SUCCESS; PR-event CI NOT VERIFIED.
- Defects/blockers: no usable Chromium sandbox in tested separate-UID and network-namespace modes; no writable cgroup delegation; no unprivileged user namespaces.
- Risks: PR #246 diverged (69 commits / 27 files, 2 commits behind canonical), no independent review, unresolved governance discrepancy.
- Completion percentage: NOT REPORTED; insufficient verified evidence for a defensible total.

## Next step

Do not enable browser Worker profile. Select and evaluate a supported sandbox/runtime approach that is available on standard free GitHub-hosted runners without disabling Chromium sandboxing or granting unreviewed helper privileges. Re-run exact-head CI and positive tests for separate UID, network isolation, clean profile, allowlisted public HTTPS navigation, redirect handling, artifact bounds, and teardown. Reconcile PR #246 with canonical HEAD, obtain independent security/governance review, and keep Contour B blocked until Contour A is independently ACCEPTED.
