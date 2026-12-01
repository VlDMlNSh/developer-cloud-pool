import assert from "node:assert/strict";
import test from "node:test";
import {
  OWNER_NEXT_LABEL_EVENT_POLICY,
  resolveOwnerNextLabelEvent
} from "./owner-next-label-event-resolver.mjs";

const NOW = "2026-12-01T16:40:10Z";
const SHA = "a".repeat(40);

function webhook(overrides = {}) {
  return {
    action: "labeled",
    repository: {
      id: 1445644538,
      full_name: "VlDMlNSh/developer-cloud-pool",
      owner: { id: 157891068, login: "VlDMlNSh" }
    },
    issue: {
      id: 6408791433,
      number: 96,
      node_id: "I_kwDOVirI-s8AAAABff5liQ",
      state: "open"
    },
    label: { id: 12986470908, name: "owner-next-requested" },
    sender: { id: 157891068, login: "VlDMlNSh" },
    ...overrides
  };
}

function workflowRun(overrides = {}) {
  return {
    id: 9876543210,
    run_attempt: 1,
    event: "issues",
    path: ".github/workflows/next-event-controller.yml@Основной",
    head_branch: "Основной",
    head_sha: SHA,
    workflow_id: 98765,
    repository: { id: 1445644538 },
    actor: { id: 157891068 },
    created_at: NOW,
    ...overrides
  };
}

function timelineEvent(overrides = {}) {
  return {
    id: 37163931658,
    node_id: "LE_lADOVirI-s8AAAABiLI9os8AAAAIpySYCg",
    event: "labeled",
    created_at: "2026-12-01T16:40:05Z",
    actor: { id: 157891068 },
    issue: {
      id: 6408791433,
      number: 96,
      node_id: "I_kwDOVirI-s8AAAABff5liQ"
    },
    label: { name: "owner-next-requested" },
    ...overrides
  };
}

test("resolves one authoritative event ID from the issue timeline", () => {
  const result = resolveOwnerNextLabelEvent({
    event: webhook(),
    workflowRun: workflowRun(),
    timelineEvents: [timelineEvent()],
    timelineComplete: true
  });
  assert.equal(result.sourceEventId, "37163931658");
  assert.equal(result.workflowId, "98765");
  assert.equal(result.sourceEventNodeId, timelineEvent().node_id);
  assert.equal(result.labelName, OWNER_NEXT_LABEL_EVENT_POLICY.labelName);
  assert.equal(result.dispatch, false);
  assert.equal(result.executionAuthorized, false);
  assert.equal(Object.isFrozen(result), true);
});

test("duplicate copies of the same timeline event resolve to the same idempotency key", () => {
  const entry = timelineEvent();
  const result = resolveOwnerNextLabelEvent({
    event: webhook(),
    workflowRun: workflowRun(),
    timelineEvents: [entry, { ...entry, issue: { ...entry.issue }, actor: { ...entry.actor }, label: { ...entry.label } }],
    timelineComplete: true
  });
  assert.equal(result.sourceEventId, String(entry.id));
});

test("incomplete timeline coverage fails closed", () => {
  assert.throws(() => resolveOwnerNextLabelEvent({
    event: webhook(), workflowRun: workflowRun(),
    timelineEvents: [timelineEvent()], timelineComplete: false
  }), /LABEL_EVENT_TIMELINE_INCOMPLETE/);
});

test("two distinct matching label operations in the time window are ambiguous", () => {
  assert.throws(() => resolveOwnerNextLabelEvent({
    event: webhook(), workflowRun: workflowRun(),
    timelineEvents: [
      timelineEvent(),
      timelineEvent({ id: 37163931659, node_id: "LE_second_event" })
    ],
    timelineComplete: true
  }), /LABEL_EVENT_AMBIGUOUS/);
});

test("stale, future and missing source events fail closed", () => {
  for (const entries of [
    [],
    [timelineEvent({ created_at: "2026-12-01T16:20:00Z" })],
    [timelineEvent({ created_at: "2026-12-01T16:40:11Z" })]
  ]) {
    assert.throws(() => resolveOwnerNextLabelEvent({
      event: webhook(), workflowRun: workflowRun(),
      timelineEvents: entries, timelineComplete: true
    }), /LABEL_EVENT_NOT_FOUND_OR_STALE/);
  }
});

test("rejects foreign actor, issue, label and pull request source payloads", () => {
  const invalidSources = [
    webhook({ sender: { id: 42, login: "other" } }),
    webhook({ issue: { id: 6408791434, number: 96, node_id: "I_other" } }),
    webhook({ label: { id: 12986470908, name: "architecture" } }),
    webhook({ issue: { id: 6408791433, number: 96, node_id: "I_kwDOVirI-s8AAAABff5liQ", pull_request: { url: "x" } } })
  ];
  for (const source of invalidSources) {
    assert.throws(() => resolveOwnerNextLabelEvent({
      event: source, workflowRun: workflowRun(),
      timelineEvents: [timelineEvent()], timelineComplete: true
    }), /LABEL_EVENT_SOURCE_NOT_ALLOWED/);
  }
});

test("rejects a workflow run from another actor, event, branch, repo or rerun", () => {
  const invalidRuns = [
    workflowRun({ actor: { id: 43 } }),
    workflowRun({ event: "issue_comment" }),
    workflowRun({ head_branch: "feature" }),
    workflowRun({ repository: { id: 1 } }),
    workflowRun({ run_attempt: 2 }),
    workflowRun({ path: ".github/workflows/other.yml@Основной" }),
    workflowRun({ workflow_id: 0 })
  ];
  for (const run of invalidRuns) {
    assert.throws(() => resolveOwnerNextLabelEvent({
      event: webhook(), workflowRun: run,
      timelineEvents: [timelineEvent()], timelineComplete: true
    }), /LABEL_EVENT_WORKFLOW_RUN_MISMATCH/);
  }
});

test("conflicting duplicate records for one event ID fail closed", () => {
  assert.throws(() => resolveOwnerNextLabelEvent({
    event: webhook(), workflowRun: workflowRun(),
    timelineEvents: [
      timelineEvent(),
      timelineEvent({ created_at: "2026-12-01T16:40:06Z" })
    ],
    timelineComplete: true
  }), /LABEL_EVENT_DUPLICATE_ID_CONFLICT/);
});

test("rejects the actual unrelated architecture label event observed in GitHub timeline", () => {
  const unrelated = timelineEvent({
    id: 37163931658,
    node_id: "LE_lADOVirI-s8AAAABiLI9os8AAAAIpySYCg",
    created_at: "2026-11-24T18:10:20Z",
    issue: {
      id: 6588349858,
      number: 172,
      node_id: "I_kwDOVirI-s8AAAABiLI9og"
    },
    label: { name: "architecture" }
  });
  assert.throws(() => resolveOwnerNextLabelEvent({
    event: webhook(), workflowRun: workflowRun(),
    timelineEvents: [unrelated], timelineComplete: true
  }), /LABEL_EVENT_NOT_FOUND_OR_STALE/);
});
