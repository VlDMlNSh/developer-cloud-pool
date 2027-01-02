import test from "node:test";
import assert from "node:assert/strict";
import {
  deriveTrustedAttestationRunContext,
  fetchAuthenticatedWorkflowRun,
  PASS425_CONTEXT_POLICY
} from "./attestation-expected-context.mjs";

const HEAD = "e9e7a7bb6b00d7af5032a554bcd3ca41b3271a61";
const BASE = "a831f4a76c66ef12474f8ab4a7ea899d751de4fd";
const MERGE = "c".repeat(40);
const TRUSTED_SHA = "9a385d122500d2a7e4481b2cdd115d7d9e11410c";
const REPOSITORY = "VlDMlNSh/developer-cloud-pool";
const REPOSITORY_ID = 1445644538;

function fixture() {
  const repo = { id: REPOSITORY_ID, full_name: REPOSITORY };
  const event = {
    action: "opened",
    repository: repo,
    pull_request: {
      number: 301,
      head: {
        sha: HEAD,
        ref: "security/pass421-event-policy-and-validator-2026-12-31",
        repo
      },
      base: { sha: BASE, ref: "Основной", repo }
    }
  };
  const runMetadata = {
    id: 53023228192,
    run_attempt: 1,
    event: "pull_request",
    status: "in_progress",
    path: ".github/workflows/pool-contract-validation.yml",
    head_sha: HEAD,
    head_branch: event.pull_request.head.ref,
    repository: repo,
    head_repository: repo,
    pull_requests: [{
      number: 301,
      head: { ...event.pull_request.head, repo: { id: REPOSITORY_ID } },
      base: { ...event.pull_request.base, repo: { id: REPOSITORY_ID } }
    }]
  };
  const trustedWorkflow = {
    repository: REPOSITORY,
    filePath: ".github/workflows/pass419-trusted-runner-proof.yml",
    sha: TRUSTED_SHA,
    ref: REPOSITORY + "/.github/workflows/pass419-trusted-runner-proof.yml@" + TRUSTED_SHA
  };
  return {
    event,
    eventName: "pull_request",
    repository: REPOSITORY,
    repositoryId: String(REPOSITORY_ID),
    githubSha: MERGE,
    githubRef: "refs/pull/301/merge",
    runId: "53023228192",
    runAttempt: "1",
    runMetadata,
    trustedWorkflow
  };
}

test("derives candidate, merge source, base, signer and run identity independently", () => {
  const result = deriveTrustedAttestationRunContext(fixture());
  assert.deepEqual(result, {
    repositoryId: REPOSITORY_ID,
    repository: REPOSITORY,
    eventName: "pull_request",
    eventAction: "opened",
    candidateSha: HEAD,
    baseSha: BASE,
    targetSha: HEAD,
    sourceRepositorySha: MERGE,
    sourceRef: "refs/pull/301/merge",
    signerWorkflowSha: TRUSTED_SHA,
    workflowRunId: 53023228192,
    workflowRunAttempt: 1
  });
  assert.notEqual(result.candidateSha, result.sourceRepositorySha);
  assert.equal(Object.isFrozen(result), true);
});

test("accepts each policy-approved PR action", () => {
  for (const action of ["opened", "synchronize", "reopened"]) {
    const input = fixture();
    input.event.action = action;
    assert.equal(deriveTrustedAttestationRunContext(input).eventAction, action);
  }
});

test("rejects non-pull-request events", () => {
  assert.throws(
    () => deriveTrustedAttestationRunContext({ ...fixture(), eventName: "push" }),
    /PASS425_EVENT_TYPE_REJECTED/
  );
});

test("rejects forked head or base repositories", () => {
  for (const side of ["head", "base"]) {
    const input = fixture();
    input.event.pull_request[side].repo = { id: 7, full_name: "fork/attacker" };
    input.runMetadata.pull_requests[0][side].repo = { id: 7, full_name: "fork/attacker" };
    input.runMetadata.head_repository = side === "head"
      ? { id: 7, full_name: "fork/attacker" }
      : input.runMetadata.head_repository;
    assert.throws(() => deriveTrustedAttestationRunContext(input));
  }
});

