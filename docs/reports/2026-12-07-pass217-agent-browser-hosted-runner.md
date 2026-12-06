# Pass 217 — Agent Browser on GitHub-hosted runner

Date: 2026-12-07  
Status: **IMPLEMENTED IN DRAFT PR; HOSTED INSTALLATION NOT VERIFIED UNTIL ACTIONS RUN COMPLETES.**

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

## Current evidence

- Upstream source: https://github.com/vercel-labs/agent-browser — Apache-2.0.
- Official install path: npm package + `agent-browser install --with-deps`.
- Workflow implementation and contract test are in this PR.
- Hosted run ID, job ID, artifact ID, install outcome and snapshot content: **PENDING / NOT VERIFIED** at report creation.
- No default-branch write, merge, production deployment, secret read, provider/model call, dispatch of the retired Pool Worker, or Contour B activity.

## Decision

Proceed only as a read-only browser utility on ephemeral hosted jobs. Do not represent this as a persistent browser service or as an accepted Cloud Pool executor. Contour A remains NOT ACCEPTED; Contour B remains BLOCKED.
