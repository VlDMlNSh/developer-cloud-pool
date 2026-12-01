const API_ORIGIN = "https://api.github.com";
const REPOSITORY = "VlDMlNSh/developer-cloud-pool";
const REPOSITORY_ID = 1445644538;
const OWNER_ID = 157891068;
const ISSUE_NUMBER = 96;
const ISSUE_ID = 6408791433;
const ISSUE_NODE_ID = "I_kwDOVirI-s8AAAABff5liQ";
const TIMELINE_PATH = "/repos/VlDMlNSh/developer-cloud-pool/issues/96/timeline";
const PER_PAGE = 100;
const MAX_PAGES = 25;

function reject(code) {
  const error = new Error(code);
  error.code = code;
  throw error;
}

function isPlainRecord(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function positiveSafeInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function parsePageNumber(url) {
  const values = url.searchParams.getAll("page");
  if (values.length !== 1 || !/^[1-9][0-9]*$/.test(values[0])) {
    reject("TIMELINE_LINK_PAGE_INVALID");
  }
  const page = Number(values[0]);
  if (!Number.isSafeInteger(page) || page > MAX_PAGES) {
    reject("TIMELINE_LINK_PAGE_INVALID");
  }
  return page;
}

function validateTimelineUrl(href, expectedPage) {
  let candidate;
  try {
    candidate = new URL(href);
  } catch {
    reject("TIMELINE_LINK_URL_INVALID");
  }

  if (candidate.protocol !== "https:" ||
      candidate.origin !== API_ORIGIN ||
      candidate.pathname !== TIMELINE_PATH ||
      candidate.username !== "" ||
      candidate.password !== "" ||
      candidate.hash !== "") {
    reject("TIMELINE_LINK_TARGET_NOT_ALLOWED");
  }

  const keys = [...candidate.searchParams.keys()].sort();
  if (keys.length !== 2 ||
      keys[0] !== "page" ||
      keys[1] !== "per_page" ||
      candidate.searchParams.getAll("per_page").length !== 1 ||
      candidate.searchParams.get("per_page") !== String(PER_PAGE)) {
    reject("TIMELINE_LINK_QUERY_INVALID");
  }

  const page = parsePageNumber(candidate);
  if (page !== expectedPage) reject("TIMELINE_LINK_SEQUENCE_INVALID");
  return candidate;
}

/**
 * Parse a GitHub REST Link header and return only the immediately following
 * page. Links are accepted only for the fixed repository/Issue #96 endpoint.
 * A missing next relation is complete only when a last relation does not
 * indicate that additional pages remain.
 */
export function getNextOwnerNextTimelinePage(linkHeader, currentPage) {
  if (!Number.isSafeInteger(currentPage) ||
      currentPage < 1 ||
      currentPage > MAX_PAGES) {
    reject("TIMELINE_CURRENT_PAGE_INVALID");
  }

  if (linkHeader === null || linkHeader === undefined || linkHeader === "") {
    return null;
  }
  if (typeof linkHeader !== "string" || linkHeader.length > 16 * 1024) {
    reject("TIMELINE_LINK_HEADER_INVALID");
  }

  const entries = linkHeader.split(/,\s*(?=<)/);
  let nextHref = null;
  let lastHref = null;

  for (const entry of entries) {
    const match = /^\s*<([^>]+)>\s*;(.*)$/.exec(entry);
    if (!match) reject("TIMELINE_LINK_ENTRY_INVALID");

    const relMatch = /(?:^|;)\s*rel\s*=\s*"([^"]+)"|(?:^|;)\s*rel\s*=\s*([^\s;]+)/i.exec(match[2]);
    if (!relMatch) reject("TIMELINE_LINK_REL_INVALID");
    const rels = (relMatch[1] || relMatch[2]).trim().split(/\s+/);

    if (rels.includes("next")) {
      if (nextHref !== null) reject("TIMELINE_NEXT_LINK_AMBIGUOUS");
      nextHref = match[1];
    }
    if (rels.includes("last")) {
      if (lastHref !== null) reject("TIMELINE_LAST_LINK_AMBIGUOUS");
      lastHref = match[1];
    }
  }

  const expectedNextPage = currentPage + 1;
  if (nextHref === null) {
    if (lastHref !== null) {
      const lastPage = parsePageNumber(new URL(lastHref));
      const last = validateTimelineUrl(lastHref, lastPage);
      if (lastPage > currentPage) reject("TIMELINE_PAGINATION_INCOMPLETE");
      if (lastPage < currentPage) reject("TIMELINE_LAST_PAGE_BEHIND_CURRENT");
    }
    return null;
  }

  if (expectedNextPage > MAX_PAGES) reject("TIMELINE_PAGE_LIMIT_REACHED");
  const next = validateTimelineUrl(nextHref, expectedNextPage);

  if (lastHref !== null) {
    const lastUrl = new URL(lastHref);
    const lastPage = parsePageNumber(lastUrl);
    validateTimelineUrl(lastHref, lastPage);
    if (lastPage < expectedNextPage) reject("TIMELINE_LAST_PAGE_BEFORE_NEXT");
  }

  return next.toString();
}