test("accepts queued status while the Actions run metadata is becoming visible", () => {
  const input = fixture();
  input.runMetadata.status = "queued";
  assert.equal(deriveTrustedAttestationRunContext(input).workflowRunId, Number(input.runId));
});

test("rejects a changed run ID, attempt, event, status or workflow path", () => {
  const mutations = [
    (x) => { x.runMetadata.id += 1; },
    (x) => { x.runMetadata.run_attempt += 1; },
    (x) => { x.runMetadata.event = "push"; },
    (x) => { x.runMetadata.status = "completed"; },
    (x) => { x.runMetadata.path = ".github/workflows/attacker.yml"; },
    (x) => { x.runId = "1"; }
  ];
  for (const mutate of mutations) {
    const input = fixture();
    mutate(input);
    assert.throws(() => deriveTrustedAttestationRunContext(input));
  }
});

test("uses the authenticated event base SHA even if the live PR API snapshot has moved", () => {
  const input = fixture();
  input.event.pull_request.base.sha = "f".repeat(40);
  input.runMetadata.pull_requests[0].base.sha = BASE;
  assert.equal(deriveTrustedAttestationRunContext(input).baseSha, "f".repeat(40));
});

test("accepts live PR pointers that advanced after this immutable run started", () => {
  const input = fixture();
  input.runMetadata.pull_requests[0].head.sha = "d".repeat(40);
  input.runMetadata.pull_requests[0].base.sha = "e".repeat(40);
  assert.equal(deriveTrustedAttestationRunContext(input).candidateSha, HEAD);
});

test("accepts abbreviated repository objects in the authenticated Runs API PR mapping", () => {
  const input = fixture();
  input.runMetadata.pull_requests[0].head.repo = { id: REPOSITORY_ID };
  input.runMetadata.pull_requests[0].base.repo = { id: REPOSITORY_ID };
  assert.equal(deriveTrustedAttestationRunContext(input).candidateSha, HEAD);
});

test("rejects changed PR head/base, branch or run API pull request mapping", () => {
  const mutations = [
    (x) => { x.runMetadata.head_sha = BASE; },
    (x) => { x.runMetadata.head_branch = "attacker"; },
    (x) => { x.event.pull_request.head.sha = BASE; },
    (x) => { x.event.pull_request.base.ref = "attacker-base"; },
    (x) => { x.runMetadata.pull_requests[0].number = 302; },
    (x) => { x.runMetadata.pull_requests = []; },
    (x) => { x.runMetadata.pull_requests.push(x.runMetadata.pull_requests[0]); }
  ];
  for (const mutate of mutations) {
    const input = fixture();
    mutate(input);
    assert.throws(() => deriveTrustedAttestationRunContext(input));
  }
});

test("rejects changed runtime repository, SHA or pull ref", () => {
  const mutations = [
    (x) => { x.repository = "attacker/repo"; },
    (x) => { x.repositoryId = "7"; },
    (x) => { x.githubSha = "not-a-sha"; },
    (x) => { x.githubRef = "refs/heads/main"; },
    (x) => { x.githubRef = "refs/pull/302/merge"; }
  ];
  for (const mutate of mutations) {
    const input = fixture();
    mutate(input);
    assert.throws(() => deriveTrustedAttestationRunContext(input));
  }
});

test("rejects changed repository identity in run metadata", () => {
  for (const key of ["repository", "head_repository"]) {
    const input = fixture();
    input.runMetadata[key] = { id: 7, full_name: "attacker/repo" };
    assert.throws(() => deriveTrustedAttestationRunContext(input));
  }
});

