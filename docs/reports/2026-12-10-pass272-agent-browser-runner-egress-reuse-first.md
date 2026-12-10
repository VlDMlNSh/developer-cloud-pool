# Pass 272 — Agent Browser runner egress architecture: Reuse First (2026-12-10)

## Status

- **VERIFIED:** PR #246 refs and state; exact-head CI is 3/3 SUCCESS on `cf172007dbde55c39a4ffc4b555297902ffd8fce`; current Agent Browser workflow/config read-back; primary OSS documentation and release/license evidence reviewed.
- **QUALIFIED (design only):** a local forward proxy plus a process-scoped kernel egress boundary is the most compatible free-tier direction to prototype on the existing standard GitHub-hosted runner.
- **NOT VERIFIED:** actual runner capability for per-user/cgroup firewalling, network namespaces, Bubblewrap, proxy installation, CDP compatibility under isolation, DNS-rebinding resistance, and end-to-end egress enforcement.
- **BLOCKED:** no network isolation is enabled; PR #246 remains OPEN / DRAFT / UNMERGED; independent review remains absent. Contour A remains **BLOCKED / NOT ACCEPTED**; Contour B remains **BLOCKED**.

## Target and bounded scope

Repository: `VlDMlNSh/developer-cloud-pool`

- Working branch: `ops/agent-browser-runner-setup-2026-12-10`
- Starting/target HEAD for this assessment: `cf172007dbde55c39a4ffc4b555297902ffd8fce`
- Canonical branch `Основной`: `8a1cb8e0cda62efbaaf58e8d45d00c813cd73ecd`
- PR #246: OPEN / DRAFT / UNMERGED; base branch remains `Основной`.
- Scope: read-only Reuse First assessment of runner/container egress boundaries, browser DNS routing, and the GitHub Actions control-plane constraint. This pass changes documentation only.
- Prohibited: no host firewall mutation, no egress rules, no runner privilege escalation, no secret access, no workflow dispatch outside the selected CI, no provider/model calls, no Gemini/Claude dispatch, no merge/deployment, no Cloudflare/SentinelX mutation, and no Contour B work.

## Current implementation facts

Read back from `.github/workflows/agent-browser-public-web.yml` and `.agent-browser/*`:

- Agent Browser is pinned to `0.45.0`; the standard `ubuntu-24.04` hosted runner installs managed Chromium in the job.
- The Agent Browser action policy is default-deny and permits only the exact protocol actions `navigate` and `snapshot`; runtime negative probes cover `click`, `fill`, and `eval`.
- The browser domain allowlist includes a curated set of public hosts and the workflow proves one direct off-list top-level navigation (`iana.org`) is rejected.
- Before launching the browser, a Python preflight resolves the requested hostname using the runner's resolver and rejects non-global results. This is a point-in-time preflight, not a control on Chromium's later resolution or on the runner's network stack.
- No proxy is configured; no kernel/network-namespace egress boundary exists. The workflow still does not prove redirects, subresources, WebSocket/EventSource, WebRTC, or DNS-rebinding resistance.
- The browser job does not have repository secrets and is not wired to task dispatch.

## Exact-head verification and governance

All selected runs completed successfully and each run's `head_sha` equals `cf172007dbde55c39a4ffc4b555297902ffd8fce`:

| Workflow | Run | Event | Result |
|---|---:|---|---|
| Agent Browser Runner Smoke | [48490627411](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48490627411) | push | SUCCESS |
| Pool Contract Validation | [48490633127](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48490633127) | pull_request | SUCCESS |
| Agent Browser Runner Smoke | [48490633219](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48490633219) | pull_request | SUCCESS |

- PR #246: 30 commits / 17 changed files at verification; 0 formal reviews; 0 review threads; still Draft.
- Active ruleset #26550182 applies to `refs/heads/Основной`; PR required, deletion/non-fast-forward restrictions active, review-thread resolution required, no bypass actors, configured approving review count 0.
- Classic branch-protection API remains NOT VERIFIED (prior 403 integration permission result); do not conflate it with the verified ruleset.
- Governance Issue #1 is still open. Its variable read-back is historical; current `POOL_DISPATCH_ENABLED` value was not re-read in this pass and remains NOT VERIFIED. Do not dispatch.

## Reuse First assessment

