# Pass 270 — Agent Browser action-policy hardening (2026-12-10)

## Status

- **VERIFIED:** policy narrowed to the only protocol actions needed by this workflow (`navigate`, `snapshot`); interactive/mutating action denials were exercised against the pinned Agent Browser binary; public page read/snapshot succeeded; exact-head CI completed successfully.
- **NOT VERIFIED:** independent external security review; OS/network-layer egress enforcement; DNS rebinding resistance; owner-selected manual dispatch on a non-default approved host.
- **BLOCKED:** PR #246 remains OPEN / DRAFT / UNMERGED with no formal review. Contour A remains **BLOCKED / NOT ACCEPTED**; Contour B remains **BLOCKED**.

## Scope and target

Repository: `VlDMlNSh/developer-cloud-pool`

- Canonical branch `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`.
- Starting working branch head: `d4352e18a0e7516c9b8f504a53ae2c7a1115d923`.
- Code/config review target PR #246; resulting code head for this pass: `3b7a2735df130525f25e7ae9d992b43f5f5b2044`.
- PR #246 base: canonical SHA above; state OPEN / DRAFT / UNMERGED.
- Scope was restricted to Agent Browser v0.45.0 action policy and a runtime regression test. No app/runtime service or Cloudflare changes.

## Reuse First and upstream version qualification

- Continue **REUSE** of Vercel Labs Agent Browser (Apache-2.0), pinned to `0.45.0`; no custom browser runtime or dependency source fork.
- The release listing identifies v0.45.0 as the latest published release in the retrieved release index (published 2026-11-25). Upstream main contains a later commit `95bad4a1944efb5f38824f9a81ab0b4c27825be6` dated 2026-12-08, `fix(policy): enforce documented action policy categories across CLI, daemon, and confirm-actions`. The later source implements `entry_matches`; the pinned v0.45.0 source inspected at `cli/src/native/policy.rs` compares policy entries to protocol action names literally (`a == action`). The pinned CLI parser maps `open` to the protocol action `navigate` and `snapshot` to `snapshot`.
- Upstream issue [#1612](https://github.com/vercel-labs/agent-browser/issues/1612) records the mismatch between documented action categories and the then-current exact matcher. The separate PR [#1629](https://github.com/vercel-labs/agent-browser/pull/1629) was closed without merge; upstream main later recorded the category-matching fix in commit #2896. We did not switch to an untagged main build.
- Compatibility choice: keep the pinned release but configure exact protocol action names, not category assumptions. This preserves deterministic version pinning and avoids relying on undocumented/newer behavior.

## Implementation

Changed `.agent-browser/public-read-only-policy.json`:

```json
{
  "default": "deny",
  "allow": ["navigate", "snapshot"]
}
```

Changed `.github/workflows/agent-browser-public-web.yml`:

- Added `assert_policy_denies` runtime assertions for `click`, `fill`, and `eval`; each must return a nonzero status and the policy's explicit “not in the allow list” denial text.
- Kept the actual workflow path limited to opening the approved URL and taking a bounded snapshot.
- Summary now records the two allowed actions and the three denial checks. The summary line is emitted only after the assertions succeed.
- Existing HTTPS-only target validation, curated domain allowlist, public DNS check, content boundaries, output cap, HTML-escaped untrusted snapshot excerpt, ephemeral GitHub-hosted runner and lack of credentials remain.

Read-back evidence:
- Policy blob: `bf8d412fc422e175b11b96d43dd7b073611e4f1a`; exact allowlist is `["navigate","snapshot"]`, `click` absent.
- Workflow blob: `4a5653e8488a42f00dfa0fae09fb31fd535a2069`; all three negative assertions and the updated summary string present.
- Policy commit: `d01f4a3cb0b02e17214c6de0278c602e3b3708c8`.
- Workflow/test commit and code head: `3b7a2735df130525f25e7ae9d992b43f5f5b2044`.

## Exact-head CI and runtime evidence

All four selected runs report the same exact head `3b7a2735df130525f25e7ae9d992b43f5f5b2044`.

| Workflow | Run / job | Result |
|---|---|---|
| Agent Browser Public Web Browse (push) | [48486155570](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48486155570) / 148945596490 | SUCCESS |
| Agent Browser Runner Smoke (push) | [48486155651](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48486155651) / 148945627110 | SUCCESS |
| Agent Browser Runner Smoke (pull_request) | [48486158163](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48486158163) / 148945434018 | SUCCESS |
| Pool Contract Validation (pull_request) | [48486158258](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48486158258) / 148945434434 | SUCCESS |

Public browse job log read-back confirms:
- `Action policy denial verified: click`
- `Action policy denial verified: fill`
- `Action policy denial verified: eval`
- Target `https://example.com/` accepted after HTTPS, allowlist and public-DNS validation.
- Agent Browser opened Example Domain and reported `snapshot=1284 characters`.
- Workflow completed successfully on the exact code head.

Runner smoke confirms Agent Browser `0.45.0`, browser doctor 8 PASS / 1 optional FFmpeg warning / 0 FAIL, and local Chromium DOM control PASS. The public browse job uses an ephemeral hosted runner; no persistent browser service is created.

## Security limits not closed by this pass

- This is a read-focused browser command policy, not an OS sandbox or hard network read-only boundary. Page JavaScript still executes; network behavior and same-origin page side effects are not prevented by the action allowlist.
- Agent Browser domain allowlisting is browser-level containment, not an operating-system firewall. DNS is checked before Chromium opens the URL; DNS TOCTOU/rebinding is not proven resistant.
- No network egress firewall or independent network-layer enforcement evidence exists for this runner.
- No cookies, credentials, saved browser state, profile reuse, form filling, uploads, downloads or arbitrary evaluation are supplied by this workflow.
- No click/fill/eval actions are available through the current allowlist; the negative tests establish the pinned binary rejects these commands.
- Independent security review and adversarial browser E2E remain NOT RUN.

## Governance and project boundaries

- PR #246 remains OPEN / DRAFT / UNMERGED. Formal reviews and inline review threads were 0 at the last read.
- Active repository ruleset `#26550182` still applies to `refs/heads/Основной`: PR required, deletion/non-fast-forward prohibited, review-thread resolution required, no bypass actors, configured approval count 0.
- Classic branch-protection endpoint remains NOT VERIFIED because the integration received HTTP 403; the active ruleset itself was read successfully.
- No secrets or token values were read. No Gemini or Claude dispatch, provider/model invocation, merge, deployment, Cloudflare/SentinelX mutation, production access or billing/resource change.
- No Contour B work.

## Metrics

- Exact-head selected CI: **4/4 SUCCESS**.
- Public page: 1 approved page, 1,284-character snapshot.
- Explicit negative policy checks: **3/3 denied as expected**.
- Formal reviews: 0.
- New defects reproduced: 0.
- Remaining qualification gaps: independent review; OS/network egress; DNS rebinding; adversarial E2E; owner-selected manual dispatch.
- Fact time: NOT MEASURED. Estimate: NOT PROVIDED. Percentage progress is not recalculated because overall acceptance includes UI, routing, state, quota, isolation, audit and independent qualification.

## Next step

Keep PR #246 Draft. Next pass should focus on a genuinely independent security review and a concrete network-egress/DNS strategy for the hosted runner, without reading secrets or enabling provider dispatch. Re-check PR reviews, ruleset, exact-head CI and provenance before any merge decision. Contour A remains not accepted; Contour B remains blocked.

Canonical MediaHub OS map (reference only; no Contour B work): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
