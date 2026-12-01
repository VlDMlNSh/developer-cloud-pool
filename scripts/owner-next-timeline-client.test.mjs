import assert from "node:assert/strict";
import test from "node:test";
import {
  fetchCompleteOwnerNextIssueTimeline,
  getNextOwnerNextTimelinePage,
  OWNER_NEXT_TIMELINE_POLICY
} from "./owner-next-timeline-client.mjs";

const API = "https://api.github.com/repos/VlDMlNSh/developer-cloud-pool/issues/96/timeline";
const pageUrl = (page) => API + "?per_page=100&page=" + page;

function labeledEvent(overrides = {}) {
  return {
    id: 37163931658,
    node_id: "LE_lADOVirI-s8AAAABiLI9os8AAAAIpySYCg",
    url: "https://api.github.com/repos/VlDMlNSh/developer-cloud-pool/issues/events/37163931658",
    event: "labeled",
    created_at: "2026-12-01T10:00:00Z",
    actor: { id: 157891068, login: "VlDMlNSh" },
    label: { id: 12986470908, name: "owner-next-requested" },
    ...overrides
  };
}

function crossReferenceEvent() {
  // GitHub's REST timeline schema has event variants (such as
  // cross-referenced) which do not have the common id/node_id fields.
  return {
    event: "cross-referenced",
    created_at: "2026-12-01T09:59:00Z",
    actor: { id: 157891068 },
    source: { type: "issue" }
  };
}

function response({ status = 200, rows = [], link = null, url = undefined, jsonError = false } = {}) {
  return {
    status,
    url,
    headers: { get(name) { return name.toLowerCase() === "link" ? link : null; } },
    async json() {
      if (jsonError) throw new Error("invalid json");
      return rows;
    }
  };
}

function makeFetch(responses) {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    const item = responses[calls.length - 1];
    if (item instanceof Error) throw item;
    return item;
  };
  return { fetchImpl, calls };
}

test("collects one complete page and binds issue identity from the endpoint scope", async () => {
  const { fetchImpl, calls } = makeFetch([
    response({ rows: [crossReferenceEvent(), labeledEvent()] })
  ]);
  const result = await fetchCompleteOwnerNextIssueTimeline({ fetchImpl });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, pageUrl(1));
  assert.equal(calls[0].options.method, "GET");
  assert.equal(calls[0].options.redirect, "error");
  assert.equal("Authorization" in calls[0].options.headers, false);
  assert.equal(result.complete, true);
  assert.equal(result.pageCount, 1);
  assert.equal(result.eventCount, 2);
  assert.equal(result.scope.issueNumber, 96);
  assert.equal(result.scope.issueId, "6408791433");
  assert.equal(result.events[1].event, "labeled");
  assert.equal("issue" in result.events[1], false);
  assert.equal(result.dispatch, false);
  assert.equal(result.executionAuthorized, false);
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result.events), true);
});


test("accepts the native Fetch Response type used by Node runtime", async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return new Response(JSON.stringify([labeledEvent()]), {
      status: 200,
      headers: { "content-type": "application/json" }
    });
  };
  const result = await fetchCompleteOwnerNextIssueTimeline({ fetchImpl });
  assert.equal(result.complete, true);
  assert.equal(result.eventCount, 1);
  assert.equal(calls[0].url, pageUrl(1));
});

test("follows only the exact next page and returns complete only after the last page", async () => {
  const link1 = `<${pageUrl(2)}>; rel="next", <${pageUrl(2)}>; rel="last"`;
  const link2 = `<${pageUrl(1)}>; rel="first", <${pageUrl(2)}>; rel="last"`;
  const { fetchImpl, calls } = makeFetch([
    response({ rows: [crossReferenceEvent()], link: link1 }),
    response({ rows: [labeledEvent()], link: link2 })
  ]);

  const result = await fetchCompleteOwnerNextIssueTimeline({ fetchImpl });
  assert.deepEqual(calls.map(call => call.url), [pageUrl(1), pageUrl(2)]);
  assert.equal(result.pageCount, 2);
  assert.equal(result.eventCount, 2);
  assert.equal(result.complete, true);
});

test("rejects a pagination link that points to another host or repository", async () => {
  const malicious = "https://evil.example/repos/VlDMlNSh/developer-cloud-pool/issues/96/timeline?per_page=100&page=2";
  const { fetchImpl, calls } = makeFetch([
    response({ rows: [crossReferenceEvent()], link: `<${malicious}>; rel="next"` })
  ]);

  await assert.rejects(
    fetchCompleteOwnerNextIssueTimeline({ fetchImpl }),
    /TIMELINE_LINK_TARGET_NOT_ALLOWED/
  );
  assert.equal(calls.length, 1);
});

test("rejects a next link that skips or repeats a page", async () => {
  const skipped = `<${pageUrl(3)}>; rel="next", <${pageUrl(3)}>; rel="last"`;
  await assert.rejects(
    fetchCompleteOwnerNextIssueTimeline({
      fetchImpl: makeFetch([response({ rows: [crossReferenceEvent()], link: skipped })]).fetchImpl
    }),
    /TIMELINE_LINK_SEQUENCE_INVALID/
  );
});

test("rejects last-page metadata that proves an unreported next page exists", () => {
  const header = `<${pageUrl(3)}>; rel="last"`;
  assert.throws(
    () => getNextOwnerNextTimelinePage(header, 1),
    /TIMELINE_PAGINATION_INCOMPLETE/
  );
});