function validateTimelineEvent(event) {
  if (!isPlainRecord(event) ||
      typeof event.event !== "string" ||
      event.event.length === 0 ||
      event.event.length > 80 ||
      typeof event.created_at !== "string" ||
      !Number.isFinite(Date.parse(event.created_at))) {
    reject("TIMELINE_EVENT_INVALID");
  }

  if (event.id !== undefined && !positiveSafeInteger(event.id)) {
    reject("TIMELINE_EVENT_ID_INVALID");
  }
  if (event.node_id !== undefined &&
      (typeof event.node_id !== "string" ||
       event.node_id.length === 0 ||
       event.node_id.length > 256)) {
    reject("TIMELINE_EVENT_NODE_ID_INVALID");
  }

  // Label events are the candidate non-issue_comment ingress signal. Their
  // REST shape is intentionally validated without expecting event.issue:
  // issue identity is supplied by the fixed endpoint scope, not each row.
  if (event.event === "labeled") {
    if (!positiveSafeInteger(event.id) ||
        typeof event.node_id !== "string" ||
        event.node_id.length === 0 ||
        !isPlainRecord(event.actor) ||
        !positiveSafeInteger(event.actor.id) ||
        !isPlainRecord(event.label) ||
        typeof event.label.name !== "string" ||
        event.label.name.length === 0 ||
        event.label.name.length > 128) {
      reject("TIMELINE_LABELED_EVENT_INVALID");
    }
    if (event.label.id !== undefined && !positiveSafeInteger(event.label.id)) {
      reject("TIMELINE_LABEL_ID_INVALID");
    }
  }
}

function eventFingerprint(event) {
  return JSON.stringify([
    event.id,
    event.node_id ?? null,
    event.event,
    event.created_at,
    event.actor?.id ?? null,
    event.label?.id ?? null,
    event.label?.name ?? null
  ]);
}

function freezeJson(value) {
  if (Array.isArray(value)) {
    for (const item of value) freezeJson(item);
    return Object.freeze(value);
  }
  if (isPlainRecord(value)) {
    for (const item of Object.values(value)) freezeJson(item);
    return Object.freeze(value);
  }
  return value;
}

function buildPageUrl(page) {
  const url = new URL(TIMELINE_PATH, API_ORIGIN);
  url.searchParams.set("per_page", String(PER_PAGE));
  url.searchParams.set("page", String(page));
  return url.toString();
}

/**
 * Read the complete public timeline for the fixed Cloud Pool control issue.
 *
 * The fetch implementation must be controller-owned. Never pass a task,
 * webhook, agent, or caller-supplied network function here. The function uses
 * GET only, sends no credential, validates every pagination Link target, and
 * returns no partial result if a page is missing, malformed, or out of bounds.
 */
