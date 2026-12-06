# Pass 217 — Agent Browser on GitHub-hosted runner

Date: 2026-12-07  
Status: **VERIFIED hosted-runner installation and public-page smoke; PR OPEN/DRAFT/UNMERGED; persistent service NOT CREATED.**

## Target and scope

- Canonical base: `Основной` @ `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Parent documentation PR: #236, head `6d010ffc74b7778800dcd9ac8037da04c7b25084`.
- Working branch: `feat/agent-browser-hosted-runner-smoke-2026-12-07`.
- Scope: install the official Agent Browser CLI and Chrome for Testing inside an ephemeral GitHub-hosted Ubuntu 24.04 runner; open a public HTTPS page; capture an accessibility snapshot as short-lived artifact.
- Package pin: `agent-browser@0.45.0`; Node.js 22; external GitHub Actions pinned to full commit SHAs.

## Why this execution model

GitHub-hosted runners are fresh VMs per job. Installation is therefore performed at job start and is available for that job only. It is not a persistent VM, always-on browser daemon, or long-lived Cloud Pool service. This bounded smoke validates that the CLI can run on the free hosted runner; it does not qualify the general-purpose pool executor.

## Security boundary

- `permissions: contents: read`; checkout does not persist credentials.
- Same-repository PR guard; no fork PR execution.
- No repository secrets, GitHub token forwarding, cookies, browser profiles, API keys, model calls, writes, downloads or form submissions.
- Manual URL input is passed through an environment variable, not interpolated into shell source.
- Only HTTPS URLs; reject embedded credentials, query strings, fragments, IP literals, localhost and local host suffixes.
- Browser actions limited to navigation, URL read-back and accessibility snapshot; evidence capped at 1 MiB and retained for one day.
- No paid browser provider or API.

## Verification plan

1. PR CI parses workflow YAML and runs static security-contract validation.
2. Hosted runner installs pinned Agent Browser and Chrome dependencies.
3. `agent-browser doctor` verifies local installation.
4. Browser opens the default public documentation site and captures a snapshot.
5. Inspect the Actions job log and artifact before changing status to VERIFIED.

## Verified hosted-runner evidence

- Upstream source: https://github.com/vercel-labs/agent-browser — Apache-2.0.
- Exact PR head: `6ebde6cd4604f419162e7b7ae8f80e05d6e551dc`.
- Pool Contract Validation run `47708389908`, job `146268108460`: **COMPLETED / SUCCESS** on the exact PR head.
- Agent Browser Hosted Runner Smoke run `47708390002`, job `146268109010`: **COMPLETED / SUCCESS** on the exact PR head.
- Runtime: Node.js `v22.23.5`; npm install of `agent-browser@0.45.0` succeeded; Chrome for Testing `158.0.8127.107` installed.
- `agent-browser doctor`: **8 pass, 1 warn, 0 fail**. The sole warning is missing `ffmpeg`, required only for recording; recording is outside this read-only browsing scope. Headless launch passed.
- Browser opened `https://agent-browser.dev/`, read the resulting page and captured a 14,190-byte accessibility snapshot. The final artifact was downloaded and inspected; it contains `accessibility-snapshot.txt` and `final-url.txt`.
- Artifact: `16012800373`, name `agent-browser-smoke-47708390002`, 4,239 bytes compressed; SHA-256 `dfcf2440757919ac1ac2c320e0d25c4b0eca27f939ce665e08ca94da4ce88abc`; retention until `2026-12-07T22:10:31Z`.
- An earlier contract run `47708340585` failed because the validator declared the browser binding twice. The duplicate was removed in commit `6ebde6cd4604f419162e7b7ae8f80e05d6e551dc`; exact-head contract and browser jobs then passed.
- The manual `workflow_dispatch` interface is defined but is not available from the default-branch Actions UI until this stacked PR chain is merged. Current verified use is the PR-triggered hosted-runner smoke.
- No default-branch write, merge, production deployment, secret read, provider/model call, retired Pool Worker dispatch, or Contour B activity.

## Decision

Proceed only as a read-only browser utility on ephemeral hosted jobs. Installation and public-page browsing are VERIFIED for the PR job. Do not represent this as a persistent browser service or as an accepted Cloud Pool executor. Contour A remains NOT ACCEPTED; Contour B remains BLOCKED.
