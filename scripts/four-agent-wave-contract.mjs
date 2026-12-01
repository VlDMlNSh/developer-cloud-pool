import { createHash } from "node:crypto";

export const FOUR_AGENT_WAVE_SCHEMA = "cloud-pool.four-agent-wave-plan";
export const FOUR_AGENT_WAVE_VERSION = 1;

export const FOUR_AGENT_ROLES = Object.freeze([
  Object.freeze({
    id: "researcher",
    credentialSlotRef: "GEMINI_API_KEY_1",
    instruction: "Research the assigned bounded work item. Cite sources, assess Reuse First, and separate facts, assumptions and unknowns. Do not implement or modify repositories."
  }),
  Object.freeze({
    id: "implementer",
    credentialSlotRef: "GEMINI_API_KEY_2",
    instruction: "Produce a minimal patch artifact or implementation proposal for the assigned work item. Never write to GitHub, merge, deploy, invoke privileged tools or claim a change was applied."
  }),
  Object.freeze({
    id: "tester",
    credentialSlotRef: "GEMINI_API_KEY_3",
    instruction: "Produce an adversarial test matrix and expected evidence for the assigned work item. Do not weaken tests or modify trusted source."
  }),
  Object.freeze({
    id: "security_auditor",
    credentialSlotRef: "GEMINI_API_KEY_4",
    instruction: "Independently audit authority, permissions, provenance, secret isolation, quotas, privacy and fail-closed behavior. Do not approve or waive governance."
  })
]);

const REPOSITORY = "VlDMlNSh/developer-cloud-pool";
const SHA40 = /^[a-f0-9]{40}$/;
const WAVE_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$/;
const MAX_CAMPAIGN_TTL_MS = 24 * 60 * 60 * 1000;
const MIN_CHILD_TIMEOUT_SECONDS = 60;
const MAX_CHILD_TIMEOUT_SECONDS = 60 * 60;
const MIN_OUTPUT_BYTES = 1024;
const MAX_OUTPUT_BYTES = 128 * 1024;
const MAX_TASK_BYTES = 12 * 1024;

const SECRET_PATTERNS = Object.freeze([
  /AIza[0-9A-Za-z_-]{30,}/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})/,
  /\bBearer\s+[A-Za-z0-9._~+/-]{20,}/i
]);

function reject(code) {
  const error = new TypeError(code);
  error.code = code;
  throw error;
}

function parseInstant(value, code) {
  if (typeof value !== "string" || value.length > 64) reject(code);
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) reject(code);
  return parsed;
}

function containsCredentialMaterial(value) {
  return SECRET_PATTERNS.some(pattern => pattern.test(value));
}

function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

/**
 * Build a deterministic, read-only plan for one four-child Gemini wave.
 *
 * timeoutSeconds is clipped to the whole-second campaign time remaining at
 * startedAt. A campaign with less than the configured minimum child timeout
 * is rejected rather than emitting a timeout that exceeds the campaign TTL.
 * Consumers must still enforce deadlineAt at execution time: this plan alone
 * does not authorize or perform dispatch.
 *
 * This function has no network, GitHub, SDK or credential access. The
 * credentialSlotRef is an environment-variable name only, never a secret
 * value. A trusted controller must separately qualify credentials, persist
 * admission and enforce leases before dispatch.
 */
