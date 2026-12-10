# Pass 261 checkpoint — local TLS proxy origin handling (2026-12-10)

- Contour A only; Contour B BLOCKED until ACCEPTED.
- Cloud Pool canonical `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- MediaHub OS canonical `main`: `1694cde38c7b7d69baf9676b4908c1bb6e197fbe`.
- Working validation branch: `fix/pass261-e2e-proxy-origin-2026-12-10` @ `8d7af37b72147c3aab13f95d76d7261f0eb5d86d`.
- Pass 261 changes only the test-only Agent browser harness, a source contract test, and the branch filter for the existing browser E2E workflow. No production runtime/auth/security policy changes.
- Harness restores HTTPS request URL only for `/agents/*` when configured HTTPS origin, Origin header, URL host, and Host header all exactly match. Otherwise original request is retained. This avoids weakening production origin validation.
- Reuse: existing Cloudflare Vite/Workers harness and Agent Browser 0.45.0; no new dependencies.
- Exact-head run [48404768357](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48404768357) completed SUCCESS. All workflow steps PASS, including synthetic browser E2E and evidence upload. Browser confirms authenticated shell, Agent Connected before/after reload, mobile 390x844 + desktop 1440x900, no horizontal overflow, and no live provider calls. Artifact [16335526212](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48404768357/artifacts/16335526212), SHA-256 `0d39749dd666063a09c789384ea6af5eafcabe3ca2f5b5a6c8fc8fa2ffc702cc`. Commit compare confirms exactly 3 test-only files changed; production source unchanged. This remains local synthetic qualification, not hosted/production qualification.
- No secrets read, real provider calls, Gemini/Claude dispatch, Cloudflare mutation, deploy, merge, or production write.
- PR #243/#244 remain open drafts; Issue #239 remains open. Active ruleset #26550182 requires PR and review-thread resolution; branch protection details NOT VERIFIED.
- Report: [Pass 261](../reports/2026-12-10-pass261-local-proxy-origin-harness.md).
- Next: poll run 48404768357 to terminal state and inspect its evidence artifact; update this checkpoint and Context Window with actual outcome. Independent review remains required.
- Status: implementation SUCCEEDED; CI RUNNING; Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED.


## Final result
- Run [48404768357](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48404768357) completed SUCCESS on `8d7af37b72147c3aab13f95d76d7261f0eb5d86d`; all workflow steps passed.
- Browser verified synthetic authenticated UI, Agent Connected before/after reload, mobile 390x844 and desktop 1440x900 with no horizontal overflow; no live provider calls.
- Artifact [16335526212](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48404768357/artifacts/16335526212), digest `sha256:0d39749dd666063a09c789384ea6af5eafcabe3ca2f5b5a6c8fc8fa2ffc702cc`.
- Exactly 3 test-only files changed; no production runtime source. Local synthetic qualification VERIFIED; hosted/production qualification and independent security review NOT VERIFIED.
- Contour A BLOCKED / NOT ACCEPTED; Contour B BLOCKED. No merge/deploy.