test("rejects untrusted reusable workflow identity and malformed signer digest", () => {
  const mutations = [
    (x) => { x.trustedWorkflow.repository = "attacker/repo"; },
    (x) => { x.trustedWorkflow.filePath = ".github/workflows/attacker.yml"; },
    (x) => { x.trustedWorkflow.sha = "z".repeat(40); },
    (x) => { x.trustedWorkflow.ref = "attacker/ref"; }
  ];
  for (const mutate of mutations) {
    const input = fixture();
    mutate(input);
    assert.throws(() => deriveTrustedAttestationRunContext(input));
  }
});

test("requires exact event envelope and disallows unexpected PR action", () => {
  const input = fixture();
  input.event.action = "edited";
  assert.throws(() => deriveTrustedAttestationRunContext(input), /PASS425_EVENT_POLICY_REJECTED/);
  assert.throws(
    () => deriveTrustedAttestationRunContext({ ...fixture(), event: null }),
    /PASS425_EVENT_POLICY_REJECTED/
  );
});

test("fetches only the fixed GitHub run endpoint with the ephemeral token", async () => {
  let request;
  const metadata = { id: 53023228192, event: "pull_request" };
  const result = await fetchAuthenticatedWorkflowRun({
    repository: REPOSITORY,
    runId: "53023228192",
    token: "fixture-token-not-a-credential",
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { status: 200, ok: true, json: async () => metadata };
    }
  });
  assert.deepEqual(result, metadata);
  assert.equal(request.url,
    "https://api.github.com/repos/VlDMlNSh/developer-cloud-pool/actions/runs/53023228192");
  assert.equal(request.options.method, "GET");
  assert.equal(request.options.redirect, "error");
  assert.equal(request.options.cache, "no-store");
  assert.equal(request.options.headers.Authorization, "Bearer fixture-token-not-a-credential");
  assert.equal(request.options.headers["X-GitHub-Api-Version"], "2022-11-28");
});

test("fails closed on invalid API request inputs and non-200 responses", async () => {
  const neverFetch = async () => { throw new Error("must not be called"); };
  for (const args of [
    { repository: "attacker/repo", runId: "1", token: "x", fetchImpl: neverFetch },
    { repository: REPOSITORY, runId: "../1", token: "x", fetchImpl: neverFetch },
    { repository: REPOSITORY, runId: "1", token: "", fetchImpl: neverFetch },
    { repository: REPOSITORY, runId: "1", token: "bad\ntoken", fetchImpl: neverFetch }
  ]) {
    await assert.rejects(() => fetchAuthenticatedWorkflowRun(args));
  }
  await assert.rejects(
    () => fetchAuthenticatedWorkflowRun({
      repository: REPOSITORY, runId: "1", token: "x",
      fetchImpl: async () => ({ status: 403, ok: false })
    }),
    /PASS425_API_RESPONSE_REJECTED/
  );
});

test("does not reflect transport or response parsing diagnostics", async () => {
  await assert.rejects(
    () => fetchAuthenticatedWorkflowRun({
      repository: REPOSITORY, runId: "1", token: "secret-token",
      fetchImpl: async () => { throw new Error("secret-token must not escape"); }
    }),
    (error) => error.message === "PASS425_API_REQUEST_FAILED" &&
      !error.message.includes("secret-token")
  );
  await assert.rejects(
    () => fetchAuthenticatedWorkflowRun({
      repository: REPOSITORY, runId: "1", token: "secret-token",
      fetchImpl: async () => ({ status: 200, ok: true, json: async () => { throw new Error("private"); } })
    }),
    /PASS425_API_JSON_INVALID/
  );
});

test("exports a bounded policy description", () => {
  assert.equal(PASS425_CONTEXT_POLICY.repository, REPOSITORY);
  assert.equal(PASS425_CONTEXT_POLICY.repositoryId, REPOSITORY_ID);
  assert.deepEqual(PASS425_CONTEXT_POLICY.allowedActions, ["opened", "synchronize", "reopened"]);
});