export function createFourAgentWavePlan({
  waveId,
  targetSha,
  startedAt,
  campaignExpiresAt,
  tasks,
  childTimeoutSeconds = 1800,
  maxOutputBytes = 32 * 1024
} = {}) {
  if (typeof waveId !== "string" || !WAVE_ID.test(waveId)) reject("WAVE_ID_INVALID");
  if (typeof targetSha !== "string" || !SHA40.test(targetSha)) reject("TARGET_SHA_INVALID");
  if (!Array.isArray(tasks) || tasks.length !== FOUR_AGENT_ROLES.length) {
    reject("FOUR_DISTINCT_TASKS_REQUIRED");
  }

  if (!Number.isSafeInteger(childTimeoutSeconds) ||
      childTimeoutSeconds < MIN_CHILD_TIMEOUT_SECONDS ||
      childTimeoutSeconds > MAX_CHILD_TIMEOUT_SECONDS) reject("CHILD_TIMEOUT_OUT_OF_RANGE");

  if (!Number.isSafeInteger(maxOutputBytes) ||
      maxOutputBytes < MIN_OUTPUT_BYTES ||
      maxOutputBytes > MAX_OUTPUT_BYTES) reject("OUTPUT_BUDGET_OUT_OF_RANGE");

  const startedMs = parseInstant(startedAt, "WAVE_START_TIME_INVALID");
  const expiresMs = parseInstant(campaignExpiresAt, "WAVE_EXPIRY_INVALID");
  const campaignTtlMs = expiresMs - startedMs;
  if (campaignTtlMs <= 0 || campaignTtlMs > MAX_CAMPAIGN_TTL_MS) {
    reject("CAMPAIGN_TTL_OUT_OF_RANGE");
  }

  // Floor rather than round/ceil: a fractional final second must never
  // produce a timeout whose deadline falls after campaign expiry.
  const campaignTtlSeconds = Math.floor(campaignTtlMs / 1000);
  if (campaignTtlSeconds < MIN_CHILD_TIMEOUT_SECONDS) {
    reject("CAMPAIGN_TTL_BELOW_MIN_CHILD_TIMEOUT");
  }
  const effectiveChildTimeoutSeconds = Math.min(
    childTimeoutSeconds,
    campaignTtlSeconds
  );

  const normalizedTasks = tasks.map((task, index) => {
    if (typeof task !== "string" || task.trim().length === 0 ||
        Buffer.byteLength(task, "utf8") > MAX_TASK_BYTES) {
      reject("TASK_PAYLOAD_INVALID_" + (index + 1));
    }
    if (containsCredentialMaterial(task)) reject("TASK_CONTAINS_CREDENTIAL_MATERIAL");
    return task.trim();
  });

  if (new Set(normalizedTasks).size !== FOUR_AGENT_ROLES.length) {
    reject("TASK_PAYLOADS_MUST_BE_UNIQUE");
  }

  const children = FOUR_AGENT_ROLES.map((role, index) => {
    const task = normalizedTasks[index];
    const taskDigest = createHash("sha256").update(task, "utf8").digest("hex");
    const childDeadlineMs = startedMs + effectiveChildTimeoutSeconds * 1000;

    return {
      schema: "cloud-pool.four-agent-child-task",
      version: 1,
      waveId,
      childId: waveId + ":" + role.id,
      provider: "gemini",
      role: role.id,
      roleInstruction: role.instruction,
      credentialSlotRef: role.credentialSlotRef,
      target: {
        repository: REPOSITORY,
        sha: targetSha
      },
      task: {
        text: task,
        sha256: taskDigest
      },
      budget: {
        timeoutSeconds: effectiveChildTimeoutSeconds,
        deadlineAt: new Date(childDeadlineMs).toISOString(),
        maxOutputBytes
      },
      authority: {
        githubRead: false,
        githubWrite: false,
        secretRead: false,
        workflowDispatch: false,
        shellExecution: false,
        productionMutation: false,
        merge: false,
        deploy: false,
        providerFallback: false
      },
      status: "PLANNED"
    };
  });

  return deepFreeze({
    schema: FOUR_AGENT_WAVE_SCHEMA,
    version: FOUR_AGENT_WAVE_VERSION,
    waveId,
    repository: REPOSITORY,
    targetSha,
    startedAt: new Date(startedMs).toISOString(),
    campaignExpiresAt: new Date(expiresMs).toISOString(),
    campaignTtlSeconds,
    configuredChildTimeoutSeconds: childTimeoutSeconds,
    effectiveChildTimeoutSeconds,
    childCount: children.length,
    provider: "gemini",
    children,
    dispatch: false,
    executionAuthorized: false,
    status: "PLANNED"
  });
}
