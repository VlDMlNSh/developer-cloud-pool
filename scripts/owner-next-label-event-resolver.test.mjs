import assert from "node:assert/strict";
import test from "node:test";
import {
  OWNER_NEXT_LABEL_CORRELATION_POLICY,
  resolveOwnerNextLabelEventCandidate
} from "./owner-next-label-event-resolver.mjs";

const NOW = Date.parse("2026-12-03T00:00:20.000Z");
const EVENT_AT = "2026-12-03T00:00:00.000Z";
const LABEL_ID = 12986470908;

function timelineEvent(overrides = {}) {
  return {
    id: 37163931658,
    node_id: "LE_lADOVirI-s8AAAABiLI9os8AAAAIpySYCg",
    event: "labeled",
    created_at: EVENT_AT,
    actor: { id: 157891068, login: "VlDMlNSh" },
    label: { name: "owner-next-requested" },
    ...overrides
  };
}

function fixture({ events = [timelineEvent()], issue = {}, webhook = {}, timeline = {} } = {}) {
  const baseWebhook = {
    action: "labeled",
    repository: { full_name: "VlDMlNSh/developer-cloud-pool", id: 1445644538 },
    sender: { id: 157891068, login: "VlDMlNSh" },
    issue: {
      id: 6408791433,
      node_id: "I_kwDOVirI-s8AAAABff5liQ",
      number: 96,
      state: "open",
      updated_at: EVENT_AT,
      ...issue
    },
    label: { id: LABEL_ID, name: "owner-next-requested" }
  };
  const baseTimeline = {
    schema: "cloud-pool.owner-next.issue-timeline",
    version: 1,
    scope: {
      repository: "VlDMlNSh/developer-cloud-pool",
      repositoryId: "1445644538",
      ownerId: "157891068",
      issueNumber: 96,
      issueId: "6408791433",
      issueNodeId: "I_kwDOVirI-s8AAAABff5liQ",
      endpointPath: "/repos/VlDMlNSh/developer-cloud-pool/issues/96/timeline"
    },
    pageCount: 1,
    eventCount: events.length,
    events,
    complete: true,
    dispatch: false,
    executionAuthorized: false,
    ...timeline
  };
  return {
    webhook: { ...baseWebhook, ...webhook },
    timeline: baseTimeline,
    observedAt: NOW
  };
}

test("returns one immutable, non-authorizing candidate for a unique fresh event", () => {
  const result = resolveOwnerNextLabelEventCandidate(fixture());
  assert.equal(result.decision, "CORRELATED_CANDIDATE");
  assert.equal(result.sourceEventId, "37163931658");
  assert.equal(result.sourceEventNodeId, "LE_lADOVirI-s8AAAABiLI9os8AAAAIpySYCg");
  assert.equal(result.sourceEventKey, "1445644538:6408791433:37163931658");
  assert.equal(result.requiresDurableUniqueReceipt, true);
  assert.equal(result.requiresIndependentTimestampQualification, true);
  assert.equal(result.dispatch, false);
  assert.equal(result.executionAuthorized, false);
  assert.equal(Object.isFrozen(result), true);
});

test("rejects zero matching timeline events", () => {
  assert.throws(
    () => resolveOwnerNextLabelEventCandidate(fixture({ events: [] })),
    /LABEL_TIMELINE_NO_MATCH/
  );
});

test("rejects multiple matching timeline events in the correlation window", () => {
  const second = timelineEvent({
    id: 37163931659,
    node_id: "LE_lADOVirI-s8AAAABiLI9os8AAAAIpySYCg2",
    created_at: "2026-12-03T00:00:02.000Z"
  });
  assert.throws(
    () => resolveOwnerNextLabelEventCandidate(fixture({ events: [timelineEvent(), second] })),
    /LABEL_TIMELINE_MATCH_AMBIGUOUS/
  );
});

test("rejects a stale webhook snapshot", () => {
  const staleIssue = { updated_at: "2026-12-02T23:55:00.000Z" };
  assert.throws(
    () => resolveOwnerNextLabelEventCandidate(fixture({ issue: staleIssue })),
    /LABEL_WEBHOOK_SNAPSHOT_STALE/
  );
});

test("rejects an issue snapshot timestamp from the future", () => {
  const futureIssue = { updated_at: "2026-12-03T00:01:00.000Z" };
  assert.throws(
    () => resolveOwnerNextLabelEventCandidate(fixture({ issue: futureIssue })),
    /LABEL_WEBHOOK_SNAPSHOT_FROM_FUTURE/
  );
});

test("rejects an owner mismatch in the webhook", () => {
  const webhook = { sender: { id: 42, login: "not-owner" } };
  assert.throws(
    () => resolveOwnerNextLabelEventCandidate(fixture({ webhook })),
    /LABEL_WEBHOOK_IDENTITY_INVALID/
  );
});

