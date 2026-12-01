# Pass 161 checkpoint — invocation-time backend verifier clock

Date: 2026-12-01
- Target branch: `feat/pass159-trusted-time-verifier-binding-2026-11-30`; target SHA before change: `ef9960f82e2bac5a0889f0de32235909dd71d1c7`.
- Finding: Pass 159 passed `trustedNowMs` to the authority callback, but `createTrustedBackendAttestationVerifier(trustedNow)` captured a timestamp at construction and returned a one-argument callback. A production composition using it could evaluate key lifecycle against stale time.
- Change: verifier callback now accepts `(record, trustedNow)`; trusted factory binds only the controller-owned keyring and consumes time at invocation.
- Reused existing Node built-in Ed25519 verifier, canonical signing logic and keyring; new dependencies 0.
- Added synthetic Ed25519 callback test: accept at `notBefore`, deny before `notBefore`, deny at `notAfter`; production factory remains deny-only while trust root is empty.
- Source blob: `93bebebdb1c5e0feb70da3f264e440818a24073c`; test blob: `a8ced9171060ea0e4b51d473a8431e08f2169086`.
- Local tests NOT RUN. Exact-head Pool Contract Validation PENDING / NOT VERIFIED. Independent review NOT RUN.
- No secrets, key provisioning, provider calls, dispatch, hosted D1, executor, deployment, merge, production mutation or paid resources.
- `dispatch=false`; `executionAuthorized=false`.
- Contour A BLOCKED / NOT QUALIFIED / NOT ACCEPTED; Contour B DEFERRED.
- Report: `docs/reports/2026-12-01-pass161-invocation-time-backend-verifier.md`.
- Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md