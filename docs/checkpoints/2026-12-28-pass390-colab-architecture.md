# PASS390 checkpoint — Colab auxiliary compute

Date: 2026-12-28

## Result
- Architecture decision documented: Google Colab is optional interactive experiment compute only, not a Cloud Pool worker or service.
- ADR: [ADR-COLAB-AUXILIARY-COMPUTE.md](../architecture/ADR-COLAB-AUXILIARY-COMPUTE.md)
- Report: [PASS390 report](../reports/2026-12-28-pass390-colab-architecture.md)
- Context Window updated.

## Frozen refs
- Cloud Pool `Основной`: `a831f4a76c66ef12474f8ab4a7ea899d751de4fd`
- MediaHub `main`: `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`
- ADR commit: `db93093f5a53968143534e891ab7dd4c6e0ec3c6`
- Context commit: `c929d2b345be959bef35e65dc1d04c5ebc741331`

## Provider constraints
Official Colab FAQ: dynamic/unpublished quotas; GPU/TPU availability not guaranteed; idle termination; free runtime at most 12h depending on availability and usage. Russian FAQ warns SSH/RDP remote management and bypassing notebook UI may be suspended. No workaround is allowed.
- https://research.google.com/colaboratory/intl/ru/faq.html
- https://research.google.com/colaboratory/faq.html

## Boundaries
- Orchestrated Contour A executors stay on ephemeral GitHub-hosted Actions runners.
- Colab may only be manually started for bounded, interactive experiments on non-sensitive/sample data.
- No dispatcher integration, credentials, secrets, remote agent, tunnels, durable state or web service.
- Colab runtime/GPU/TPU: NOT RUN / NOT VERIFIED.

## Overall
- Contour A: NOT ACCEPTED.
- Contour B: BLOCKED.
- Next: qualify Cloud Pool Issue #96 + D1 admission and build sender/reconciliation.
