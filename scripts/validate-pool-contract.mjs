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

const workflows = [
  ".github/workflows/pool-contract-validation.yml",
  ".github/workflows/pass419-trusted-runner-proof.yml",
  ".github/workflows/pool-supervisor.yml",
  ".github/workflows/pool-worker.yml",
  ".github/workflows/dsh-runtime-evaluation.yml",
  ".github/workflows/runner-resource-probe.yml"
].map((path) => [path, read(path)]);

const callerWorkflow = workflows.find(([path]) => path === ".github/workflows/pool-contract-validation.yml")?.[1] ?? "";
const trustedWorkflow = read(".github/workflows/pass419-trusted-runner-proof.yml");
const eventPolicy = read("scripts/pass419-event-policy.mjs");
const eventPolicyTests = read("scripts/pass419-event-policy.test.mjs");
const attestationConsumerPolicy = read("scripts/attestation-consumer-policy.mjs");
const attestationConsumerPolicyTests = read("scripts/attestation-consumer-policy.test.mjs");
const attestationExpectedContext = read("scripts/attestation-expected-context.mjs");
const attestationExpectedContextTests = read("scripts/attestation-expected-context.test.mjs");
const trustedWorkflowRef = "VlDMlNSh/developer-cloud-pool/.github/workflows/pass419-trusted-runner-proof.yml@a1fb6ebfea0d366ebf38a802c30a802d748d509c";

const triggerBlock = (name) => {
  const lines = callerWorkflow.split(/\r?\n/);
  const start = lines.indexOf("  " + name + ":");
  if (start === -1) return "";
  const end = lines.findIndex((line, index) =>
    index > start && /^  [A-Za-z0-9_-]+:\s*$/.test(line)
  );
  return lines.slice(start, end === -1 ? lines.length : end).join("\n");
};

for (const trigger of ["pull_request", "push"]) {
  const block = triggerBlock(trigger);
  for (const pattern of ['"docs/context/**"', '"docs/checkpoints/**"', '"docs/reports/**"']) {
    const occurrences = block.split(pattern).length - 1;
    if (occurrences !== 1) {
      fail("Pool Contract Validation must include exactly one " + pattern + " path in " + trigger);
    }
  }
}

if (!/^  trusted-runner-proof:\s*$/m.test(callerWorkflow)) {
  fail("Pool Contract Validation must retain the trusted-runner-proof job");
}
if (!/^    if: github\.event_name == 'pull_request' && github\.event\.pull_request\.head\.repo\.full_name == github\.repository\s*$/m.test(callerWorkflow)) {
  fail("Trusted runner proof must be limited to same-repository pull requests");
}
if (!callerWorkflow.split(/\r?\n/).some((line) => line.trim() === "uses: " + trustedWorkflowRef)) {
  fail("Trusted runner proof must call the approved immutable reusable-workflow revision");
}
if (!callerWorkflow.includes("    permissions:\n      actions: read\n      contents: read")) {
  fail("Trusted runner proof must declare only actions: read and contents: read");
}
if (!trustedWorkflow.includes("permissions:\n  actions: read\n  contents: read")) {
  fail("Trusted reusable workflow must declare only actions: read and contents: read");
}
if (!/workflow_call:/.test(trustedWorkflow) ||
    !/node --test scripts\/pass419-event-policy\.test\.mjs/.test(trustedWorkflow) ||
    !/scripts\/pass419-event-policy\.mjs/.test(trustedWorkflow)) {
  fail("Trusted reusable workflow must run the pinned event-policy evaluator and adversarial tests");
}
if (!/export function evaluatePass419EventPolicy/.test(eventPolicy) ||
    !/PASS419_EVENT_TYPE_UNSUPPORTED/.test(eventPolicy) ||
    !/PASS419_PUSH_TRUST_BOUNDARY_REJECTED/.test(eventPolicy) ||
    !/PASS419_PULL_REQUEST_TRUST_BOUNDARY_REJECTED/.test(eventPolicy)) {
  fail("PASS419 event-policy evaluator must expose fail-closed event branches");
}
if (!/fork head repository/.test(eventPolicyTests) ||
    !/unsupported action/.test(eventPolicyTests) ||
    !/push rejects repository identity/.test(eventPolicyTests) ||
    !/synthetic merge SHA/.test(eventPolicyTests) ||
    !/PR requires numeric ID and full name/.test(eventPolicyTests) ||
    !/REPOSITORY_ID = 1445644538/.test(eventPolicy) ||
    !/function repositoryIdentityMatches/.test(eventPolicy) ||
    !eventPolicy.includes("repositoryIdentityMatches(event.repository)") ||
    !eventPolicy.includes("repositoryIdentityMatches(pr.head?.repo)") ||
    !eventPolicy.includes("repositoryIdentityMatches(pr.base?.repo)")) {
  fail("PASS419 event-policy repository identity binding or adversarial regression cases are missing");
}
if (!callerWorkflow.includes("node --test scripts/pass419-event-policy.test.mjs")) {
  fail("Pool Contract Validation must execute PASS419 repository identity adversarial tests");
}
if (failures.length === 0) pass("trusted runner job, immutable pin, read-only permissions and event-policy tests are enforced");

