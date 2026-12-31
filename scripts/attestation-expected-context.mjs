import { evaluatePass419EventPolicy } from "./pass419-event-policy.mjs";

const REPOSITORY = "VlDMlNSh/developer-cloud-pool";
const REPOSITORY_ID = 1445644538;
const CALLER_WORKFLOW_PATH = ".github/workflows/pool-contract-validation.yml";
const TRUSTED_WORKFLOW_PATH = ".github/workflows/pass419-trusted-runner-proof.yml";
const OIDC_SHA = /^[a-f0-9]{40}$/;
const POSITIVE_DECIMAL = /^[1-9][0-9]*$/;
const ALLOWED_ACTIONS = new Set(["opened", "synchronize", "reopened"]);

function reject(code) {
  throw new Error(code);
}

function record(value) {
  return value !== null && typeof value === "object" &&
    !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype ||
      Object.getPrototypeOf(value) === null);
}

function positiveInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function sha(value) {
  return typeof value === "string" && OIDC_SHA.test(value);
}

function exactRepository(value, id, code) {
  if (!record(value) || value.full_name !== REPOSITORY ||
      value.id !== REPOSITORY_ID || id !== REPOSITORY_ID) {
    reject(code);
  }
}

/**
 * Fetches the current workflow run from the fixed GitHub API origin.
 * The caller must provide the ephemeral GITHUB_TOKEN from a job with
 * actions: read. The token is sent only to api.github.com and is never
 * returned, logged, or included in thrown errors.
 */
export async function fetchAuthenticatedWorkflowRun({
  repository,
  runId,
  token,
  fetchImpl = globalThis.fetch
}) {
  if (repository !== REPOSITORY) reject("PASS425_API_REPOSITORY_REJECTED");
  if (typeof runId !== "string" || !POSITIVE_DECIMAL.test(runId)) {
    reject("PASS425_API_RUN_ID_INVALID");
  }
  if (typeof token !== "string" || token.length === 0 ||
      /[\r\n]/.test(token)) {
    reject("PASS425_API_TOKEN_MISSING");
  }
  if (typeof fetchImpl !== "function") reject("PASS425_FETCH_UNAVAILABLE");

  const url = "https://api.github.com/repos/VlDMlNSh/developer-cloud-pool/actions/runs/" + runId;
  let response;
  try {
    response = await fetchImpl(url, {
      method: "GET",
      redirect: "error",
      cache: "no-store",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: "Bearer " + token,
        "X-GitHub-Api-Version": "2022-11-28"
      }
    });
  } catch {
    reject("PASS425_API_REQUEST_FAILED");
  }
  if (!response || response.status !== 200 || response.ok !== true) {
    reject("PASS425_API_RESPONSE_REJECTED");
  }

  let metadata;
  try {
    metadata = await response.json();
  } catch {
    reject("PASS425_API_JSON_INVALID");
  }
  if (!record(metadata)) reject("PASS425_API_SCHEMA_INVALID");
  return metadata;
}

/**
 * Derives the event/run identity expected by the PASS423 attestation policy.
 *
 * Inputs must be sourced only from the runner-provided event file and
 * GitHub contexts, the authenticated workflow-runs API response, and the
 * called-workflow job context. Never populate them from the attestation
 * certificate or predicate.
 *
 * For pull_request, candidateSha is the PR head commit while
 * sourceRepositorySha is GITHUB_SHA (the synthetic merge commit). These are
 * intentionally distinct identities.
 */
