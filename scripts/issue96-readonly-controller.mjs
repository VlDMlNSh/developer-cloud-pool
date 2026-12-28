import { appendFile, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  collectOwnerNextEnvelope,
  createBoundedGitHubApiGet,
  mapGitHubActionsContext
} from "./owner-next-api-envelope.mjs";
import { verifyOwnerNextEnvelopeForActions } from "../proofs/d1-ledger/src/owner-next-envelope.mjs";

function reject(code) {
  const error = new Error(code);
  error.code = code;
  throw error;
}

/**
 * Performs read-only GitHub API attestation for the exact Issue #96 owner event.
 * It deliberately does not write D1, dispatch workflows, call providers, or
 * return the raw source envelope to the caller.
 */
export async function attestIssue96ReadOnly({ event, env, apiGet }) {
  const attested = await collectOwnerNextEnvelope({ event, env, apiGet });
  const trustedContext = mapGitHubActionsContext({ event, env });
  const verified = await verifyOwnerNextEnvelopeForActions(
    attested.sourceJson,
    attested.digest,
    trustedContext
  );

  if (verified.decision !== "VERIFIED" ||
      verified.dispatch !== false ||
      verified.executionAuthorized !== false) {
    reject("READ_ONLY_ATTESTATION_POLICY_VIOLATION");
  }

  return {
    decision: "ATTESTED_READ_ONLY",
    sourceCommentId: verified.envelope.event.commentId,
    targetSha: verified.envelope.run.headSha,
    workflowRunId: verified.envelope.run.id,
    envelopeDigest: verified.digest,
    dispatch: false,
    executionAuthorized: false,
    durableAdmission: "NOT_RUN",
    providerCall: "NOT_RUN"
  };
}

async function main() {
  const eventPath = process.env.GITHUB_EVENT_PATH;
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  const token = process.env.GITHUB_TOKEN;

  if (typeof eventPath !== "string" || eventPath.length === 0) reject("GITHUB_EVENT_PATH_MISSING");
  if (typeof summaryPath !== "string" || summaryPath.length === 0) reject("GITHUB_STEP_SUMMARY_MISSING");
  if (typeof token !== "string" || token.length === 0) reject("GITHUB_TOKEN_MISSING");

  let event;
  try {
    event = JSON.parse(await readFile(eventPath, "utf8"));
  } catch {
    reject("GITHUB_EVENT_PAYLOAD_INVALID");
  }

  const apiGet = createBoundedGitHubApiGet({ token });
  const result = await attestIssue96ReadOnly({
    event,
    env: process.env,
    apiGet
  });

  const summary = [
    "## Cloud Pool Issue #96 — read-only owner event attestation",
    "",
    "- Decision: `ATTESTED_READ_ONLY`",
    "- Source comment ID: `" + result.sourceCommentId + "`",
    "- Target SHA: `" + result.targetSha + "`",
    "- Workflow run ID: `" + result.workflowRunId + "`",
    "- Envelope SHA-256: `" + result.envelopeDigest + "`",
    "- Dispatch: `false`",
    "- Execution authorized: `false`",
    "- Durable admission: `NOT RUN`",
    "- Provider call: `NOT RUN`"
  ].join("\n");

  await appendFile(summaryPath, summary + "\n", { encoding: "utf8", mode: 0o600 });
  process.stdout.write(JSON.stringify(result) + "\n");
}

const invokedPath = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : "";
if (import.meta.url === invokedPath) {
  main().catch((error) => {
    const code = typeof error?.code === "string" ? error.code : "READ_ONLY_CONTROLLER_FAILED";
    process.stderr.write("Issue #96 read-only attestation denied: " + code + "\n");
    process.exitCode = 1;
  });
}
