# Pass 157 checkpoint — owner-label migration compatibility (2026-11-30)

- Target PR #188 head `873d41c4fc98576cc4bbd3ac4e5cc03d606dae3f`; default HEAD `34e8c055d20874966382a9de1b0c4ed341a667d2`; exact PR merge-result observed in CI `03aaddf...`.
- Exact Pool Contract run 46502396651 / job 142143610102 SUCCESS; 42/42 contract tests. Zizmor 1.33.1 still reports High `dangerous-triggers` on `issue_comment` and Low `adhoc-packages`; `--no-exit-codes` makes this advisory/non-gating.
- Exact D1 run 46502396640 / job 142143582847 SUCCESS; 9 files / 140 tests.
- `issues.labeled` is not a YAML-only substitution: API collector, v1 Node and Workers validators, Actions context mapping, D1 integration, tests, contract validator and activation docs all hardcode issue_comment + comment identity.
- Actions context exposes webhook payload but not HTTP delivery headers; GitHub documents `X-GitHub-Delivery` as a direct webhook HTTP header. No authoritative unique label event ID/replay identity has yet been proven. Run ID alone is not proof of original delivery identity.
- Decision: no partial label migration. Keep current controller read-only/non-dispatching and High finding open. Next prove unambiguous timeline event ID correlation via Issues Events REST/GraphQL, or use explicitly owner-operated read-only workflow_dispatch with fixed inputs. If no replay-safe mechanism, keep NOT RUN. Any migration requires attestation v2 and D1 receipt/idempotency migration.
- PR #188 OPEN/DRAFT/UNMERGED; 0 reviews/threads; default workflow NOT FOUND; live controller NOT RUN. No secrets/providers/dispatch/executor/hosted D1/deploy/merge/paid resources. Actual time NOT MEASURED; independent security review NOT RUN.
- Report: `docs/reports/2026-11-30-pass157-label-event-replay-design.md`.
- Next: inspect supported Issues Events REST/GraphQL schema and permission scope; test deterministic correlation and replay behavior. No migration before proof.
- Canonical MediaHub map: https://github.com/VlDMlNSh/mediahub-os/blob/docs/mediahub-chat-tree-map-20261012/docs/architecture/MEDIAHUB-CHAT-TREE-MAP.md
