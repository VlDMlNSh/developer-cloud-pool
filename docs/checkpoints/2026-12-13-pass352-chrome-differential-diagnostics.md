# PASS352 checkpoint — Chrome startup differential diagnostics

- Date: 2026-12-13
- Status: diagnostic implementation SUCCEEDED; exact-head CI VERIFIED (2/2); independent review NOT RUN; runtime differential NOT RUN; Contour A NOT ACCEPTED; Contour B BLOCKED.
- Target/base: `Основной` @ `82e6be4d9caef60d20d5144ea2ac51b543e72a84`.
- PR #272: OPEN / READY FOR REVIEW / UNMERGED / mergeable=true; branch `diag/chrome-direct-startup-probe`; exact head `686873d837b0bc6b10d2c7e05dfb9fd2a34ba93b`.
- Changes: direct Chrome probe as `sentinelx`, private profile, loopback-only DevTools, 12-second bound; compare with Agent Browser open bounded to 15 seconds; match HOME/TMPDIR/XDG_RUNTIME_DIR; sanitized allowlisted diagnostic categories; no `--no-sandbox`; raw logs and profile removed.
- Exact-head CI: SentinelX run `49115491390` / job `151084714947` SUCCESS (13 tests); Pool Contract run `49115491372` / job `151084378187` SUCCESS (YAML + pool invariants).
- `bash -n` on the extracted Chrome diagnostic run block: PASS.
- Files read back: workflow blob `26e57cf971be67882cc0e62cec2db491136779fa`; test blob `e1596a03e9106871497d61c2139e93bb01dcd0ac`.
- Governance: active ruleset `26550182`; PR required, resolved review threads required, 0 approvals, no bypass actors. PR #272 has 0 reviews and 0 review threads.
- SentinelX inventory: Free plan, 0 connected, 1 slot available, 5 offline enrolled ephemeral records, 3 disabled. No host activation.
- No runtime dispatch, secret access/write, new enrollment, Gemini/Claude, paid fallback, production action or Contour B work. Latest one-time enrollment value is consumed.
- Next: owner review/merge PR #272; only after merge, use a fresh one-time enrollment value for one bounded runtime diagnostic dispatch.
- Report: [PASS352 report](../reports/2026-12-13-pass352-chrome-differential-diagnostics.md)
- PR: https://github.com/VlDMlNSh/developer-cloud-pool/pull/272
- Workflow: https://github.com/VlDMlNSh/developer-cloud-pool/actions/workflows/sentinelx-ephemeral-runner-dispatch.yml
- Context Window: ../context/GITHUB-CONTEXT-WINDOW.md
- Canonical MediaHub map (reference only; Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md


## Post-merge update

- PR #272 merged by squash: `a729826030ca26718918e0226c84748c215f9d46`; `Основной` HEAD is this merge commit.
- Post-merge Pool Contract Validation run `49116186497` / job `151086871092`: SUCCESS.
- No SentinelX runtime dispatch occurred. Its workflow has only `workflow_dispatch`; connected GitHub tools expose no dispatch or Actions secret write capability. No paid TinyFish automation was used.
- Existing one-time enrollment code is consumed. Owner must replace existing Actions secret `SENTINELX_ENROLL_CODE` with a fresh one-time code and click Run workflow once on branch `Основной`: https://github.com/VlDMlNSh/developer-cloud-pool/actions/workflows/sentinelx-ephemeral-runner-dispatch.yml. Never share the code in chat.
- Runtime differential NOT RUN; browser lifecycle NOT VERIFIED; Contour A NOT ACCEPTED; Contour B BLOCKED.