export function deriveTrustedAttestationRunContext({
  event,
  eventName,
  repository,
  repositoryId,
  githubSha,
  githubRef,
  runId,
  runAttempt,
  runMetadata,
  trustedWorkflow
}) {
  if (eventName !== "pull_request") reject("PASS425_EVENT_TYPE_REJECTED");
  if (repository !== REPOSITORY || String(repositoryId) !== String(REPOSITORY_ID)) {
    reject("PASS425_RUNTIME_REPOSITORY_REJECTED");
  }
  if (!sha(githubSha)) reject("PASS425_RUNTIME_SHA_INVALID");
  if (typeof runId !== "string" || !POSITIVE_DECIMAL.test(runId) ||
      typeof runAttempt !== "string" || !POSITIVE_DECIMAL.test(runAttempt)) {
    reject("PASS425_RUNTIME_RUN_IDENTITY_INVALID");
  }
  if (!record(runMetadata) || runMetadata.id !== Number(runId) ||
      runMetadata.run_attempt !== Number(runAttempt) ||
      runMetadata.event !== eventName ||
      runMetadata.path !== CALLER_WORKFLOW_PATH ||
      runMetadata.status !== "in_progress") {
    reject("PASS425_API_RUN_BINDING_MISMATCH");
  }
  exactRepository(runMetadata.repository, REPOSITORY_ID, "PASS425_API_REPOSITORY_MISMATCH");
  exactRepository(runMetadata.head_repository, REPOSITORY_ID, "PASS425_API_HEAD_REPOSITORY_MISMATCH");

  if (!record(trustedWorkflow) ||
      trustedWorkflow.repository !== REPOSITORY ||
      trustedWorkflow.filePath !== TRUSTED_WORKFLOW_PATH ||
      !sha(trustedWorkflow.sha) ||
      trustedWorkflow.ref !== REPOSITORY + "/" + TRUSTED_WORKFLOW_PATH + "@" + trustedWorkflow.sha) {
    reject("PASS425_TRUSTED_WORKFLOW_IDENTITY_REJECTED");
  }

  let eventBinding;
  try {
    eventBinding = evaluatePass419EventPolicy({
      eventName,
      event,
      repository,
      githubSha,
      githubRef
    });
  } catch {
    reject("PASS425_EVENT_POLICY_REJECTED");
  }

  const pr = event.pull_request;
  const expectedRef = "refs/pull/" + pr.number + "/merge";
  if (githubRef !== expectedRef ||
      !Array.isArray(runMetadata.pull_requests) ||
      runMetadata.pull_requests.length !== 1) {
    reject("PASS425_API_PULL_REQUEST_BINDING_MISMATCH");
  }

  const apiPr = runMetadata.pull_requests[0];
  if (!record(apiPr) || apiPr.number !== pr.number ||
      !record(apiPr.head) || !record(apiPr.base) ||
      apiPr.head.sha !== pr.head.sha ||
      apiPr.base.sha !== pr.base.sha ||
      apiPr.head.ref !== pr.head.ref ||
      apiPr.base.ref !== pr.base.ref ||
      !record(apiPr.head.repo) || !record(apiPr.base.repo) ||
      apiPr.head.repo.id !== REPOSITORY_ID ||
      apiPr.base.repo.id !== REPOSITORY_ID ||
      apiPr.head.repo.full_name !== REPOSITORY ||
      apiPr.base.repo.full_name !== REPOSITORY ||
      runMetadata.head_sha !== pr.head.sha ||
      runMetadata.head_branch !== pr.head.ref) {
    reject("PASS425_API_PULL_REQUEST_BINDING_MISMATCH");
  }

  return Object.freeze({
    repositoryId: REPOSITORY_ID,
    repository: REPOSITORY,
    eventName,
    eventAction: event.action,
    candidateSha: eventBinding.candidateSha,
    baseSha: eventBinding.baseSha,
    targetSha: eventBinding.targetSha,
    sourceRepositorySha: githubSha,
    sourceRef: githubRef,
    signerWorkflowSha: trustedWorkflow.sha,
    workflowRunId: Number(runId),
    workflowRunAttempt: Number(runAttempt)
  });
}

export const PASS425_CONTEXT_POLICY = Object.freeze({
  repository: REPOSITORY,
  repositoryId: REPOSITORY_ID,
  callerWorkflowPath: CALLER_WORKFLOW_PATH,
  trustedWorkflowPath: TRUSTED_WORKFLOW_PATH,
  eventName: "pull_request",
  allowedActions: Object.freeze([...ALLOWED_ACTIONS])
});
