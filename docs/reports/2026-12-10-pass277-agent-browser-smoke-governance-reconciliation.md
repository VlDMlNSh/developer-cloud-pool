# Pass 277 — Agent Browser runner smoke completion and governance reconciliation

Date: 2026-12-10

## Status

**SUCCEEDED (bounded smoke validation) / NOT QUALIFIED (browser isolation and persistent service) / Contour A BLOCKED.**

The previous Pass 275 package-inspection failure is cleared at the smoke-harness level. This does not qualify a persistent browser executor or establish safe external-network isolation.

## Target and repository state

- Repository: `VlDMlNSh/developer-cloud-pool`
- Canonical branch: `Основной` @ `c0ab6a2e610901e3f070c59e895897416416c9a1`.
- Working branch: `ops/agent-browser-runner-setup-2026-12-10`.
- Pass 277 target / tested implementation SHA: `98790b64a3b3b8e480dde81bdc03c7eac53c95ec`.
- PR #246: OPEN / DRAFT / UNMERGED; head `98790b64a3b3b8e480dde81bdc03c7eac53c95ec`; base SHA `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`; 66 commits, 25 changed files; 0 formal reviews and 0 review threads; GitHub reports mergeable=false.
- PR #247: OPEN / UNMERGED; head `72addb0c12806b60f48e39920d627696cb7e563f`; base canonical SHA `c0ab6a2e610901e3f070c59e895897416416c9a1`; corrective deletion of two accidentally committed documentation files; 0 formal reviews; GitHub reports mergeable=true. No merge performed.
- Compare canonical HEAD to PR #246 head: 66 commits ahead / 2 behind; merge base remains `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`. Rebase/update and exact-head revalidation are required before review/merge.

## Execution evidence

GitHub Actions run [48504375916](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48504375916):
- Event: push; branch `ops/agent-browser-runner-setup-2026-12-10`; exact head SHA `98790b64a3b3b8e480dde81bdc03c7eac53c95ec`.
- Workflow: Agent Browser Runner Smoke; run #124; completed SUCCESS.
- Job [149006638033](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48504375916/job/149006638033): SUCCESS on ephemeral `ubuntu-24.04`.
- All job steps completed successfully: pinned Node.js 22; Agent Browser 0.45.0 and Chromium installation; official Google Chrome stable package metadata comparison (download/archive inspection only); Chromium sandbox-helper metadata inspection; read-only runner isolation capability probe; local browser-control smoke.
- The final local browser-control step asserted the synthetic page marker `AGENT_BROWSER_RUNNER_SMOKE_OK` via snapshot. No external website was used.
- The workflow run and job records are accessible; the step summary values for package helper ownership/mode/capabilities and runner isolation probe are not exposed in the retrieved check-run payload. Therefore those detailed values remain NOT VERIFIED in this report.
- The smoke workflow's isolation probe records capabilities but does not enforce every isolation capability as a hard qualification gate. A successful workflow is not proof that all isolation checks passed.

## Results and limits

- Chrome package download/archive-inspection harness: SUCCESS at workflow-step level; package was not installed.
- Agent Browser installation and local browser control: SUCCESS on an ephemeral hosted runner.
- External public website navigation during this run: NOT RUN.
- Chromium sandbox enforcement and isolation suitability: NOT VERIFIED by this run; prior Pass 273/274 recorded `No usable sandbox!` in constrained modes. No `--no-sandbox` bypass used.
- Root-owned setuid helper activation, file capability activation, package installation, browser execution using the downloaded Google Chrome package: NOT RUN.
- Persistent browser service, authenticated remote UI, durable state, task routing, quotas, and executor qualification: NOT VERIFIED / NOT IMPLEMENTED as a complete accepted system.
- The hosted runner is ephemeral and is not a persistent service host.

## Governance and exact-head CI

- Active ruleset [26550182](https://github.com/VlDMlNSh/developer-cloud-pool/rules/26550182) targets `refs/heads/Основной`, requires PR and review-thread resolution, has 0 required approving reviews, and has no bypass actors.
- Branch API reports `protected=false` / legacy branch protection disabled; this is not equivalent to ruleset status. The historical direct documentation commits and current PR state require governance follow-up; no bypass or merge was attempted in this pass.
- PR #246 has 0 formal reviews and 0 review threads. Its latest SHA has one successful push smoke check run, but `pull_request` workflow run listing for that SHA returned no runs. Combined commit status is `pending` with 0 status contexts. Thus exact-head PR CI is NOT VERIFIED.
- PR #247 has 0 formal reviews. Its mergeable=true state does not satisfy review/governance gates; no merge.
- Gemini controller `.github/workflows/gemini-batch-dispatch-controller.yml` is absent from the canonical `.github/workflows` listing. Gemini roles 1–3: NOT RUN. Claude Code on server 3: NOT VERIFIED.
- No secrets read, provider/model calls, SentinelX/Cloudflare mutation, deployment, production change, billing action, firewall/route/sysctl/cgroup mutation, or persistent state change.

## Reuse First

- Continue REUSE of upstream Vercel Labs Agent Browser (Apache-2.0), pinned at 0.45.0, rather than building a custom browser-control CLI.
- No new dependency or OSS component introduced in this documentation/verification pass; no additional component selection was required.
- The official Google Chrome package remains an evaluation candidate only, not a qualified runtime replacement.

## Metrics

- Actual engineering time: NOT MEASURED.
- CI: one exact-head push smoke run SUCCESS; exact-head PR CI NOT VERIFIED; PR #246 status contexts empty/pending.
- Defects: previous Chrome archive path inspection failure no longer reproduces in the latest successful workflow; detailed package/helper metadata is not retrievable from current check-run output.
- Risks: no verified Chromium sandbox mode; branch divergence (66 ahead / 2 behind); governance correction PR #247 unreviewed; PR #246 has no independent review and is not mergeable.
- Progress percentage: NOT REPORTED; available evidence is insufficient to quantify total Contour A completion.

## Next step

Reconcile PR #246 against canonical HEAD without bypassing rulesets; verify PR-event CI and collect the actual workflow step summary/artifact evidence for sandbox helper and isolation probe. Then obtain independent security/governance review. Do not install/activate a sandbox helper or use `--no-sandbox`. Contour B remains BLOCKED until Contour A is independently ACCEPTED.