test("rejects a last-page link that is behind the current page", () => {
  const header = `<${pageUrl(1)}>; rel="last"`;
  assert.throws(
    () => getNextOwnerNextTimelinePage(header, 2),
    /TIMELINE_LAST_PAGE_BEHIND_CURRENT/
  );
});

test("rejects a same-host pagination link that changes the issue path", async () => {
  const otherIssue = API.replace("/issues/96/", "/issues/97/") + "?per_page=100&page=2";
  await assert.rejects(
    fetchCompleteOwnerNextIssueTimeline({
      fetchImpl: makeFetch([response({
        rows: [crossReferenceEvent()],
        link: `<${otherIssue}>; rel="next"`
      })]).fetchImpl
    }),
    /TIMELINE_LINK_TARGET_NOT_ALLOWED/
  );
});

test("does not return partial events when a later page fails", async () => {
  const link1 = `<${pageUrl(2)}>; rel="next", <${pageUrl(2)}>; rel="last"`;
  const { fetchImpl, calls } = makeFetch([
    response({ rows: [crossReferenceEvent()], link: link1 }),
    response({ status: 403 })
  ]);

  await assert.rejects(
    fetchCompleteOwnerNextIssueTimeline({ fetchImpl }),
    /TIMELINE_RESPONSE_INVALID/
  );
  assert.equal(calls.length, 2);
});


test("fails closed when a full page has no pagination metadata", async () => {
  await assert.rejects(
    fetchCompleteOwnerNextIssueTimeline({
      fetchImpl: makeFetch([response({
        rows: Array.from({ length: 100 }, (_, index) => crossReferenceEvent({
          created_at: new Date(Date.parse("2026-12-01T09:00:00Z") + index * 1000).toISOString()
        }))
      })]).fetchImpl
    }),
    /TIMELINE_PAGINATION_METADATA_MISSING/
  );
});

test("rejects malformed or oversized page bodies", async () => {
  await assert.rejects(
    fetchCompleteOwnerNextIssueTimeline({
      fetchImpl: makeFetch([response({ rows: {} })]).fetchImpl
    }),
    /TIMELINE_PAGE_BODY_INVALID/
  );
  await assert.rejects(
    fetchCompleteOwnerNextIssueTimeline({
      fetchImpl: makeFetch([response({ rows: Array.from({ length: 101 }, () => crossReferenceEvent()) })]).fetchImpl
    }),
    /TIMELINE_PAGE_BODY_INVALID/
  );
});

test("rejects malformed labeled events instead of marking timeline complete", async () => {
  const bad = labeledEvent({ actor: null });
  await assert.rejects(
    fetchCompleteOwnerNextIssueTimeline({
      fetchImpl: makeFetch([response({ rows: [bad] })]).fetchImpl
    }),
    /TIMELINE_LABELED_EVENT_INVALID/
  );
});

test("rejects out-of-order events and conflicting duplicate IDs", async () => {
  const descending = [
    labeledEvent({ created_at: "2026-12-01T10:01:00Z" }),
    crossReferenceEvent()
  ];
  await assert.rejects(
    fetchCompleteOwnerNextIssueTimeline({
      fetchImpl: makeFetch([response({ rows: descending })]).fetchImpl
    }),
    /TIMELINE_ORDER_INVALID/
  );

  const first = labeledEvent();
  const second = labeledEvent({ label: { id: 99, name: "security" } });
  const link = `<${pageUrl(2)}>; rel="next", <${pageUrl(2)}>; rel="last"`;
  await assert.rejects(
    fetchCompleteOwnerNextIssueTimeline({
      fetchImpl: makeFetch([
        response({ rows: [first], link }),
        response({ rows: [second] })
      ]).fetchImpl
    }),
    /TIMELINE_DUPLICATE_EVENT_CONFLICT/
  );
});

test("deduplicates byte-equivalent event identities across pages", async () => {
  const entry = labeledEvent();
  const link = `<${pageUrl(2)}>; rel="next", <${pageUrl(2)}>; rel="last"`;
  const { fetchImpl } = makeFetch([
    response({ rows: [entry], link }),
    response({ rows: [{ ...entry, actor: { ...entry.actor }, label: { ...entry.label } }] })
  ]);
  const result = await fetchCompleteOwnerNextIssueTimeline({ fetchImpl });
  assert.equal(result.pageCount, 2);
  assert.equal(result.eventCount, 1);
});

test("fails closed at the page cap instead of returning a partial timeline", async () => {
  const link = `<${pageUrl(2)}>; rel="next", <${pageUrl(2)}>; rel="last"`;
  const { fetchImpl, calls } = makeFetch([
    response({ rows: [crossReferenceEvent()], link })
  ]);
  await assert.rejects(
    fetchCompleteOwnerNextIssueTimeline({ fetchImpl, maxPages: 1 }),
    /TIMELINE_PAGE_LIMIT_REACHED/
  );
  assert.equal(calls.length, 1);
});

test("rejects non-controller fetch adapters and invalid limits", async () => {
  await assert.rejects(
    fetchCompleteOwnerNextIssueTimeline({}),
    /TIMELINE_FETCH_ADAPTER_REQUIRED/
  );
  await assert.rejects(
    fetchCompleteOwnerNextIssueTimeline({ fetchImpl: async () => response(), maxPages: 26 }),
    /TIMELINE_MAX_PAGES_INVALID/
  );
  assert.equal(OWNER_NEXT_TIMELINE_POLICY.dispatch, false);
  assert.equal(OWNER_NEXT_TIMELINE_POLICY.executionAuthorized, false);
});
