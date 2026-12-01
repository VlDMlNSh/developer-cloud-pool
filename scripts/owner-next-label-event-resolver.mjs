const REPOSITORY = "VlDMlNSh/developer-cloud-pool";
const REPOSITORY_ID = 1445644538;
const OWNER_ID = 157891068;
const ISSUE_NUMBER = 96;
const ISSUE_ID = 6408791433;
const ISSUE_NODE_ID = "I_kwDOVirI-s8AAAABff5liQ";
const DEFAULT_BRANCH = "Основной";
const WORKFLOW_PATH = ".github/workflows/next-event-controller.yml";
const REQUEST_LABEL = "owner-next-requested";
const MAX_EVENT_TO_RUN_DELAY_MS = 5 * 60 * 1000;
const SHA40 = /^[0-9a-f]{40}$/;

function reject(code) {
  const error = new Error(code);
  error.code = code;
  throw error;
}

function isRecord(value) {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function assertTimestamp(value, code) {
  if (typeof value !== "string" || value.length > 64) reject(code);
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) reject(code);
  return parsed;
}

function assertSafeId(value, code) {
  if (!Number.isSafeInteger(value) || value <= 0) reject(code);
  return String(value);
}

function eventFingerprint(event) {
  return JSON.stringify([
    event.id, event.node_id, event.event, event.created_at,
    event.actor.id, event.issue.id, event.issue.node_id, event.issue.number,
    event.label.name
  ]);
}

/**
 * Resolve an issues:labeled webhook to one authoritative REST timeline event.
 *
 * The webhook payload does not contain the issue-event database ID. The
 * controller must fetch every timeline page covering the bounded correlation
 * interval and pass timelineComplete=true only after that interval is covered.
 * Ambiguous or incomplete evidence fails closed.
 *
 * This helper is a pure, non-dispatching proof component. It does not fetch
 * GitHub data, persist a receipt, or authorize execution.
 */
export function resolveOwnerNextLabelEvent({
  event,
  workflowRun,
  timelineEvents,
  timelineComplete
} = {}) {
  if (!isRecord(event) || !isRecord(workflowRun) || !Array.isArray(timelineEvents)) {
    reject("LABEL_EVENT_INPUT_INVALID");
  }
  if (timelineComplete !== true) reject("LABEL_EVENT_TIMELINE_INCOMPLETE");

  if (event.action !== "labeled" ||
      !isRecord(event.repository) ||
      event.repository.id !== REPOSITORY_ID ||
      event.repository.full_name !== REPOSITORY ||
      event.repository.owner?.id !== OWNER_ID ||
      !isRecord(event.issue) ||
      event.issue.number !== ISSUE_NUMBER ||
      event.issue.id !== ISSUE_ID ||
      event.issue.node_id !== ISSUE_NODE_ID ||
      event.issue.pull_request != null ||
      !isRecord(event.label) ||
      event.label.name !== REQUEST_LABEL ||
      typeof event.label.id !== "number" ||
      !Number.isSafeInteger(event.label.id) ||
      event.label.id <= 0 ||
      !isRecord(event.sender) ||
      event.sender.id !== OWNER_ID) {
    reject("LABEL_EVENT_SOURCE_NOT_ALLOWED");
  }

  const runId = assertSafeId(workflowRun.id, "LABEL_EVENT_RUN_ID_INVALID");
  if (workflowRun.event !== "issues" ||
      workflowRun.run_attempt !== 1 ||
      workflowRun.path !== WORKFLOW_PATH + "@" + DEFAULT_BRANCH ||
      workflowRun.head_branch !== DEFAULT_BRANCH ||
      !SHA40.test(workflowRun.head_sha ?? "") ||
      !Number.isSafeInteger(workflowRun.workflow_id) ||
      workflowRun.workflow_id <= 0 ||
      workflowRun.repository?.id !== REPOSITORY_ID ||
      workflowRun.actor?.id !== OWNER_ID) {
    reject("LABEL_EVENT_WORKFLOW_RUN_MISMATCH");
  }
  const runCreatedAt = assertTimestamp(workflowRun.created_at, "LABEL_EVENT_RUN_TIME_INVALID");

  const matches = new Map();
  for (const candidate of timelineEvents) {
    if (!isRecord(candidate) || candidate.event !== "labeled") continue;
    if (candidate.issue?.id !== ISSUE_ID ||
        candidate.issue?.number !== ISSUE_NUMBER ||
        candidate.issue?.node_id !== ISSUE_NODE_ID ||
        candidate.actor?.id !== OWNER_ID ||
        candidate.label?.name !== REQUEST_LABEL) continue;

    const eventId = assertSafeId(candidate.id, "LABEL_EVENT_ID_INVALID");
    if (typeof candidate.node_id !== "string" ||
        candidate.node_id.length === 0 ||
        candidate.node_id.length > 256) reject("LABEL_EVENT_NODE_ID_INVALID");
    const createdAtMs = assertTimestamp(candidate.created_at, "LABEL_EVENT_TIME_INVALID");
    const delay = runCreatedAt - createdAtMs;
    if (delay < 0 || delay > MAX_EVENT_TO_RUN_DELAY_MS) continue;

    const fingerprint = eventFingerprint(candidate);
    const previous = matches.get(eventId);
    if (previous && previous.fingerprint !== fingerprint) {
      reject("LABEL_EVENT_DUPLICATE_ID_CONFLICT");
    }
    matches.set(eventId, { candidate, fingerprint });
  }

  if (matches.size === 0) reject("LABEL_EVENT_NOT_FOUND_OR_STALE");
  if (matches.size !== 1) reject("LABEL_EVENT_AMBIGUOUS");

  const match = [...matches.values()][0].candidate;
  return Object.freeze({
    schema: "cloud-pool.owner-next.label-event-resolution",
    version: 1,
    sourceEventId: String(match.id),
    sourceEventNodeId: match.node_id,
    sourceEventType: "labeled",
    sourceEventCreatedAt: match.created_at,
    repositoryId: String(REPOSITORY_ID),
    issueNumber: ISSUE_NUMBER,
    issueId: String(ISSUE_ID),
    issueNodeId: ISSUE_NODE_ID,
    labelId: String(event.label.id),
    labelName: REQUEST_LABEL,
    actorId: String(OWNER_ID),
    workflowRunId: runId,
    workflowId: String(workflowRun.workflow_id),
    workflowRunAttempt: 1,
    workflowRunCreatedAt: workflowRun.created_at,
    workflowSha: workflowRun.head_sha,
    dispatch: false,
    executionAuthorized: false
  });
}

export const OWNER_NEXT_LABEL_EVENT_POLICY = Object.freeze({
  repository: REPOSITORY,
  repositoryId: String(REPOSITORY_ID),
  ownerId: String(OWNER_ID),
  issueNumber: ISSUE_NUMBER,
  issueId: String(ISSUE_ID),
  issueNodeId: ISSUE_NODE_ID,
  labelName: REQUEST_LABEL,
  workflowPath: WORKFLOW_PATH,
  defaultBranch: DEFAULT_BRANCH,
  maxEventToRunDelayMs: MAX_EVENT_TO_RUN_DELAY_MS,
  dispatch: false,
  executionAuthorized: false
});