| Component / option | Evidence and fit | Decision |
|---|---|---|
| Vercel Labs Agent Browser | Existing pinned integration, Apache-2.0, already passes smoke and action/domain probes. Its browser-layer allowlist does not replace OS networking controls. | **REUSE** unchanged. |
| Squid forward proxy | Mature upstream project. Squid 7.8 was announced on 2026-10-31 as stable for general production use; upstream repository is active and identifies GPL-2.0. ACL types include hostname (`dstdomain`) and resolved destination address (`dst`). Appropriate for HTTPS CONNECT hostname/port policy, without TLS interception. | **PROTOTYPE / REUSE** as the local forward proxy; verify exact installed package/version and configuration on runner before adoption. |
| Bubblewrap | Upstream `containers/bubblewrap` 0.12.0 (2026-08-26) uses unprivileged user namespaces, provides mount/PID/network namespaces, and is LGPL-2.1-or-later. `--unshare-net` removes network visibility rather than selectively allowing Internet egress. | **ADAPT** only for filesystem/process isolation if runner capability is present; not the egress proxy by itself. |
| Envoy Dynamic Forward Proxy | Apache-2.0, with an asynchronous DNS cache and forwarding support. Current upstream documentation explicitly warns about confused-deputy access to localhost, link-local, metadata and private networks, and calls for network firewalls/default-deny restrictions. | **REJECT for this narrow prototype**: heavier than needed and still requires the same kernel/network boundary. Retain as a later alternative for a multi-tenant proxy service. |
| GitHub-hosted runner private networking / Azure VNET | GitHub documents runner access to public Internet by default and network-policy control when hosted runners are placed in Azure VNET. The documented organization option requires GitHub Team and larger runners; this conflicts with the project's free standard-runner constraint. | **REJECT for current free baseline**; do not silently add a paid dependency. |

Primary references:

- Squid release 7.8 announcement (2026-10-31): https://ml-archives.squid-cache.org/squid-announce/2026-October/000190.html
- Squid upstream repository and GPL-2.0 metadata: https://github.com/squid-cache/squid
- Squid ACL types and hostname/IP matching: https://wiki.squid-cache.org/SquidFaq/SquidAcl
- Bubblewrap upstream NEWS / release notes: https://github.com/containers/bubblewrap/blob/main/NEWS.md
- Bubblewrap upstream design: https://github.com/containers/bubblewrap
- Envoy Dynamic Forward Proxy security warning: https://www.envoyproxy.io/docs/envoy/latest/configuration/http/http_filters/dynamic_forward_proxy_filter
- GitHub-hosted runner private networking: https://docs.github.com/en/actions/concepts/runners/private-networking
- Chromium proxy behavior and implicit bypass rules: https://github.com/chromium/chromium/blob/main/net/docs/proxy.md
- Chromium guidance to prevent direct DNS when using SOCKS proxy: https://www.chromium.org/developers/design-documents/network-stack/socks-proxy/

## Architecture decision for the next prototype

Do **not** add `HTTPS_PROXY` alone and call it egress isolation. Chromium documentation describes proxy bypass behavior for localhost/link-local hosts and the possibility of direct DNS activity by browser components. Its SOCKS guidance documents `--host-resolver-rules` as a way to prevent normal Chrome hostname lookups, but also warns that other browser components can still bypass proxy settings. The kernel/network boundary must therefore be authoritative.

Prototype the following on a disposable GitHub-hosted runner, with no production/task credentials:

1. Keep the browser and proxy separate from the GitHub Actions runner process identity. The runner's own outbound connections must remain untouched.
2. Run the browser under a dedicated unprivileged identity or isolated network namespace. Enforce default-deny egress for that identity, allowing only the local proxy endpoint and the minimum loopback control path proven necessary for Agent Browser/CDP. Deny IPv4 and IPv6 direct egress, UDP DNS, QUIC and WebRTC paths.
3. Run Squid under a separate unprivileged identity. Require HTTPS CONNECT on port 443 only; default-deny all hosts except the curated list; combine hostname ACLs with destination-IP deny rules for loopback, private, link-local, carrier-grade NAT, multicast, reserved and other non-global IPv4/IPv6 ranges.
4. Apply an additional kernel egress restriction to the proxy identity so a DNS answer that changes to a private/link-local address cannot turn the proxy into a path to internal services. Permit only the resolver path and public TCP/443 required for allowed destinations. The proxy's DNS behavior and connection-time address must be verified rather than assumed.
5. Preserve the GitHub runner/agent network identity and confirm the job can still upload logs, report completion and clean up after the browser firewall is active. Do not install a global OUTPUT DROP policy or change the runner's default route.
6. Keep browser/CDP loopback exposure minimal. The Agent Browser CLI daemon/control port must be identified and tested; a broad loopback exception could reintroduce access to host-local services.

