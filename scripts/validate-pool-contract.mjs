import fs from "node:fs";

const failures = [];
const pass = (message) => console.log("PASS " + message);
const fail = (message) => failures.push(message);
const read = (path) => {
  try { return fs.readFileSync(path, "utf8"); }
  catch { fail("Required file is missing: " + path); return ""; }
};

const worker = read(".github/workflows/pool-worker.yml");
const supervisor = read(".github/workflows/pool-supervisor.yml");
const supervisorScript = read("scripts/pool-supervisor.mjs");
const dsh = read(".github/workflows/dsh-runtime-evaluation.yml");
const resource = read(".github/workflows/runner-resource-probe.yml");
const nextController = read(".github/workflows/next-event-controller.yml");
const nextControllerScript = read("scripts/issue96-readonly-controller.mjs");
const nextApiCollector = read("scripts/owner-next-api-envelope.mjs");

const workflows = [
  ".github/workflows/pool-contract-validation.yml",
  ".github/workflows/pool-supervisor.yml",
  ".github/workflows/pool-worker.yml",
  ".github/workflows/dsh-runtime-evaluation.yml",
  ".github/workflows/runner-resource-probe.yml",
  ".github/workflows/next-event-controller.yml"
].map((path) => [path, read(path)]);

for (const [path, source] of workflows) {
  const lines = source.split(/\r?\n/);
  let runIndent = null;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const indent = (line.match(/^ */) || [""])[0].length;
    if (runIndent !== null && line.trim() !== "" && indent <= runIndent) runIndent = null;
    if (/^\s*run:\s*\|\s*(#.*)?$/.test(line)) {
      runIndent = indent;
      continue;
    }
    if (runIndent !== null && /\$\{\{\s*inputs\./.test(line)) {
      fail(path + ":" + (index + 1) + " interpolates a workflow input inside a shell run block");
    }
  }

  for (const match of source.matchAll(/^\s*uses:\s*([^\s#]+)\s*$/gm)) {
    if (!/@[0-9a-f]{40}$/.test(match[1])) {
      fail(path + " uses an action that is not pinned to a full commit SHA: " + match[1]);
    }
  }
}
if (failures.length === 0) pass("workflow inputs are not interpolated into shell run blocks");
if (workflows.every(([, source]) => [...source.matchAll(/^\s*uses:\s*([^\s#]+)\s*$/gm)].every((m) => /@[0-9a-f]{40}$/.test(m[1])))) {
  pass("all external Actions references are pinned to 40-character commit SHAs");
}

if (!/^permissions:\s*\{\s*\}/m.test(worker)) fail("Retired worker must default to permissions: {}");
if (!/^  retired:\s*$/m.test(worker)) fail("Legacy worker must contain only the retired guard job");
if (!/Legacy DSH worker is retired/.test(worker) || !/exit 1/.test(worker)) {
  fail("Legacy DSH workflow must fail closed with an explicit retirement message");
}
if (/^\s*uses:\s*/m.test(worker)) fail("Retired DSH workflow must not install or invoke external actions");
if (/secrets\.|GITHUB_TOKEN|npm install|dsh --/i.test(worker)) {
  fail("Retired DSH workflow must not access credentials or execute the legacy runtime");
}
if (/^\s*inputs:/m.test(worker)) fail("Retired DSH workflow must not accept task-controlled inputs");
if (failures.length === 0) pass("legacy DSH worker is inert, credential-free and fail-closed");

if (!supervisor.includes("vars.POOL_DISPATCH_ENABLED")) fail("Supervisor must observe the legacy dispatch variable for fail-closed detection");
if (!/^permissions:\s*\n\s+contents:\s*read\s*$/m.test(supervisor)) {
  fail("Retired Supervisor must have contents: read only at workflow scope");
}
if (/issues:\s*write|actions:\s*write|secrets\.GITHUB_TOKEN|workflow_run:|workflow_dispatch:|^  issues:/m.test(supervisor)) {
  fail("Retired Supervisor must not retain mutation permissions or legacy event triggers");
}
if (!/LEGACY_LABEL_DISPATCH_RETIRED/.test(supervisorScript) ||
    !/POOL_DISPATCH_ENABLED\s*===\s*"true"/.test(supervisorScript)) {
  fail("Supervisor must explicitly reject an attempt to re-enable legacy label dispatch");
}
if (/fetch\s*\(|dispatches|pool:ready|pool:claimed|ensureLabel|replaceIssueLabels|GITHUB_TOKEN/.test(supervisorScript)) {
  fail("Retired Supervisor must contain no API, label mutation, token or worker-dispatch path");
}
if (!/heartbeat only/.test(supervisorScript)) fail("Supervisor must report its heartbeat-only state");
if (failures.length === 0) pass("legacy Supervisor is read-only and cannot dispatch even if the old variable is true");

for (const [name, source] of [["DSH evaluation", dsh], ["Resource Probe", resource]]) {
  if (!/workflow_dispatch:/.test(source)) fail(name + " must remain manually dispatched");
  if (!/permissions:\s*\n\s+contents:\s*read/.test(source)) fail(name + " must have read-only contents permission");
  if (/secrets\./.test(source)) fail(name + " must not reference repository secrets");
}
if (!dsh.includes("@deepseek-ai/dsh@0.2.1-rc.5")) fail("DSH package version must remain exact-pinned");
if (failures.length === 0) pass("standalone DSH and Resource Probe remain manual, read-only and secret-free");


if (!nextController.includes("issue_comment:") ||
    !nextController.includes("types: [created]") ||
    !nextController.includes("github.repository == 'VlDMlNSh/developer-cloud-pool'") ||
    !nextController.includes("github.ref == 'refs/heads/Основной'") ||
    !nextController.includes("github.event.issue.number == 96") ||
    !nextController.includes("!github.event.issue.pull_request") ||
    !nextController.includes("github.event.comment.body == '/next'") ||
    !nextController.includes("github.event.comment.user.id == 157891068") ||
    !nextController.includes("github.event.comment.author_association == 'OWNER'") ||
    !nextController.includes("github.actor_id == '157891068'")) {
  fail("Issue #96 controller must require the exact owner-authored top-level /next event on the canonical branch");
}
if (!nextController.includes("permissions:\n  actions: read\n  contents: read\n  issues: read") ||
    nextController.includes("actions: write") ||
    nextController.includes("contents: write") ||
    nextController.includes("issues: write") ||
    nextController.includes("secrets.")) {
  fail("Issue #96 controller must use only read permissions and no repository secrets");
}
if (nextController.includes("workflow_dispatch:") ||
    nextController.includes("workflow_run:") ||
    nextController.includes("schedule:")) {
  fail("Issue #96 controller must not accept manual, workflow-chain, or scheduled trigger authority");
}
if (!nextController.includes("GITHUB_TOKEN: ${{ github.token }}") ||
    !nextController.includes("node scripts/issue96-readonly-controller.mjs")) {
  fail("Issue #96 controller must invoke the fixed read-only entrypoint with the ephemeral GitHub token");
}
if (!nextControllerScript.includes("collectOwnerNextEnvelope") ||
    !nextControllerScript.includes("verifyOwnerNextEnvelopeForActions") ||
    !nextControllerScript.includes("dispatch: false") ||
    !nextControllerScript.includes("executionAuthorized: false") ||
    !nextControllerScript.includes('durableAdmission: "NOT_RUN"') ||
    !nextControllerScript.includes('providerCall: "NOT_RUN"')) {
  fail("Issue #96 controller entrypoint must verify the envelope and remain non-dispatching/non-persistent");
}
if (!nextApiCollector.includes('method: "GET"') ||
    /method:\s*["'](?:POST|PUT|PATCH|DELETE)["']/i.test(nextApiCollector)) {
  fail("Issue #96 API collector must remain GET-only");
}
if (failures.length === 0) pass("Issue #96 controller is owner-bound, read-only and non-dispatching");

if (failures.length) {
  for (const message of failures) console.error("FAIL " + message);
  process.exitCode = 1;
} else {
  console.log("POOL_CONTRACT_VALIDATION=PASS");
}