test("rejects a timeline event authored by a different actor", () => {
  const event = timelineEvent({ actor: { id: 42, login: "not-owner" } });
  assert.throws(
    () => resolveOwnerNextLabelEventCandidate(fixture({ events: [event] })),
    /LABEL_TIMELINE_NO_MATCH/
  );
});

test("rejects a wrong webhook label", () => {
  const webhook = { label: { id: LABEL_ID, name: "unrelated-label" } };
  assert.throws(
    () => resolveOwnerNextLabelEventCandidate(fixture({ webhook })),
    /LABEL_WEBHOOK_LABEL_INVALID/
  );
});

test("rejects a mismatched timeline label ID when supplied by REST", () => {
  const event = timelineEvent({ label: { id: 99, name: "owner-next-requested" } });
  assert.throws(
    () => resolveOwnerNextLabelEventCandidate(fixture({ events: [event] })),
    /LABEL_TIMELINE_NO_MATCH/
  );
});

test("rejects an issue, pull request, or repository mismatch", () => {
  assert.throws(
    () => resolveOwnerNextLabelEventCandidate(fixture({ issue: { number: 97 } })),
    /LABEL_WEBHOOK_ISSUE_INVALID/
  );
  assert.throws(
    () => resolveOwnerNextLabelEventCandidate(fixture({ issue: { pull_request: { url: "x" } } })),
    /LABEL_WEBHOOK_ISSUE_INVALID/
  );
  assert.throws(
    () => resolveOwnerNextLabelEventCandidate(fixture({
      webhook: { repository: { full_name: "evil/repo", id: 99 } }
    })),
    /LABEL_WEBHOOK_IDENTITY_INVALID/
  );
});

test("rejects an incomplete, altered-scope, or dispatch-enabled timeline", () => {
  assert.throws(
    () => resolveOwnerNextLabelEventCandidate(fixture({ timeline: { complete: false } })),
    /LABEL_TIMELINE_SCOPE_OR_COMPLETENESS_INVALID/
  );
  assert.throws(
    () => resolveOwnerNextLabelEventCandidate(fixture({
      timeline: { scope: { repositoryId: "99" } }
    })),
    /LABEL_TIMELINE_SCOPE_OR_COMPLETENESS_INVALID/
  );
  assert.throws(
    () => resolveOwnerNextLabelEventCandidate(fixture({
      timeline: { scope: { endpointPath: "/repos/other/repository/issues/96/timeline" } }
    })),
    /LABEL_TIMELINE_SCOPE_OR_COMPLETENESS_INVALID/
  );
  assert.throws(
    () => resolveOwnerNextLabelEventCandidate(fixture({ timeline: { dispatch: true } })),
    /LABEL_TIMELINE_SCOPE_OR_COMPLETENESS_INVALID/
  );
});

test("rejects malformed or unavailable time and consumed-event identities", () => {
  assert.throws(
    () => resolveOwnerNextLabelEventCandidate({ ...fixture(), observedAt: 0 }),
    /LABEL_OBSERVATION_TIME_INVALID/
  );
  assert.throws(
    () => resolveOwnerNextLabelEventCandidate(fixture({ issue: { updated_at: "not-a-time" } })),
    /LABEL_ISSUE_UPDATED_AT_INVALID/
  );
  assert.throws(
    () => resolveOwnerNextLabelEventCandidate({
      ...fixture(),
      consumedEventIds: ["37163931658"]
    }),
    /LABEL_TIMELINE_EVENT_ALREADY_CONSUMED/
  );
  assert.throws(
    () => resolveOwnerNextLabelEventCandidate({
      ...fixture(),
      consumedEventIds: ["not-an-id"]
    }),
    /LABEL_CONSUMED_EVENT_SET_INVALID/
  );
});

test("requires a bounded timestamp match and rejects same-actor stale label activity", () => {
  const oldEvent = timelineEvent({ created_at: "2026-12-02T23:59:50.000Z" });
  assert.throws(
    () => resolveOwnerNextLabelEventCandidate(fixture({ events: [oldEvent] })),
    /LABEL_TIMELINE_NO_MATCH/
  );
});

test("repeated webhook payload resolves to the same event key; durable receipt blocks replay", () => {
  const first = resolveOwnerNextLabelEventCandidate(fixture());
  const redelivery = resolveOwnerNextLabelEventCandidate(fixture());
  assert.equal(redelivery.sourceEventKey, first.sourceEventKey);
  assert.equal(redelivery.sourceEventId, first.sourceEventId);
  assert.throws(
    () => resolveOwnerNextLabelEventCandidate({
      ...fixture(),
      consumedEventIds: [first.sourceEventId]
    }),
    /LABEL_TIMELINE_EVENT_ALREADY_CONSUMED/
  );
});

test("policy keeps this resolver non-dispatching", () => {
  assert.equal(OWNER_NEXT_LABEL_CORRELATION_POLICY.dispatch, false);
  assert.equal(OWNER_NEXT_LABEL_CORRELATION_POLICY.executionAuthorized, false);
});