### Required prototype test matrix

- Browser identity cannot connect directly to an allowlisted public host over IPv4 or IPv6.
- Browser identity can reach an allowlisted host only through the local proxy.
- Off-list host, arbitrary CONNECT port, HTTP port 80 and direct IP-literal targets are denied.
- A permitted hostname resolving to loopback, RFC1918, link-local, metadata, CGNAT, IPv6 ULA or another non-global destination is denied at the proxy/network layer.
- Rebinding/changed DNS answer between validation and connection cannot reach a non-global address.
- No browser-origin DNS/UDP/QUIC/WebRTC egress bypasses the proxy.
- Redirects, subresources, WebSocket and EventSource are tested; all new target hostnames are checked by the same proxy policy.
- Browser cannot reach unrelated host loopback services; CDP/CLI still functions through only its required local path.
- GitHub Actions runner control-plane traffic, log streaming and job completion continue to work while the browser identity is contained.
- Cleanup removes temporary profiles and scoped firewall state; forced job termination is contained by the ephemeral runner teardown.

## Findings / blockers

- No OSS component alone provides the complete required guarantee. The safe design is a composition: existing Agent Browser policy + mature forward proxy + process/network isolation + kernel-enforced public-address egress limits.
- Squid's domain ACL is not sufficient on its own; address ACLs and kernel egress enforcement are required to guard against DNS changes and private-address access.
- Bubblewrap network namespace isolation alone disables Internet access; attaching a narrowly routed proxy path must be designed and tested.
- GitHub-hosted runner root/sudo access, iptables/nftables capabilities, IPv6 behavior, cgroup v2 availability, unprivileged user namespaces and Agent Browser CDP behavior under a distinct identity are all **NOT VERIFIED**.
- A browser page is untrusted input. The proxy must not become a general-purpose open proxy or expose runner-local services.

## Metrics and execution boundary

- Current-head selected CI: **3/3 SUCCESS**.
- Runtime/network qualification added in this pass: **0** (documentation-only).
- Code/workflow changes: **0**.
- Newly reproduced defects: **0**.
- Formal independent reviews: **0**.
- Fact time: NOT MEASURED. Estimate: NOT PROVIDED. Overall completion percentage is not recalculated; the acceptance denominator includes the remote UI, routing, state, quotas, identity isolation, audit and independent qualification, not just browser CI.
- No secrets read, model/provider calls, Gemini/Claude dispatch, SentinelX mutation, Cloudflare mutation, merge, deployment, production access, or billing/resource change.

## Next step

Pass 273: add a read-only capability probe on a fresh standard `ubuntu-24.04` GitHub-hosted runner (no firewall changes). Record whether the runner supports scoped UID/cgroup controls, IPv4/IPv6 firewall tools, user/network namespaces, Bubblewrap, and Agent Browser's control channel under a dedicated unprivileged user. Only after that probe, implement the smallest isolated Squid prototype and adversarial tests. Keep PR #246 Draft and dispatch disabled.

## Canonical reference

MediaHub OS map (reference only; Contour B remains blocked): https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md


## Post-run governance read-back correction (2026-12-10 06:56 UTC)

The exact-head Pool Contract Validation run [48491384576](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/48491384576), job `148962894740`, completed SUCCESS on `89b66b0bacd438e2c758c610ee8bd5e992a6d9e9`. Its raw job log explicitly exposed the environment value `POOL_DISPATCH_ENABLED: false` while the contract gate passed. Therefore the variable is **VERIFIED FALSE at the timestamp of this job**; this is a time-bounded read-back, not a permanent invariant. Re-read it before any future dispatch attempt. The workflow's contract output was `POOL_CONTRACT_VALIDATION=PASS`.
