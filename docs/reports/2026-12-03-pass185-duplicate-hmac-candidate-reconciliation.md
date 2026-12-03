# PASS 185 — duplicate HMAC verifier candidate reconciliation

Date: 2026-12-03  
Status: VERIFIED — repository reconciliation and duplicate PR retirement.  
Contour A: BLOCKED / NOT ACCEPTED. Contour B: BLOCKED.

## Frozen target and source of truth
- Canonical Cloud Pool default branch: `Основной @ 34e8c055d20874966382a9de1b0c4ed341a667d2`.
- Latest working Context Window at pass start: PR #219 documentation branch, blob `fcb75a46960e5300d3ef03856a12bd854ea0bb2c`, last refreshed by PASS184.
- Existing canonical HMAC candidate: PR #225, base `34e8c055d20874966382a9de1b0c4ed341a667d2`, final tested code/test HEAD `ca6696838e9644821e95d13eabb52ebfa137b955`.
- Duplicate candidate: PR #226, same base; final head `cbfa4e76b1b3afa4fcb7f297fcf141f5ae6ad399`.

## Reconciliation finding
The current Context Window already recorded PASS183 and PASS184 as the canonical implementation and malformed-input hardening. PR #225 has:
- pure raw-byte HMAC-SHA256 verification using Workers-compatible Web Crypto;
- non-extractable verify-only CryptoKey handling;
- fail-closed handling of null/non-object/throwing-getter inputs;
- adversarial tests covering byte changes, malformed input and Web Crypto failures;
- exact-head Pool Contract Validation run `47089268706`, job `144193550476`, SUCCESS with HMAC 27/27, pool contract PASS, five workflow YAML files parsed and dispatch false.

The duplicate PR #226 added a separate verifier module with overlapping purpose and less complete malformed-input protection. Its own Pool Contract run `47168159218` succeeded on source/test SHA `5f45375ad6640b1c39134018cfaef46311afee28`, but a second implementation is not justified and would fragment the security surface.

## Action completed
- Added an explanatory supersession comment to PR #226 (comment ID `7387485705`).
- Closed PR #226 without merge. GitHub read-back confirms state CLOSED, merged=false, final head `cbfa4e76b1b3afa4fcb7f297fcf141f5ae6ad399`.
- Retained PR #225 as the sole HMAC candidate. Re-read confirms OPEN/DRAFT/UNMERGED, exact tested head `ca6696838e9644821e95d13eabb52ebfa137b955`, and zero formal reviews.
- No code was ported from PR #226 to PR #225. No default branch changes.

## Security / governance disposition
- HMAC candidate source and tests are VERIFIED at PR #225 exact head; independent security review is NOT RUN and security qualification NOT VERIFIED.
- Zizmor HIGH `dangerous-triggers` on the separate legacy `issue_comment` controller remains unresolved; no suppression or waiver.
- PR #225's helper is not an HTTP receiver, event parser, authorization predicate, durable replay ledger or dispatch controller.
- Issue #140 current-base D1 lineage/file-ownership reconciliation remains prerequisite before a proposed ingress inbox, migration 0019, Queue, OIDC redemption or receiver deployment.
- Issue #96 exact owner-authored top-level `/next` on Issue #96 remains the only command authority. The proposed authenticated ingress contract has not been approved/implemented.

## Tests and evidence
- This pass performed repository reads and PR metadata/state operations only. No local test suite was run.
- PR #225 evidence: [Pool Contract Validation run 47089268706](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47089268706).
- Duplicate PR #226 own evidence: [Pool Contract Validation run 47168159218](https://github.com/VlDMlNSh/developer-cloud-pool/actions/runs/47168159218); this does not make it the canonical implementation.
- No provider calls, agent dispatch, secret reads, D1/Queue writes, deployment, merge or production mutation.
- Gemini Agents 1–4: NOT RUN. Cloud Pool's approved Gemini batch controller remains NOT FOUND on default. Claude Code: NOT RUN; server-3 identity/capabilities were not verified.
- Actual time, throughput, queue latency, recovery and cost: NOT MEASURED. New dependencies: 0. Qualified executors added: 0.

## Next mission
Follow PASS184's next step: obtain an independent security review of PR #225 and preserve the fail-closed boundary. In parallel, continue Issue #140's current-base D1 lineage/file-ownership reconciliation from PASS179. Do not add a second ledger, receiver, migration 0019, hosted ingress receiver or dispatch before those gates are resolved.

Canonical MediaHub OS map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
