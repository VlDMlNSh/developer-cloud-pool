import test from "node:test";
import assert from "node:assert/strict";
import { evaluatePass419EventPolicy } from "./pass419-event-policy.mjs";

const repository = "VlDMlNSh/developer-cloud-pool";
const head = "1".repeat(40);
const base = "2".repeat(40);
const merge = "3".repeat(40);

function prEvent(overrides = {}) {
  return {
    action: "synchronize",
    pull_request: {
      number: 421,
      head: { sha: head, repo: { full_name: repository } },
      base: { sha: base, ref: "Основной", repo: { full_name: repository } }
    },
    ...overrides
  };
}

function evaluate(eventName, event, extra = {}) {
  return evaluatePass419EventPolicy({
    eventName, event, repository, githubSha: merge,
    githubRef: "refs/pull/421/merge", ...extra
  });
}

test("PR binds candidate to head SHA, not synthetic merge SHA", () => {
  assert.deepEqual(evaluate("pull_request", prEvent()), {
    targetSha: head, baseSha: base, candidateSha: head
  });
});

test("PR rejects fork head repository", () => {
  const event = prEvent();
  event.pull_request.head.repo.full_name = "attacker/fork";
  assert.throws(() => evaluate("pull_request", event), /TRUST_BOUNDARY_REJECTED/);
});

test("PR rejects wrong base repository and branch", () => {
  const wrongRepo = prEvent();
  wrongRepo.pull_request.base.repo.full_name = "attacker/repo";
  assert.throws(() => evaluate("pull_request", wrongRepo), /TRUST_BOUNDARY_REJECTED/);
  const wrongBranch = prEvent();
  wrongBranch.pull_request.base.ref = "other";
  assert.throws(() => evaluate("pull_request", wrongBranch), /TRUST_BOUNDARY_REJECTED/);
});

test("PR rejects unsupported action and missing envelope", () => {
  assert.throws(() => evaluate("pull_request", prEvent({ action: "closed" })), /TRUST_BOUNDARY_REJECTED/);
  assert.throws(() => evaluate("pull_request", {}), /TRUST_BOUNDARY_REJECTED/);
  assert.throws(() => evaluate("pull_request", null), /ENVELOPE_INVALID/);
});

test("PR rejects malformed head/base SHA and invalid number", () => {
  const badHead = prEvent(); badHead.pull_request.head.sha = "not-a-sha";
  const badBase = prEvent(); badBase.pull_request.base.sha = "F".repeat(40);
  const badNumber = prEvent(); badNumber.pull_request.number = 0;
  assert.throws(() => evaluate("pull_request", badHead), /SHA_OR_NUMBER_INVALID/);
  assert.throws(() => evaluate("pull_request", badBase), /SHA_OR_NUMBER_INVALID/);
  assert.throws(() => evaluate("pull_request", badNumber), /SHA_OR_NUMBER_INVALID/);
});

test("push accepts only canonical repository/ref and matching after SHA", () => {
  const event = { repository: { full_name: repository }, ref: "refs/heads/Основной", after: head, deleted: false };
  assert.deepEqual(evaluate("push", event, { githubSha: head, githubRef: event.ref }), {
    targetSha: head, baseSha: "", candidateSha: head
  });
});

test("push rejects repository, ref, after mismatch and deleted refs", () => {
  const baseEvent = { repository: { full_name: repository }, ref: "refs/heads/Основной", after: head, deleted: false };
  assert.throws(() => evaluate("push", { ...baseEvent, repository: { full_name: "attacker/repo" } }, { githubSha: head, githubRef: baseEvent.ref }), /TRUST_BOUNDARY_REJECTED/);
  assert.throws(() => evaluate("push", { ...baseEvent, ref: "refs/heads/other" }, { githubSha: head, githubRef: "refs/heads/other" }), /TRUST_BOUNDARY_REJECTED/);
  assert.throws(() => evaluate("push", { ...baseEvent, after: "0".repeat(40) }, { githubSha: head, githubRef: baseEvent.ref }), /TRUST_BOUNDARY_REJECTED/);
  assert.throws(() => evaluate("push", { ...baseEvent, deleted: true }, { githubSha: head, githubRef: baseEvent.ref }), /TRUST_BOUNDARY_REJECTED/);
});

test("unsupported event and malformed repository fail closed", () => {
  assert.throws(() => evaluate("workflow_dispatch", {}, {}), /EVENT_TYPE_UNSUPPORTED/);
  assert.throws(() => evaluatePass419EventPolicy({
    eventName: "push", event: {}, repository: "invalid", githubSha: head, githubRef: "refs/heads/Основной"
  }), /REPOSITORY_INVALID/);
});
