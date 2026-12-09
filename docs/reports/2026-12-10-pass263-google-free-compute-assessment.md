# Pass 263 — Google free compute options assessment (2026-12-10)

## Executive decision

Google offers three distinct free/limited compute products relevant to Contour A, but none should replace the durable Cloud Control Plane:

1. **Kaggle Notebooks — ADAPT** as optional ephemeral CPU/GPU/TPU batch compute.
2. **Google Colab Free — ADAPT cautiously** as interactive, user-driven notebook compute for experiments and short batch runs; do not use as a daemon, web host, tunnel, or always-on worker.
3. **Google Cloud Compute Engine Free Tier — CONDITIONAL REUSE** of one small always-free `e2-micro` VM, subject to billing-account eligibility, region and strict monthly quotas. It is the only option among these three that is an actual VM with a persistent disk and normal OS/SSH semantics, but its resources are far too small to be the Jarvis compute pool and it is not globally available.

No account access, cloud resource creation, billing changes, notebook creation, credentials, deployment or runtime code changes occurred in this pass.

## Official source review

### Kaggle Notebooks

Official documentation: https://www.kaggle.com/docs/notebooks
GPU guidance: https://www.kaggle.com/page/GPU-tips-and-tricks
CLI: https://github.com/Kaggle/kaggle-cli

The current notebook documentation describes a Docker-backed notebook session with versioned executions, mounted datasets, optional accelerators and saved notebook versions. Published examples include 4 CPU cores / 30 GB RAM for CPU, P100 GPU configurations and TPU options. The same page states 12-hour CPU/GPU and 9-hour TPU execution bounds, 20 GB auto-saved `/kaggle/working`, and a 20-minute idle timeout for an interactive editor session. GPU guidance separately mentions up to 30 GPU hours/week and up to 9-hour individual sessions. These docs are not fully consistent on session caps; therefore runtime limits must be treated as dynamic and verified in the account. A P100, T4 or TPU is not guaranteed at any particular time; queueing and availability apply.

**Decision:** optional batch provider only. Never use as a persistent VM, long-running daemon, public web host, scheduler, durable queue or authoritative storage. Keep task state and artifacts outside the notebook runtime.

### Google Colab Free

Official FAQ: https://research.google.com/colaboratory/faq.html

Colab Free is a hosted notebook service. Google's FAQ says resources are not guaranteed; usage limits, idle timeouts, maximum VM lifetime and available GPU types vary over time and are not published as fixed quotas. Free notebooks can run for at most 12 hours depending on availability and usage. Google explicitly prioritizes interactive notebook programming and notes that attempts to use a Colab-managed runtime as a web UI/content-generation host can be terminated and fall outside the free tier's intended use.

**Decision:** optional interactive notebook / experiment route, not a Jarvis worker service. No keepalive, tunneling, reverse proxy, web-console hosting, or policy circumvention.

### Google Cloud Compute Engine Free Tier

Official Free Tier terms: https://docs.cloud.google.com/free/docs/free-cloud-features
Compute Engine: https://cloud.google.com/products/compute
Billing docs: https://docs.cloud.google.com/billing/docs

Published Free Tier currently includes:
- One non-preemptible `e2-micro` VM per month, with eligible usage aggregated across supported regions.
- Only `us-west1` (Oregon), `us-central1` (Iowa), or `us-east1` (South Carolina).
- 30 GB-months standard persistent disk.
- 1 GB/month outbound data transfer from North America to destinations except China and Australia.
- The allowance is time-based: total eligible `e2-micro` use up to the hours in the current month; it is not one free VM per region.

Important conditions:
- A valid Cloud Billing account is required even for Free Tier use.
- Usage above free limits is billable on a paid billing account.
- Google may change Free Tier limits with notice.
- The $300/90-day new-user trial is distinct from always-free use. Trial resources may stop when the trial ends unless billing is upgraded; an upgrade can make overages billable.
- The Free Trial account has restrictions, including no GPU additions to VM instances.
- GPUs/TPUs are not part of the e2-micro Free Tier and incur charges when attached.

**Decision:** this is a genuine VM candidate for a tiny, non-critical utility or test endpoint only if the owner already has an eligible billing account and independently accepts the billing exposure. Do not create/upgrade billing, enable paid services, attach accelerators, or create resources as part of this pass. No assumption that this VM can host production Jarvis. Its 1 GB egress allowance is a severe constraint for public traffic and artifact transfer.

## Comparison

