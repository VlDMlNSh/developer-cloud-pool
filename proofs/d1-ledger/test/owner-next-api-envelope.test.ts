import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  collectOwnerNextEnvelope,
  createBoundedGitHubApiGet,
  mapGitHubActionsContext
} from "../../../scripts/owner-next-api-envelope.mjs";
import { verifyOwnerNextEnvelopeForActions } from "../src/owner-next-envelope.mjs";
import { attestIssue96ReadOnly } from "../../../scripts/issue96-readonly-controller.mjs";

const repository = "VlDMlNSh/developer-cloud-pool";
const ownerId = 157891068;
const repositoryId = 1445644538;
const branch = "Основной";
const workflowPath = ".github/workflows/next-event-controller.yml";
const targetSha = "a".repeat(40);
const workflowSha = "b".repeat(40);
const runId = 123456;
const workflowId = 98765;
const commentId = 987654;
const issueUrl = "https://api.github.com/repos/" + repository + "/issues/96";

function gitBlobSha(bytes) {
  const header = Buffer.from("blob " + bytes.length + "\0", "utf8");
  return createHash("sha1").update(Buffer.concat([header, bytes])).digest("hex");
}

function fixture(runPath = workflowPath) {
  const workflowBytes = Buffer.from("name: Cloud Pool owner next controller\n", "utf8");
  const event = {
    action: "created",
    repository: {
      id: repositoryId,
      full_name: repository,
      owner: { id: ownerId, login: "VlDMlNSh" }
    },
    sender: { id: ownerId, login: "VlDMlNSh" },
    issue: { number: 96, node_id: "I_kwDOCloudPoolIssue96" },
    comment: {
      id: commentId,
      node_id: "IC_kwDOCloudPoolComment",
      body: "/next",
      user: { id: ownerId, login: "VlDMlNSh" },
      author_association: "OWNER"
    }
  };
  const env = {
    GITHUB_ACTIONS: "true",
    GITHUB_SERVER_URL: "https://github.com",
    GITHUB_REPOSITORY: repository,
    GITHUB_EVENT_NAME: "issue_comment",
    GITHUB_REF: "refs/heads/" + branch,
    GITHUB_SHA: targetSha,
    GITHUB_WORKFLOW_SHA: workflowSha,
    GITHUB_WORKFLOW_REF: repository + "/" + workflowPath + "@refs/heads/" + branch,
    GITHUB_RUN_ID: String(runId),
    GITHUB_RUN_ATTEMPT: "1"
  };
  const api = new Map([
    ["/repos/" + repository, {
      id: repositoryId,
      full_name: repository,
      owner: { id: ownerId, login: "VlDMlNSh" },
      default_branch: branch
    }],
    ["/repos/" + repository + "/issues/96", {
      number: 96, node_id: event.issue.node_id, url: issueUrl
    }],
    ["/repos/" + repository + "/issues/comments/" + commentId, {
      id: commentId, node_id: event.comment.node_id, body: "/next",
      user: { id: ownerId, login: "VlDMlNSh" },
      author_association: "OWNER", issue_url: issueUrl
    }],
    ["/repos/" + repository + "/actions/runs/" + runId, {
      id: runId, run_attempt: 1, event: "issue_comment",
      path: runPath, workflow_id: workflowId,
      repository: { id: repositoryId }, actor: { id: ownerId },
      head_branch: branch, head_sha: targetSha
    }],
    ["/repos/" + repository + "/actions/workflows/" + workflowId, {
      id: workflowId, path: workflowPath, state: "active"
    }],
    ["/repos/" + repository + "/git/ref/heads/" + encodeURIComponent(branch), {
      object: { sha: targetSha }
    }],
    ["/repos/" + repository + "/contents/" + workflowPath + "?ref=" + encodeURIComponent(workflowSha), {
      path: workflowPath, encoding: "base64",
      content: workflowBytes.toString("base64"),
      sha: gitBlobSha(workflowBytes)
    }]
  ]);
  return { event, env, apiGet: async path => {
    if (!api.has(path)) throw new Error("Unexpected GitHub API path: " + path);
    return api.get(path);
  }};
}


  it("uses only bounded GET requests against the fixed GitHub API origin", async () => {
    let observed;
    const apiGet = createBoundedGitHubApiGet({
      token: "unit-test-token",
      fetchImpl: async (url, options) => {
        observed = {
          origin: new URL(url).origin,
          path: new URL(url).pathname,
          method: options.method,
          redirect: options.redirect,
          authorization: options.headers.authorization
        };
        return new Response(JSON.stringify({ number: 96 }), {
          status: 200,
          headers: { "content-type": "application/json" }
        });
      }
    });

    await expect(apiGet("/repos/" + repository + "/issues/96"))
      .resolves.toMatchObject({ number: 96 });
    expect(observed).toMatchObject({
      origin: "https://api.github.com",
      path: "/repos/" + repository + "/issues/96",
      method: "GET",
      redirect: "error",
      authorization: "Bearer unit-test-token"
    });
    await expect(apiGet("https://example.invalid/repos/" + repository + "/issues/96"))
      .rejects.toThrow("GITHUB_API_PATH_NOT_ALLOWED");
    // WHATWG URL treats raw backslashes as path separators. Reject them before parsing.
    await expect(apiGet("/repos/" + repository + "/issues\\96"))
      .rejects.toThrow("GITHUB_API_PATH_NOT_ALLOWED");
  });

describe("GitHub REST workflow_run path compatibility", () => {
  it("accepts the plain path returned by current Actions REST responses and verifies the envelope", async () => {
    const input = fixture(workflowPath);
    const attested = await collectOwnerNextEnvelope(input);
    const trusted = mapGitHubActionsContext(input);
    const verified = await verifyOwnerNextEnvelopeForActions(
      attested.sourceJson, attested.digest, trusted
    );
    expect(verified).toMatchObject({
      decision: "VERIFIED",
      dispatch: false,
      executionAuthorized: false
    });
  });

  it("accepts the documented default-branch-suffixed workflow path", async () => {
    const attested = await collectOwnerNextEnvelope(fixture(workflowPath + "@" + branch));
    expect(attested).toMatchObject({ dispatch: false, executionAuthorized: false });
  });


  it("runs the Issue #96 controller as read-only attestation and returns no raw envelope", async () => {
    const result = await attestIssue96ReadOnly(fixture(workflowPath));
    expect(result).toMatchObject({
      decision: "ATTESTED_READ_ONLY",
      sourceCommentId: String(commentId),
      targetSha,
      workflowRunId: String(runId),
      dispatch: false,
      executionAuthorized: false,
      durableAdmission: "NOT_RUN",
      providerCall: "NOT_RUN"
    });
    expect(result.envelopeDigest).toMatch(/^[a-f0-9]{64}$/);
    expect(result).not.toHaveProperty("sourceJson");
    expect(result).not.toHaveProperty("envelope");
  });

  it("rejects a workflow run associated with a different branch", async () => {
    await expect(
      collectOwnerNextEnvelope(fixture(workflowPath + "@untrusted-branch"))
    ).rejects.toThrow("WORKFLOW_RUN_IDENTITY_MISMATCH");
  });
});
