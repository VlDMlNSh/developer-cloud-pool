const REPOSITORY = "VlDMlNSh/developer-cloud-pool";
const REPOSITORY_ID = 1445644538;
const OWNER_ID = 157891068;
const ISSUE_NUMBER = 96;
const ISSUE_ID = 6408791433;
const ISSUE_NODE_ID = "I_kwDOVirI-s8AAAABff5liQ";
const REQUEST_LABEL = "owner-next-requested";

export const OWNER_NEXT_LABEL_CORRELATION_POLICY = Object.freeze({
  repository: REPOSITORY,
  repositoryId: String(REPOSITORY_ID),
  ownerId: String(OWNER_ID),
  issueNumber: ISSUE_NUMBER,
  issueId: String(ISSUE_ID),
  issueNodeId: ISSUE_NODE_ID,
  labelName: REQUEST_LABEL,
  maxEventTimeDeltaMs: 5_000,
  maxEventAgeMs: 120_000,
  maxFutureSkewMs: 5_000,
  dispatch: false,
  executionAuthorized: false
});

function reject(code) {
  const error = new Error(code);
  error.code = code;
  throw error;
}

function isRecord(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function positiveId(value) {
  return (typeof value === "number" && Number.isSafeInteger(value) && value > 0) ||
    (typeof value === "string" && /^[1-9][0-9]{0,31}$/.test(value));
}

function parseTimestamp(value, code) {
  if (typeof value !== "string" || value.length > 64) reject(code);
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) reject(code);
  return parsed;
}

function validateTimeline(timeline) {
  const scope = timeline?.scope;
  if (!isRecord(timeline) ||
      timeline.schema !== "cloud-pool.owner-next.issue-timeline" ||
      timeline.version !== 1 ||
      timeline.complete !== true ||
      timeline.dispatch !== false ||
      timeline.executionAuthorized !== false ||
      !isRecord(scope) ||
      scope.repository !== REPOSITORY ||
      String(scope.repositoryId) !== String(REPOSITORY_ID) ||
      String(scope.ownerId) !== String(OWNER_ID) ||
      scope.issueNumber !== ISSUE_NUMBER ||
      String(scope.issueId) !== String(ISSUE_ID) ||
      scope.issueNodeId !== ISSUE_NODE_ID ||
      scope.endpointPath !== "/repos/VlDMlNSh/developer-cloud-pool/issues/96/timeline" ||
      !Number.isSafeInteger(timeline.pageCount) ||
      timeline.pageCount < 1 || timeline.pageCount > 25 ||
      !Array.isArray(timeline.events) ||
      timeline.events.length > timeline.pageCount * 100 ||
      timeline.eventCount !== timeline.events.length) {
    reject("LABEL_TIMELINE_SCOPE_OR_COMPLETENESS_INVALID");
  }

  return timeline.events;
}

/**
 * Correlate an owner issues:labeled payload with one event in a complete
 * Issue #96 REST timeline. The issue.updated_at field is used only as a
 * bounded timestamp hint; GitHub does not document it as an event-ID or
 * delivery timestamp. This function returns a candidate identity only.
 *
 * consumedEventIds must come from a trusted primary read of the durable
 * receipt store. It is not authoritative when sourced from caller input.
 * This module performs no network, storage, workflow or dispatch operation.
 */