if (!/export function evaluateGhAttestationConsumerPolicy/.test(attestationConsumerPolicy) ||
    !/function validateCertificate/.test(attestationConsumerPolicy) ||
    !/function validateTimestamps/.test(attestationConsumerPolicy) ||
    !/function validatePredicate/.test(attestationConsumerPolicy) ||
    !/authority: "NONE"/.test(attestationConsumerPolicy) ||
    !/provenanceStatus: "NOT_VERIFIED"/.test(attestationConsumerPolicy) ||
    !/dispatch: false/.test(attestationConsumerPolicy) ||
    !/executionAuthorized: false/.test(attestationConsumerPolicy)) {
  fail("PASS423 consumer policy must validate the verified result and preserve no-authority output");
}
if (!/version: "2\.108\.0"/.test(attestationConsumerPolicy) ||
    !/platformAssetSha256: "09e70fd99387e52be0194131aafbac111d3404970ccc0a936f77654bba5f691e"/.test(attestationConsumerPolicy)) {
  fail("PASS423 must pin the reviewed GitHub CLI v2.108.0 Linux x86_64 archive digest");
}
if (!/rejects signer SAN prefix/.test(attestationConsumerPolicyTests) ||
    !/case-sensitively/.test(attestationConsumerPolicyTests) ||
    !/inner JSON digest/.test(attestationConsumerPolicyTests) ||
    !/run invocation URI to exact run ID and attempt/.test(attestationConsumerPolicyTests) ||
    !/predicate attempts to escalate/.test(attestationConsumerPolicyTests)) {
  fail("PASS423 consumer policy adversarial regression tests are incomplete");
}

if (!/node --test scripts\/attestation-consumer-policy\.test\.mjs/.test(callerWorkflow)) {
  fail("Pool Contract Validation must execute the PASS423 consumer policy adversarial suite");
}
if (/id-token:\s*write|attestations:\s*write|artifact-metadata:\s*write|actions\/attest@/i.test(callerWorkflow)) {
  fail("PASS423 must not enable signing permissions or invoke an attestation producer");
}
if (/Sigstore.*verify|DSSE.*verify|Rekor.*verify/i.test(attestationConsumerPolicy)) {
  fail("PASS423 helper must remain a post-cryptographic policy adapter, not claim cryptographic verification");
}
if (failures.length === 0) pass("PASS423 consumer policy pins gh v2.108.0 and denies authority escalation");

const attestationInvocation = read("scripts/attestation-verify-invocation.mjs");
const attestationInvocationTests = read("scripts/attestation-verify-invocation.test.mjs");
if (!/export function buildGhAttestationVerifyArgs/.test(attestationInvocation) ||
    !/export function runGhAttestationVerify/.test(attestationInvocation) ||
    !/shell: false/.test(attestationInvocation) ||
    !/maxBuffer: MAX_OUTPUT_BYTES/.test(attestationInvocation) ||
    !/GH_ATTESTATION_CRYPTO_VERIFIER_FAILED/.test(attestationInvocation) ||
    !/authority: "NONE"/.test(attestationInvocation) ||
    !/dispatch: false/.test(attestationInvocation) ||
    !/executionAuthorized: false/.test(attestationInvocation)) {
  fail("PASS424 invocation wrapper must use bounded argv execution and preserve no-authority output");
}
if (!/builds exact CLI selectors as an argv vector/.test(attestationInvocationTests) ||
    !/without a shell/.test(attestationInvocationTests) ||
    !/rejects non-zero verifier exits/.test(attestationInvocationTests) ||
    !/unpinned CLI release/.test(attestationInvocationTests)) {
  fail("PASS424 invocation wrapper adversarial tests are incomplete");
}
if (failures.length === 0) pass("PASS424 gh attestation invocation contract is present and fail-closed");

if (!attestationExpectedContext.includes("export async function fetchAuthenticatedWorkflowRun") ||
    !attestationExpectedContext.includes("https://api.github.com/repos/VlDMlNSh/developer-cloud-pool/actions/runs/") ||
    !attestationExpectedContext.includes('redirect: "error"') ||
    !attestationExpectedContext.includes('Authorization: "Bearer " + token') ||
    !attestationExpectedContext.includes("export function deriveTrustedAttestationRunContext") ||
    !attestationExpectedContext.includes("evaluatePass419EventPolicy") ||
    !attestationExpectedContext.includes("sourceRepositorySha: githubSha") ||
    !attestationExpectedContext.includes("candidateSha: eventBinding.candidateSha") ||
    !attestationExpectedContext.includes('new Set(["queued", "in_progress"])')) {
  fail("PASS425 must derive event-bound expected context from the authenticated GitHub run API");
}
if (!attestationExpectedContextTests.includes("rejects changed PR head/base") ||
    !attestationExpectedContextTests.includes("changed run ID, attempt") ||
    !attestationExpectedContextTests.includes("forked head or base") ||
    !attestationExpectedContextTests.includes("fixed GitHub run endpoint") ||
    !attestationExpectedContextTests.includes("does not reflect transport") ||
    !attestationExpectedContextTests.includes("accepts queued status")) {
  fail("PASS425 authenticated context adversarial tests are incomplete");
}
if (!callerWorkflow.includes("node --test scripts/attestation-expected-context.test.mjs") ||
    !trustedWorkflow.includes("node --test scripts/attestation-expected-context.test.mjs") ||
    !trustedWorkflow.includes("GITHUB_TOKEN: ${{ github.token }}") ||
    !trustedWorkflow.includes("pass425-expected-context.json") ||
    !trustedWorkflow.includes("mode: 0o600")) {
  fail("PASS425 expected-context suite and protected trusted-runner integration are incomplete");
}
if (trustedWorkflow.includes("id-token: write") ||
    trustedWorkflow.includes("attestations: write") ||
    trustedWorkflow.includes("artifact-metadata: write")) {
  fail("PASS425 must not enable OIDC or attestation signing permissions");
}
if (failures.length === 0) pass("PASS425 authenticated expected context is fail-closed and read-only");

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

if (failures.length) {
  for (const message of failures) console.error("FAIL " + message);
  process.exitCode = 1;
} else {
  console.log("POOL_CONTRACT_VALIDATION=PASS");
}
