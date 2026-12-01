import assert from "node:assert/strict";
import test from "node:test";
import {
  createFourAgentWavePlan,
  FOUR_AGENT_ROLES
} from "./four-agent-wave-contract.mjs";

const START = "2026-12-01T17:00:00.000Z";
const EXPIRES = "2026-12-02T17:00:00.000Z";
const SHA = "a".repeat(40);
const tasks = [
  "Researcher: inspect current Cloud Pool architecture and reusable upstream components.",
  "Implementer: propose a bounded patch for the next controller milestone.",
  "Tester: specify adversarial tests and exact verification evidence.",
  "Security: audit authority, provenance, permissions, secrets and free-tier quotas."
];

function create(overrides = {}) {
  return createFourAgentWavePlan({
    waveId: "wave-pass168-001",
    targetSha: SHA,
    startedAt: START,
    campaignExpiresAt: EXPIRES,
    tasks,
    ...overrides
  });
}

test("creates four isolated child envelopes on one immutable target SHA", () => {
  const plan = create();
  assert.equal(plan.status, "PLANNED");
  assert.equal(plan.childCount, 4);
  assert.equal(plan.configuredChildTimeoutSeconds, 1800);
  assert.equal(plan.effectiveChildTimeoutSeconds, 1800);
  assert.equal(plan.dispatch, false);
  assert.equal(plan.executionAuthorized, false);
  assert.deepEqual(plan.children.map(child => child.role), FOUR_AGENT_ROLES.map(role => role.id));
  assert.deepEqual(plan.children.map(child => child.target.sha), [SHA, SHA, SHA, SHA]);
  assert.equal(new Set(plan.children.map(child => child.childId)).size, 4);
  for (const child of plan.children) {
    assert.equal(child.authority.githubWrite, false);
    assert.equal(child.authority.secretRead, false);
    assert.equal(child.authority.workflowDispatch, false);
    assert.equal(child.authority.providerFallback, false);
    assert.equal(child.credentialSlotRef.startsWith("GEMINI_API_KEY_"), true);
    assert.match(child.task.sha256, /^[a-f0-9]{64}$/);
    assert.equal(child.budget.timeoutSeconds, 1800);
  }
});

test("clips every child timeout to the remaining campaign TTL", () => {
  const plan = create({
    childTimeoutSeconds: 1800,
    campaignExpiresAt: "2026-12-01T17:10:00.000Z"
  });
  assert.equal(plan.campaignTtlSeconds, 600);
  assert.equal(plan.effectiveChildTimeoutSeconds, 600);
  for (const child of plan.children) {
    assert.equal(child.budget.timeoutSeconds, 600);
    assert.equal(child.budget.deadlineAt, "2026-12-01T17:10:00.000Z");
    assert.ok(Date.parse(child.budget.deadlineAt) <= Date.parse(plan.campaignExpiresAt));
  }
});

test("floors fractional TTL seconds and never emits a deadline after campaign expiry", () => {
  const plan = create({
    childTimeoutSeconds: 3600,
    campaignExpiresAt: "2026-12-01T17:01:00.999Z"
  });
  assert.equal(plan.campaignTtlSeconds, 60);
  assert.equal(plan.effectiveChildTimeoutSeconds, 60);
  for (const child of plan.children) {
    assert.equal(child.budget.timeoutSeconds, 60);
    assert.equal(child.budget.deadlineAt, "2026-12-01T17:01:00.000Z");
    assert.ok(Date.parse(child.budget.deadlineAt) <= Date.parse(plan.campaignExpiresAt));
  }
});

test("allows exactly the minimum 60-second campaign TTL", () => {
  const plan = create({campaignExpiresAt:"2026-12-01T17:01:00.000Z"});
  assert.equal(plan.effectiveChildTimeoutSeconds, 60);
});

