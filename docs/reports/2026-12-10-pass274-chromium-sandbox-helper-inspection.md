# Pass 274 — Chromium sandbox helper package inspection (2026-12-10)

## Result

**VERIFIED:** The exact Agent Browser pinned installation uses Google Chrome for Testing 160.0.8195.19 at `/home/runner/.agent-browser/browsers/chrome-160.0.8195.19/chrome`. The package cache contains no `chrome-sandbox` helper, either beside the Chrome binary or elsewhere under `~/.agent-browser/browsers`.

**BLOCKED:** The current Chrome for Testing bundle therefore does not provide the legacy SUID sandbox helper path that could be evaluated for the separate-UID profile. Combined with the prior Pass 273 observation that unprivileged user namespaces are unavailable, Chromium exits with `No usable sandbox` in the tested separate-UID/network-namespace profile.

No helper was created, copied, chmod/chown/setcap'd, or executed. No `--no-sandbox` workaround was used. No firewall, route, sysctl, cgroup, package installation, persistent state, secret or credential was changed/read.

## Scope and target

- Repository: `VlDMlNSh/developer-cloud-pool`
- Branch: `ops/agent-browser-runner-setup-2026-12-10`
- Code target before this pass: `234b9fe5d062ae87665115e5b3c39b6495549193`
- Pass 274 code HEAD: `25014bfecce516e45794cf94766a901550772364`
- Canonical `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`
- PR #246: OPEN / DRAFT / UNMERGED; 52 commits / 21 changed files; formal reviews 0; review threads 0.
- Bounded change: add a read-only metadata step to the existing ephemeral runner smoke workflow. No browser runtime or isolation policy change.

## Reuse-first assessment

- Keep Vercel Labs Agent Browser `0.45.0` and its pinned Chrome for Testing package for the current baseline.
- Do not build or patch a custom Chromium sandbox helper.
- The Chrome for Testing archive installed by the upstream Agent Browser installer is not the distro-integrated Google Chrome package and contains no `chrome-sandbox` helper.
- Candidate next comparison: use a separately installed, official vendor-signed Google Chrome stable Debian package on the disposable runner, then inspect its `chrome-sandbox` ownership, mode, capabilities, package provenance and mount flags before considering any launch. This is **not approved or tested yet**. Do not copy a helper from another package into the Chrome for Testing directory; version/build compatibility and integrity would be unproven.
- Alternative: move browser execution to a runtime that supports sandboxing without unprivileged user namespaces, but only after checking upstream maintenance, license, security posture and Agent Browser/CDP compatibility.
- No package was installed during this pass.

## Exact observed metadata

From push smoke run [48498450013](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48498450013), job 148986490020:

- Agent Browser: `0.45.0`.
- Chrome: Google Chrome for Testing `160.0.8195.19`.
- Binary: `/home/runner/.agent-browser/browsers/chrome-160.0.8195.19/chrome`.
- Chrome binary SHA-256: `eee6647fcd39aee31cbc3e343fc9bf36193baf72d7d984bd6cbf4d131711fcf9`.
- Adjacent `chrome-sandbox`: ABSENT.
- Any `chrome-sandbox` under the Agent Browser browser cache: NONE.
- Helper owner/mode/capability/hash: NOT APPLICABLE because no helper exists.
- Chromium in isolated profiles still logs `No usable sandbox!`.
- The initial metadata step had shell backtick quoting that caused a spurious `Google: command not found` line. It was corrected to use `printf`; the final exact-head runs below exercised the corrected implementation and produced the above metadata.

## Exact-head CI

All three runs identify exact HEAD `25014bfecce516e45794cf94766a901550772364` and concluded SUCCESS:

| Workflow | Event | Run |
|---|---|---|
| Pool Contract Validation | pull_request | [48498457087](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48498457087) |
| Agent Browser Runner Smoke | pull_request | [48498457118](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48498457118) |
| Agent Browser Runner Smoke | push | [48498450013](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48498450013) |

CI success proves the workflow runs and the read-only inspection works. It does **not** qualify the isolated Chromium launch, egress boundary, or browser sandbox.

## Governance and safety

- PR #246 remains Draft / unmerged; 0 formal reviews and 0 review threads.
- Active ruleset #26550182 was last confirmed on canonical branch; classic branch protection API remains NOT VERIFIED due integration permission limitations.
- `POOL_DISPATCH_ENABLED=false` remains the current documented closed-gate state from the preceding exact-head Contract Validation. No dispatch attempted.
- No Gemini/Claude dispatch, provider/model call, secrets read, merge, deployment, production operation, Cloudflare/SentinelX change, or billing action.
- Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.

## Metrics and risks

- Workflow change: one metadata-only step; no runtime policy relaxation.
- Tests: exact-head CI 3/3 SUCCESS.
- New defects: one shell-quoting defect in the first metadata-step revision; corrected before final qualification. No remaining failure in the corrected step.
- Browser isolation: still BLOCKED.
- Actual engineering time: NOT MEASURED.
- No total progress percentage inferred from this isolated browser qualification.

## Next step

Pass 275: evaluate the official Google Chrome stable Debian package as a candidate on a disposable runner. Verify repository signing/provenance, package version, `chrome-sandbox` binary owner/mode/capabilities/hash and mount flags. Do not install or enable a SUID helper until the exact package and threat model are reviewed; if a supported sandboxed launch can be achieved, test it under separate UID and isolated network namespace without `--no-sandbox`. Keep dispatch disabled.

## References

- [PR #246](https://github.com/VlDMlNSh/developer-cloud-pool/pull/246)
- [Issue #5 — Agent Browser ephemeral runner](https://github.com/VlDMlNSh/developer-cloud-pool/issues/5)
- [Pass 273 report](2026-12-10-pass273-runner-isolation-capability-probe-and-launch-estimate.md)
- [Cloud Pool Context Window](../context/GITHUB-CONTEXT-WINDOW.md)
- Canonical MediaHub OS map (reference only; Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