export function resolveOwnerNextLabelEventCandidate({
  webhook,
  timeline,
  observedAt,
  consumedEventIds = []
} = {}) {
  if (!isRecord(webhook) ||
      webhook.action !== "labeled" ||
      !isRecord(webhook.repository) ||
      webhook.repository.full_name !== REPOSITORY ||
      String(webhook.repository.id) !== String(REPOSITORY_ID) ||
      !isRecord(webhook.sender) ||
      String(webhook.sender.id) !== String(OWNER_ID)) {
    reject("LABEL_WEBHOOK_IDENTITY_INVALID");
  }

  const issue = webhook.issue;
  if (!isRecord(issue) ||
      issue.number !== ISSUE_NUMBER ||
      String(issue.id) !== String(ISSUE_ID) ||
      issue.node_id !== ISSUE_NODE_ID ||
      issue.pull_request != null ||
      issue.state !== "open") {
    reject("LABEL_WEBHOOK_ISSUE_INVALID");
  }

  const label = webhook.label;
  if (!isRecord(label) ||
      !positiveId(label.id) ||
      label.name !== REQUEST_LABEL) {
    reject("LABEL_WEBHOOK_LABEL_INVALID");
  }

  if (!Number.isSafeInteger(observedAt) || observedAt <= 0) {
    reject("LABEL_OBSERVATION_TIME_INVALID");
  }
  if (!Array.isArray(consumedEventIds) ||
      consumedEventIds.length > 10_000 ||
      consumedEventIds.some(id => !positiveId(id))) {
    reject("LABEL_CONSUMED_EVENT_SET_INVALID");
  }

  // GitHub's issues webhook payload includes an issue snapshot. updated_at is
  // used as a correlation hint, not treated as an authoritative delivery time.
  const issueUpdatedAt = parseTimestamp(issue.updated_at, "LABEL_ISSUE_UPDATED_AT_INVALID");
  const ageMs = observedAt - issueUpdatedAt;
  if (ageMs > OWNER_NEXT_LABEL_CORRELATION_POLICY.maxEventAgeMs) {
    reject("LABEL_WEBHOOK_SNAPSHOT_STALE");
  }
  if (ageMs < -OWNER_NEXT_LABEL_CORRELATION_POLICY.maxFutureSkewMs) {
    reject("LABEL_WEBHOOK_SNAPSHOT_FROM_FUTURE");
  }

  const events = validateTimeline(timeline);
  const candidateIds = new Set();
  const candidates = [];

  for (const event of events) {
    if (!isRecord(event) || event.event !== "labeled") continue;

    if (!positiveId(event.id) ||
        typeof event.node_id !== "string" ||
        event.node_id.length === 0 ||
        event.node_id.length > 256 ||
        !isRecord(event.actor) ||
        !positiveId(event.actor.id) ||
        !isRecord(event.label) ||
        typeof event.label.name !== "string" ||
        event.label.name.length === 0) {
      reject("LABEL_TIMELINE_EVENT_MALFORMED");
    }

    // The documented REST timeline event schema exposes label[name], but
    // does not guarantee a label numeric ID. If an ID is present, bind it.
    if (event.actor.id.toString() !== String(OWNER_ID) ||
        event.label.name !== REQUEST_LABEL) continue;
    if (event.label.id !== undefined &&
        (!positiveId(event.label.id) || String(event.label.id) !== String(label.id))) {
      continue;
    }

    const createdAt = parseTimestamp(event.created_at, "LABEL_TIMELINE_EVENT_TIME_INVALID");
    if (Math.abs(createdAt - issueUpdatedAt) >
        OWNER_NEXT_LABEL_CORRELATION_POLICY.maxEventTimeDeltaMs) continue;

    const eventId = String(event.id);
    if (candidateIds.has(eventId)) reject("LABEL_TIMELINE_DUPLICATE_EVENT_ID");
    candidateIds.add(eventId);
    candidates.push({ event, createdAt, eventId });
  }

  if (candidates.length === 0) reject("LABEL_TIMELINE_NO_MATCH");
  if (candidates.length !== 1) reject("LABEL_TIMELINE_MATCH_AMBIGUOUS");

  const candidate = candidates[0];
  if (consumedEventIds.some(id => String(id) === candidate.eventId)) {
    reject("LABEL_TIMELINE_EVENT_ALREADY_CONSUMED");
  }

  return Object.freeze({
    decision: "CORRELATED_CANDIDATE",
    sourceEventId: candidate.eventId,
    sourceEventNodeId: candidate.event.node_id,
    sourceEventCreatedAt: candidate.event.created_at,
    sourceEventKey: REPOSITORY_ID + ":" + ISSUE_ID + ":" + candidate.eventId,
    correlationBasis: "owner+issue+label-name+bounded-issue-updated-at-window",
    issueUpdatedAt: issue.updated_at,
    observedAt,
    requiresDurableUniqueReceipt: true,
    requiresIndependentTimestampQualification: true,
    dispatch: false,
    executionAuthorized: false
  });
}