export async function fetchCompleteOwnerNextIssueTimeline({
  fetchImpl,
  maxPages = MAX_PAGES
} = {}) {
  if (typeof fetchImpl !== "function") reject("TIMELINE_FETCH_ADAPTER_REQUIRED");
  if (!Number.isSafeInteger(maxPages) || maxPages < 1 || maxPages > MAX_PAGES) {
    reject("TIMELINE_MAX_PAGES_INVALID");
  }

  const events = [];
  const seenIds = new Map();
  let lastCreatedAt = Number.NEGATIVE_INFINITY;

  for (let page = 1; page <= maxPages; page += 1) {
    const url = buildPageUrl(page);
    let response;
    try {
      response = await fetchImpl(url, {
        method: "GET",
        headers: {
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2026-03-10"
        },
        redirect: "error"
      });
    } catch {
      reject("TIMELINE_FETCH_FAILED");
    }

    if (!response ||
        typeof response !== "object" ||
        Array.isArray(response) ||
        response.status !== 200 ||
        !response.headers ||
        typeof response.headers.get !== "function" ||
        typeof response.json !== "function") {
      reject("TIMELINE_RESPONSE_INVALID");
    }
    if (typeof response.url === "string" && response.url !== "" && response.url !== url) {
      reject("TIMELINE_RESPONSE_URL_MISMATCH");
    }

    let rows;
    try {
      rows = await response.json();
    } catch {
      reject("TIMELINE_JSON_INVALID");
    }
    if (!Array.isArray(rows) || rows.length > PER_PAGE) {
      reject("TIMELINE_PAGE_BODY_INVALID");
    }

    for (const row of rows) {
      validateTimelineEvent(row);
      const createdAt = Date.parse(row.created_at);
      if (createdAt < lastCreatedAt) reject("TIMELINE_ORDER_INVALID");
      lastCreatedAt = createdAt;

      if (row.id !== undefined) {
        const id = String(row.id);
        const fingerprint = eventFingerprint(row);
        const previous = seenIds.get(id);
        if (previous !== undefined) {
          if (previous !== fingerprint) reject("TIMELINE_DUPLICATE_EVENT_CONFLICT");
          continue;
        }
        seenIds.set(id, fingerprint);
      }

      events.push(row);
      if (events.length > maxPages * PER_PAGE) {
        reject("TIMELINE_EVENT_BUDGET_EXCEEDED");
      }
    }

    const linkHeader = response.headers.get("link");
    if ((linkHeader === null || linkHeader === undefined || linkHeader === "") &&
        rows.length === PER_PAGE) {
      reject("TIMELINE_PAGINATION_METADATA_MISSING");
    }
    const nextUrl = getNextOwnerNextTimelinePage(linkHeader, page);
    if (nextUrl === null) {
      return Object.freeze({
        schema: "cloud-pool.owner-next.issue-timeline",
        version: 1,
        scope: Object.freeze({
          repository: REPOSITORY,
          repositoryId: String(REPOSITORY_ID),
          ownerId: String(OWNER_ID),
          issueNumber: ISSUE_NUMBER,
          issueId: String(ISSUE_ID),
          issueNodeId: ISSUE_NODE_ID,
          endpointPath: TIMELINE_PATH
        }),
        pageCount: page,
        eventCount: events.length,
        events: freezeJson(events),
        complete: true,
        dispatch: false,
        executionAuthorized: false
      });
    }

    if (page === maxPages) reject("TIMELINE_PAGE_LIMIT_REACHED");
    // The returned URL has already been checked for the exact path, host,
    // page sequence, page size, and absence of unexpected query parameters.
    if (nextUrl !== buildPageUrl(page + 1)) reject("TIMELINE_NEXT_URL_NOT_CANONICAL");
  }

  reject("TIMELINE_PAGE_LIMIT_REACHED");
}

export const OWNER_NEXT_TIMELINE_POLICY = Object.freeze({
  repository: REPOSITORY,
  repositoryId: String(REPOSITORY_ID),
  ownerId: String(OWNER_ID),
  issueNumber: ISSUE_NUMBER,
  issueId: String(ISSUE_ID),
  issueNodeId: ISSUE_NODE_ID,
  perPage: PER_PAGE,
  maxPages: MAX_PAGES,
  maxEvents: PER_PAGE * MAX_PAGES,
  method: "GET",
  credentials: "none",
  dispatch: false,
  executionAuthorized: false
});