| Product | Actual VM? | Free compute | Persistence | Best fit | Jarvis role |
|---|---|---|---|---|---|
| Kaggle Notebooks | No; managed notebook container/session | CPU + quota-limited GPU/TPU | Versioned outputs; session filesystem is ephemeral | ML and batch experiments | Optional batch provider |
| Colab Free | No; managed notebook runtime | Dynamic CPU/GPU/TPU access | Notebook/Drive integration, runtime ephemeral | Interactive development and experiments | Developer-operated experiments only |
| Compute Engine Free Tier | Yes; one e2-micro within quota | Small CPU VM | Persistent disk within 30 GB-months | Small utility, sandbox, lightweight test endpoint | Optional non-critical utility, not core pool |

## Contour A architecture recommendation

- Durable Control Plane, scheduler, database, auth, audit and Web Console stay on approved persistent infrastructure (Cloudflare/approved storage/services as already qualified).
- GitHub-hosted runners remain the controlled CI/execution baseline.
- Kaggle and Colab are separate ephemeral notebook providers, each with its own provider ID, account identity, quota ledger, workload allowlist and artifact provenance.
- Compute Engine Free Tier, if later approved, is a separate VM provider with strict monthly spend/egress guardrails and no GPU.
- No credentials, GitHub write tokens, OAuth sessions, deployment credentials or private user data are injected into notebook runtimes.
- Every result is treated as untrusted until task binding, source SHA, output schema, size and SHA-256 are validated.
- No paid fallback. On quota exhaustion, stop or queue.

## Reuse First and technology decision

- Kaggle CLI: **REUSE**; official project, Apache-2.0, reviewed in Pass 262. Do not add dependency before account PoC and pinned-release review.
- Colab: **REUSE** hosted notebook product; no new client integration justified until a user-operated PoC demonstrates value.
- Compute Engine: **REUSE** managed VM product only under a separately approved billing and resource policy. Do not create Terraform or resources before billing guardrails are proven.
- Custom VM scheduler or notebook daemon: **BUILD rejected**; platform lifecycle does not support the persistent worker guarantees we require.

## PoC and qualification gates — NOT RUN

### Kaggle
1. Run a synthetic CPU notebook and capture machine facts.
2. Confirm exact version output download and SHA-256.
3. Check account GPU quota and actual accelerator assignment; run GPU only if available.
4. Verify timeout, queued, cancelled and failed execution behavior.
5. Confirm no secret enters notebook inputs, logs or artifacts.

### Colab
1. Run a synthetic CPU notebook manually.
2. Capture runtime facts and observed session lifetime.
3. Verify notebook outputs are saved independently of runtime lifetime.
4. No background service, web UI, tunnel or keepalive test.

### Compute Engine
No provisioning until billing and ownership gates are met. If separately authorized:
1. Confirm an existing eligible billing account and project without exposing billing data.
2. Verify selected region, e2-micro eligibility, disk and egress allowance.
3. Configure budget alerts and least-privilege IAM before resource creation.
4. Confirm no GPU, premium networking, load balancer, NAT or other billable add-ons.
5. Use a disposable synthetic test, verify SSH/IAM access, reboot persistence and stop/delete lifecycle.
6. Monitor actual billing export/usage; stop if any cost or eligibility uncertainty appears.

## Results / metrics

- Official docs reviewed: Kaggle, Colab, Google Cloud Free Tier, Compute Engine and Billing.
- Kaggle account authenticated: NOT VERIFIED.
- Colab account authenticated: NOT VERIFIED.
- GCP billing account eligibility: NOT VERIFIED.
- VM created: 0.
- Notebooks created or runs submitted: 0.
- GPU/TPU executions: NOT RUN.
- Billing or quota consumed by this pass: 0 (no cloud action taken).
- Code/workflows changed: 0.
- New dependencies/secrets: 0.
- CI for documentation commit: NOT RUN / no matching push run returned.
- Factual engineering time: not measured; no wall-clock instrumentation available.
- Performance improvement: not measured.

## Status and next mission

- Google product research: VERIFIED from official docs.
- Kaggle provider design: PLANNED (Pass 262).
- Colab provider: PLANNED / optional experiment route.
- Compute Engine VM: BLOCKED pending pre-existing eligible billing account and explicit owner approval for any resource creation.
- Contour A: BLOCKED / NOT ACCEPTED.
- Contour B: BLOCKED.

Next: do not provision GCP. Continue with synthetic Kaggle CPU PoC only after owner-authorized account access is available. Separately, assess whether an existing GCP account already has the always-free e2-micro entitlement; no billing setup or upgrade. Keep all notebook runtimes off the critical path.
