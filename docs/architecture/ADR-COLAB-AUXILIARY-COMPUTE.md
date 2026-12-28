# ADR: Google Colab as auxiliary compute — not a Cloud Pool worker

- Date: 2026-12-28
- Status: PROPOSED / architecture boundary (documentation only)
- Scope: Contour A Cloud Development Pool and future MediaHub ML/media experiments
- Canonical Cloud Pool base observed: `Основной` @ `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`
- MediaHub canonical base observed: `main` @ `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`

## Decision

Google Colab may be evaluated as an optional, manually initiated, interactive compute notebook for bounded experiments. It MUST NOT be a Cloud Pool control-plane component, persistent worker, unattended agent host, public service host, or remote execution endpoint.

For Contour A, all orchestrated executors continue to run on ephemeral GitHub-hosted Actions runners until an explicitly approved and policy-compliant compute provider is qualified. Colab does not replace GitHub Actions and is not placed behind the Cloud Pool dispatcher.

## Rationale and provider constraints

Google's official Colab FAQ states:
- Colab prioritizes interactive compute; runtimes time out after inactivity and have enforced maximum lifetimes.
- Free-tier notebooks run for at most 12 hours, depending on availability and usage patterns; actual resource limits and accelerator availability are dynamic and unpublished.
- Free GPU/TPU availability is not guaranteed.
- The Russian FAQ specifically warns that remote management (for example SSH or remote desktop) and bypassing the notebook interface for primarily web-interface interaction may be suspended at any time.

Sources:
- https://research.google.com/colaboratory/intl/ru/faq.html
- https://research.google.com/colaboratory/faq.html

These conditions make free Colab unsuitable for dependable unattended workers, durable services, or a scheduler-managed remote execution pool. We must not design workarounds for Colab's restrictions.

## Allowed bounded use

- Interactive notebook experiments initiated by a human.
- Short-lived ML model evaluation, data preprocessing, and media-pipeline prototypes using non-sensitive/sample data.
- Benchmarking CPU/GPU/TPU behavior when the runtime actually offers the accelerator.
- Exporting source notebooks, reproducible scripts, metrics and result artifacts to an approved repository or durable storage after a run.

Every experiment must tolerate VM loss, checkpoint outputs outside the VM, avoid depending on a specific GPU type, and treat runtime availability as best-effort.

## Prohibited architecture use

- Cloud Pool scheduled or unattended workers on Colab.
- SSH/RDP, reverse tunnels, persistent agents, browser automation, or remote-control bridges into free Colab runtimes.
- Serving MediaHub UI, APIs, media files, or model endpoints from Colab.
- Using Colab as durable state, queue, secrets vault, credential broker, or always-on gateway.
- Sharing a Google account or runtime to provide third-party compute access.
- Any attempt to evade usage limits, inactivity termination, or service restrictions.

## Target architecture

```text
Cloud Pool Issue #96 / D1 admission
          |
          v
GitHub Actions hosted runner (orchestrated executors)
          |
          +---- Gemini controller / signed receiver
          |
          +---- CI, provenance, quotas, audit, reconciliation

Human-started Colab notebook (optional, isolated experiment)
          |
          +---- sample/non-sensitive inputs
          +---- bounded interactive compute
          +---- exported notebook/scripts/results
                         |
                         v
              reviewed GitHub artifact / PR
```

No automatic Cloud Pool -> Colab dispatch or credentials are defined.

## Security and governance

- Never place Cloud Pool signing keys, GitHub App private keys, provider API keys, production credentials, or personal/sensitive media in an experimental notebook.
- Do not store authoritative task state or leases in notebook memory or Google Drive mounts.
- Record dataset provenance, model/version, notebook commit, runtime metadata, and output digests for any experiment considered for reuse.
- Reuse First: prefer established libraries and existing GitHub Actions; add Colab only where an interactive accelerator experiment provides measurable value.
- Any future request to promote another compute provider into the executor pool requires a separate policy, identity, quota, isolation, provenance, teardown, and independent qualification review.

## Consequences

Positive: optional access to interactive accelerator experiments without buying or maintaining physical hardware.

Negative: no guaranteed GPU/TPU, no durable uptime, no unattended orchestration, manual session lifecycle, and limited reproducibility unless outputs are explicitly exported.

## Acceptance

This ADR is a design boundary only. It does not claim a Colab account, runtime, GPU/TPU, integration, or experiment has been provisioned or tested. Contour A remains NOT ACCEPTED; Contour B remains BLOCKED.
