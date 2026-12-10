# Pass 262 — Kaggle as an optional batch compute provider (2026-12-10)

## Decision

**ADOPT CONDITIONALLY as an optional, non-critical-path batch accelerator. Do NOT treat Kaggle as a VM host, persistent worker, Control Plane, Web Console host, scheduler, database, or always-on Agent.**

Kaggle Notebooks provide finite remote notebook sessions with selectable CPU/GPU/TPU resources and versioned outputs. The correct Resource Provider abstraction is an ephemeral batch job:
- submit a versioned notebook/script and task-bound inputs;
- observe the remote execution state through Kaggle's CLI/API;
- retrieve the exact version's output bundle;
- validate the result manifest and SHA-256 before artifact ingestion;
- settle usage against a Kaggle-specific quota ledger;
- mark interruption/timeout as retryable or needs-review according to idempotency.

The provider must never be required for Contour A availability. Existing approved GitHub/Cloudflare routes remain primary.

## Target and scope

- Contour A only; Contour B remains BLOCKED until ACCEPTED.
- Canonical Cloud Pool branch `Основной` observed at `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- MediaHub OS canonical `main` observed at `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`.
- Documentation working branch: `docs/pass239-cloudflare-hosted-readiness-2026-12-08`, starting HEAD `eb45fb61f3b6488e166c2993d482994a86bc9c73` (PR #244 draft).
- No runtime code, workflow, secrets, Kaggle account, notebook, dataset, Cloudflare resource, or external service was changed/created in this pass.
- No Kaggle credentials were accessed.

## Reuse First

**REUSE:** official `Kaggle/kaggle-cli` rather than writing a private Kaggle API client.
- Repository: https://github.com/Kaggle/kaggle-cli
- License: Apache-2.0 (GitHub repository metadata).
- Active upstream: latest inspected commit `b1c259cf950700943f3b2f9c399e8092bdb7761d` dated 2026-12-03; repository pushed 2026-12-07.
- Exposes notebook/kernel push, status, logs, output download and accelerator selection.
- Official CLI docs: https://github.com/Kaggle/kaggle-cli/blob/main/docs/kernels.md
- Official API docs: https://www.kaggle.com/docs/api
- Official notebook docs: https://www.kaggle.com/docs/notebooks

No new dependency was added. Pin a reviewed CLI release/version and verify checksum/provenance before any future workflow use.

## Evidence-backed capability and limitations

Official Kaggle notebook docs currently describe:
- CPU/GPU notebook execution up to 12 hours per session; TPU up to 9 hours.
- Up to 20 GB of saved output in `/kaggle/working`.
- Example CPU profile: 4 vCPU and 30 GB RAM; GPU examples include 4 vCPU and about 29 GB RAM.
- Interactive session idle behavior and finite session lifecycle.
- Notebook versioning and scheduled execution.
- Kaggle CLI supports pushing a notebook/script, querying run status, reading logs and downloading output.

Official Kaggle GPU tips describe a weekly GPU quota of 30 hours (sometimes higher depending on demand/resources). Actual accelerator assignment, available quota, queue time, account eligibility and machine type are dynamic and must be checked on the account before each run. Documentation examples list hardware that may be retired or substituted; do not hardcode a P100/T4 as guaranteed.

Official Kaggle CLI docs list accelerator identifiers such as `NvidiaTeslaT4`, `TpuV5E8`, `NvidiaL4`, `NvidiaA100`, `NvidiaH100`, while warning that some options are restricted to competitions or Kaggle admins and the server decides the actual runtime. Therefore use only accelerator options confirmed for the account and a returned runtime attestation; never assume premium accelerator availability.

The Kaggle API has dynamic rate limits. Avoid tight polling loops; use bounded exponential backoff and stop after a configured deadline.

**Network qualification:** official notebook docs expose an Internet setting and metadata field, but a Kaggle community report describes API-pushed notebooks not honoring `enable_internet` as expected. This behavior is NOT VERIFIED for our account/current CLI version. First PoC must test outbound network availability without credentials. Do not design the worker to depend on outbound callbacks.

## Workload fit

| Workload | Decision | Reason |
|---|---|---|
| GPU/TPU ML experiments and benchmarks | ADAPT | Natural Kaggle Notebook workload, bounded sessions |
| CPU batch transforms / dataset processing | ADAPT | Possible, but compare against GitHub runners and quota cost |
| Offline tests, static analysis, reproducible build tasks | ADAPT cautiously | Only if inputs are fully staged and execution fits session bounds |
| Always-on Agent, WebSocket worker, inbound API | REJECT | Session expiry/idle timeout and no durable service guarantee |
| Control Plane, scheduler, database, durable queue | REJECT | Not persistent infrastructure |
| Secret-bearing deployment or production access | REJECT | Untrusted notebook runtime and separate credential boundary |
| Public/private data processing | BLOCKED pending policy/data review | Kaggle data publication, notebook visibility, attached datasets and retention must be assessed per data class |

## Proposed Resource Provider contract

Introduce a provider profile only after the generic Resource Provider Interface exists and its issuer/capability rules are approved.

- Provider ID: `kaggle-notebooks`.
- Resource class: `ephemeral-batch-compute`.
- Resource identity: Kaggle owner/kernel slug + immutable notebook version/session ID.
- Capabilities: CPU; GPU/TPU only when actually granted and attested.
- Availability: `available | queued | running | completed | failed | unknown`.
- Workload eligibility: explicit allowlisted batch profiles only.
- Quota: per Kaggle account; never merge with Gemini, GitHub, or Cloudflare quotas.
- Persistence: artifacts and checkpoints externalized to trusted storage; notebook filesystem is not authoritative state.
- Network: disabled unless a specific task requires it and a separate egress policy allows it.
- Permissions: no owner secrets, provider API keys, OAuth credentials, deployment tokens, or unrestricted repository write credentials inside the notebook.

### Proposed execution lifecycle

1. Scheduler admits only an idempotent, bounded, non-production batch task with task ID, target SHA, timeout, input digests, output schema, and resource budget.
2. Admission creates a signed/immutable task envelope. No secret values are included.
3. Dedicated submitter workflow uses a narrowly scoped Kaggle API credential to submit a versioned notebook. The credential exists only in the submitter job and is never passed as notebook input or environment variable.
4. Kaggle executes the notebook. The notebook writes only task-scoped outputs to `/kaggle/working`; no secrets, cookies, tokens, or owner data are logged.
5. Controller polls run status with bounded backoff; it does not rely on notebook callback or persistent connection.
6. Controller downloads the exact pinned notebook version output; verifies task ID, target SHA, manifest schema, size bounds and SHA-256; then ingests as an untrusted artifact.
7. Fencing prevents stale attempts from committing results. Duplicate/replayed submissions are detected by task ID + attempt ID + notebook version.
8. Quota ledger records requested accelerator, actual runtime, completion state and account-level quota observation.
9. Failed, interrupted, or unknown jobs do not get marked successful; retry only when the task is idempotent and the provider status is unambiguous.

## Security and governance boundaries

- Kaggle notebook code is an untrusted remote workload. Never inject the Kaggle API credential into the notebook runtime.
- Kaggle account identity and quota remain separate from every other provider/account.
- No private repository checkout or private data until data access and egress controls are independently reviewed.
- Do not use Kaggle to bypass GitHub runner policy, Cloudflare controls, provider quotas, or any service's usage terms.
- No tunneling, reverse proxy, web hosting, persistent command shell, or always-on worker.
- No background keepalive or repeated notebook scheduling to simulate a persistent VM.
- Do not upload secrets or sensitive data as notebook inputs, datasets, outputs, logs, or metadata.
- Respect Kaggle Terms, competition-specific rules, privacy, data licenses and retention rules.
- Fail closed when account quota, accelerator identity, visibility, network state, output integrity or task provenance is unknown.

## PoC gates — NOT RUN

Before implementation, a user-authorized Kaggle account must be available and these checks must pass:
1. Create a harmless public/synthetic notebook manually or through the official CLI under the account.
2. Confirm current account eligibility and actual CPU/GPU/TPU availability; capture non-sensitive resource facts only.
3. Run a short CPU job and, only if available, a short GPU job; record wall time, CPU/RAM/GPU identity and quota delta.
4. Confirm notebook session timeout and output retention behavior; ensure no dependency on an interactive browser tab.
5. Test CLI submit/status/log/output download and exact-version retrieval.
6. Verify output manifest and SHA-256 independently.
7. Test behavior when the run is queued, cancelled, times out, fails, or status is unknown.
8. Test Internet disabled first. If a workload needs Internet, test the current UI/API path explicitly without credentials and document actual behavior.
9. Confirm notebook visibility is private/unlisted as intended and inspect attached data/outputs before sharing.
10. Review account-specific quotas and Kaggle terms; no billing or paid Google Cloud integration.

Acceptance threshold for a first PoC: one synthetic CPU batch task with verified exact-version output and digest, no secrets in notebook, no external network dependency, and a clean status lifecycle. GPU remains optional until the account demonstrates actual eligibility and quota.

## Technology decision

- Kaggle CLI: **REUSE** (Apache-2.0, active official upstream).
- Kaggle Notebook execution: **ADAPT** as optional batch compute provider.
- Persistent VM/worker semantics: **REJECT**.
- Custom Kaggle API client: **BUILD not justified**.
- Cloud Control Plane integration: **PLANNED, NOT IMPLEMENTED**.

## Metrics

- Runtime tasks submitted: 0.
- Kaggle account authenticated: NOT VERIFIED.
- Kaggle notebook created: 0.
- CPU/GPU/TPU execution: NOT RUN.
- Account quota: NOT VERIFIED.
- New dependencies: 0.
- Production changes: 0.
- Factual engineering time: not measured.
- Expected gain: access to optional batch GPU/TPU/CPU for ML-heavy workloads; no measured throughput or cost gain yet.

## Next mission

Run the account-scoped, synthetic Kaggle PoC after owner account authorization. Do not add Kaggle to the critical path, do not create secrets or notebooks without an authorized account, and do not change production. If PoC passes, implement a minimal `KaggleNotebookProvider` adapter behind feature flag and a dedicated submit/status/download workflow. If it fails or requires an always-on process, close the integration proposal and retain GitHub/Cloudflare-only execution.