test("rejects a remaining TTL below minimum child timeout instead of emitting an unsafe budget", () => {
  assert.throws(
    () => create({campaignExpiresAt:"2026-12-01T17:00:59.999Z"}),
    /CAMPAIGN_TTL_BELOW_MIN_CHILD_TIMEOUT/
  );
});

test("rejects exhausted, zero and negative campaign time", () => {
  for (const campaignExpiresAt of [
    START,
    "2026-12-01T16:59:59.999Z"
  ]) {
    assert.throws(() => create({campaignExpiresAt}), /CAMPAIGN_TTL_OUT_OF_RANGE/);
  }
});

test("each child receives only its own task payload", () => {
  const plan = create();
  for (let i = 0; i < plan.children.length; i += 1) {
    assert.equal(plan.children[i].task.text, tasks[i]);
    for (let j = 0; j < tasks.length; j += 1) {
      if (i !== j) assert.equal(plan.children[i].task.text.includes(tasks[j]), false);
    }
  }
});

test("rejects missing, extra, empty, oversized and duplicate tasks", () => {
  assert.throws(() => create({tasks:tasks.slice(0,3)}), /FOUR_DISTINCT_TASKS_REQUIRED/);
  assert.throws(() => create({tasks:[...tasks,"extra"]}), /FOUR_DISTINCT_TASKS_REQUIRED/);
  assert.throws(() => create({tasks:["",...tasks.slice(1)]}), /TASK_PAYLOAD_INVALID_1/);
  assert.throws(() => create({tasks:["x".repeat(12*1024+1),...tasks.slice(1)]}), /TASK_PAYLOAD_INVALID_1/);
  assert.throws(() => create({tasks:[tasks[0],tasks[1],tasks[2],tasks[0]]}), /TASK_PAYLOADS_MUST_BE_UNIQUE/);
});

test("rejects invalid target refs and wave IDs", () => {
  assert.throws(() => create({targetSha:"main"}), /TARGET_SHA_INVALID/);
  assert.throws(() => create({waveId:"../other-repo"}), /WAVE_ID_INVALID/);
});

test("rejects campaign TTLs beyond 24 hours and invalid timestamps", () => {
  assert.throws(() => create({campaignExpiresAt:"2026-12-03T17:00:00.000Z"}), /CAMPAIGN_TTL_OUT_OF_RANGE/);
  assert.throws(() => create({startedAt:"not-a-date"}), /WAVE_START_TIME_INVALID/);
});

test("rejects child timeouts and output budgets outside configured bounds", () => {
  assert.throws(() => create({childTimeoutSeconds:59}), /CHILD_TIMEOUT_OUT_OF_RANGE/);
  assert.throws(() => create({childTimeoutSeconds:3601}), /CHILD_TIMEOUT_OUT_OF_RANGE/);
  assert.throws(() => create({maxOutputBytes:1023}), /OUTPUT_BUDGET_OUT_OF_RANGE/);
  assert.throws(() => create({maxOutputBytes:128*1024+1}), /OUTPUT_BUDGET_OUT_OF_RANGE/);
});

test("rejects credential-shaped content before any child can be dispatched", () => {
  const secretTasks = [...tasks];
  secretTasks[2] = "test key AIza123456789012345678901234567890123456";
  assert.throws(() => create({tasks:secretTasks}), /TASK_CONTAINS_CREDENTIAL_MATERIAL/);
});

test("freezes the plan and all child authority declarations", () => {
  const plan = create();
  assert.equal(Object.isFrozen(plan), true);
  assert.equal(Object.isFrozen(plan.children), true);
  assert.equal(Object.isFrozen(plan.children[0]), true);
  assert.equal(Object.isFrozen(plan.children[0].authority), true);
});

test("does not grant access to other provider adapters", () => {
  const plan = create();
  assert.equal(plan.provider, "gemini");
  assert.equal(plan.children.every(child => child.provider === "gemini"), true);
  assert.equal(plan.children.every(child => child.authority.providerFallback === false), true);
});
