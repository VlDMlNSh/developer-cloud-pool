const POOL_REPOSITORY = "VlDMlNSh/developer-cloud-pool";

const CONTRACT_KEYS = [
  "schemaVersion",
  "runId",
  "taskId",
  "repository",
  "targetSha",
  "sourceEvent",
  "scope",
  "implementationOwner",
  "roleAssignments",
  "patchTask",
  "writePolicy",
  "verification",
  "budgets"
];

const ROLE_RULES = Object.freeze({
  "gemini-cli": Object.freeze({
    role: "research",
    mode: "read-only",
    outputPath: "evidence/research.md",
    required: true
  }),
  "claude-code": Object.freeze({
    role: "implementation",
    mode: "isolated-write",
    outputPath: "evidence/implementation.md",
    required: true
  }),
  aider: Object.freeze({
    role: "patch",
    mode: "isolated-write",
    outputPath: "evidence/patch.md",
    required: false
  }),
  openhands: Object.freeze({
    role: "testing",
    mode: "read-only-source",
    outputPath: "evidence/test-report.json",
    required: true
  }),
  goose: Object.freeze({
    role: "audit",
    mode: "read-only",
    outputPath: "evidence/security-report.json",
    required: true
  })
});

const ROLE_NAMES = Object.freeze(Object.keys(ROLE_RULES));
const ROLE_KEYS = ["enabled", "required", "role", "mode", "outputPath"];
const SOURCE_EVENT_KEYS = [
  "issueNumber", "commentId", "authorId", "authorAssociation",
  "eventName", "commentBody"
];
const SCOPE_KEYS = ["objective", "nonGoals", "allowedPaths", "deniedPaths"];
const PATCH_KEYS = ["enabled", "explicitlyApproved", "taskId", "baseSha"];
const WRITE_POLICY_KEYS = [
  "oneWriterPerTask",
  "sharedWritableWorktree",
  "maxActiveWriters",
  "mergeAllowed",
  "deployAllowed",
  "secretAdminAllowed",
  "permissionChangesAllowed",
  "siblingDispatchAllowed",
  "productionMutationAllowed"
];
const VERIFICATION_KEYS = [
  "exactHeadCiRequired",
  "independentQaRequired",
  "independentSecurityAuditRequired",
  "provenanceRequired",
  "missingEvidence"
];
const BUDGET_KEYS = [
  "maxRunDurationSeconds",
  "maxOutputBytes",
  "maxConcurrentAgents",
  "maxProviderRequests",
  "maxProviderTokens"
];

function isPlainObject(value) {
  return value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) === Object.prototype;
}

function exactKeys(value, expected, path, errors) {
  if (!isPlainObject(value)) {
    errors.push(path + ": expected a plain object");
    return false;
  }

  const allowed = new Set(expected);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) errors.push(path + ": unknown field " + key);
  }
  for (const key of expected) {
    if (!Object.hasOwn(value, key)) errors.push(path + ": missing field " + key);
  }
  return true;
}

function nonEmptyString(value, min, max) {
  return typeof value === "string" &&
    value.length >= min &&
    value.length <= max &&
    value.trim() === value &&
    !/[\u0000-\u001f\u007f]/.test(value);
}

function safePath(value, allowGlob = false) {
  if (typeof value !== "string" || value.length === 0 || value.length > 240) return false;
  if (value.startsWith("/") || value.startsWith("~") || value.includes("\\") ||
      value.includes(":") || /[\u0000-\u001f\u007f]/.test(value)) return false;
  if (!allowGlob && /[*?\[\]{}]/.test(value)) return false;

  const segments = value.split("/");
  if (segments.some((part) => part.length === 0 || part === "." || part === "..")) return false;
  return segments.every((part) => /^[A-Za-z0-9._*?\[\]!-]+$/.test(part));
}

function integerInRange(value, min, max) {
  return Number.isSafeInteger(value) && value >= min && value <= max;
}

function add(errors, condition, message) {
  if (!condition) errors.push(message);
}

/**
 * Validates a version-1 Cloud Development Pool task contract.
 *
 * This is a pure structural/policy validator. It does NOT authenticate the
 * source event, resolve a trusted target SHA, inspect credentials, prove
 * provider quota, acquire a lease, dispatch jobs, or authorize execution.
 */
export function validateTaskContract(input) {
  const errors = [];

  try {
    if (!exactKeys(input, CONTRACT_KEYS, "contract", errors)) {
      return Object.freeze({ valid: false, errors: Object.freeze(errors) });
    }

    add(errors, input.schemaVersion === 1, "contract.schemaVersion: expected 1");
    add(errors, nonEmptyString(input.runId, 6, 64) &&
      /^[A-Z][A-Z0-9_-]+$/.test(input.runId), "contract.runId: invalid identifier");
    add(errors, nonEmptyString(input.taskId, 3, 64) &&
      /^[A-Z][A-Z0-9_-]+$/.test(input.taskId), "contract.taskId: invalid identifier");
    add(errors, input.runId !== input.taskId, "contract: runId and taskId must differ");
    add(errors, input.repository === POOL_REPOSITORY,
      "contract.repository: expected the Cloud Pool repository identity");
    add(errors, typeof input.targetSha === "string" &&
      /^[a-f0-9]{40}$/.test(input.targetSha),
    "contract.targetSha: expected a lowercase 40-character Git SHA");
    add(errors, input.implementationOwner === "claude-code",
      "contract.implementationOwner: claude-code is the sole source implementation owner");

    if (exactKeys(input.sourceEvent, SOURCE_EVENT_KEYS, "contract.sourceEvent", errors)) {
      add(errors, input.sourceEvent.issueNumber === 96,
        "contract.sourceEvent.issueNumber: expected control issue 96");
      add(errors, typeof input.sourceEvent.commentId === "string" &&
        /^[0-9]{1,20}$/.test(input.sourceEvent.commentId),
      "contract.sourceEvent.commentId: expected numeric source comment ID");
      add(errors, input.sourceEvent.authorId === 157891068,
        "contract.sourceEvent.authorId: expected repository owner identity");
      add(errors, input.sourceEvent.authorAssociation === "OWNER",
        "contract.sourceEvent.authorAssociation: expected OWNER");
      add(errors, input.sourceEvent.eventName === "issue_comment.created",
        "contract.sourceEvent.eventName: expected issue_comment.created");
      add(errors, input.sourceEvent.commentBody === "/next",
        "contract.sourceEvent.commentBody: expected exact /next");
    }

    if (exactKeys(input.scope, SCOPE_KEYS, "contract.scope", errors)) {
      add(errors, nonEmptyString(input.scope.objective, 12, 1000),
        "contract.scope.objective: expected 12..1000 characters");
      add(errors, Array.isArray(input.scope.nonGoals) &&
        input.scope.nonGoals.length >= 1 && input.scope.nonGoals.length <= 32 &&
        input.scope.nonGoals.every((item) => nonEmptyString(item, 3, 300)),
      "contract.scope.nonGoals: expected 1..32 bounded strings");
      add(errors, Array.isArray(input.scope.allowedPaths) &&
        input.scope.allowedPaths.length >= 1 && input.scope.allowedPaths.length <= 64 &&
        input.scope.allowedPaths.every((item) => safePath(item, true)),
      "contract.scope.allowedPaths: expected 1..64 safe relative path patterns");
      add(errors, Array.isArray(input.scope.deniedPaths) &&
        input.scope.deniedPaths.length >= 1 && input.scope.deniedPaths.length <= 64 &&
        input.scope.deniedPaths.every((item) => safePath(item, true)),
      "contract.scope.deniedPaths: expected 1..64 safe relative path patterns");
      if (Array.isArray(input.scope.allowedPaths) && Array.isArray(input.scope.deniedPaths)) {
        const denied = new Set(input.scope.deniedPaths);
        add(errors, input.scope.allowedPaths.every((item) => !denied.has(item)),
          "contract.scope: an exact path pattern cannot be both allowed and denied");
      }
    }

    if (exactKeys(input.roleAssignments, ROLE_NAMES, "contract.roleAssignments", errors)) {
      const outputPaths = [];

      for (const name of ROLE_NAMES) {
        const assignment = input.roleAssignments[name];
        if (!exactKeys(assignment, ROLE_KEYS, "contract.roleAssignments." + name, errors)) continue;

        const expected = ROLE_RULES[name];
        add(errors, assignment.role === expected.role,
          "contract.roleAssignments." + name + ".role: invalid role mapping");
        add(errors, assignment.mode === expected.mode,
          "contract.roleAssignments." + name + ".mode: invalid access mode");
        add(errors, assignment.outputPath === expected.outputPath &&
          safePath(assignment.outputPath) && assignment.outputPath.startsWith("evidence/"),
        "contract.roleAssignments." + name + ".outputPath: invalid evidence path");
        add(errors, typeof assignment.enabled === "boolean",
          "contract.roleAssignments." + name + ".enabled: expected boolean");
        add(errors, typeof assignment.required === "boolean",
          "contract.roleAssignments." + name + ".required: expected boolean");
        add(errors, assignment.required === expected.required || name === "aider",
          "contract.roleAssignments." + name + ".required: invalid required-role policy");
        add(errors, assignment.required !== true || assignment.enabled === true,
          "contract.roleAssignments." + name + ": required role must be enabled");
        outputPaths.push(assignment.outputPath);
      }

      add(errors, input.roleAssignments["claude-code"]?.enabled === true &&
        input.roleAssignments["claude-code"]?.required === true,
      "contract.roleAssignments.claude-code: implementation owner must be enabled and required");
      for (const name of ["gemini-cli", "openhands", "goose"]) {
        add(errors, input.roleAssignments[name]?.enabled === true &&
          input.roleAssignments[name]?.required === true,
        "contract.roleAssignments." + name + ": research, QA and audit gates must be enabled and required");
      }
      add(errors, new Set(outputPaths).size === outputPaths.length,
        "contract.roleAssignments: output paths must be unique");
    }

    if (exactKeys(input.patchTask, PATCH_KEYS, "contract.patchTask", errors)) {
      add(errors, typeof input.patchTask.enabled === "boolean",
        "contract.patchTask.enabled: expected boolean");
      add(errors, typeof input.patchTask.explicitlyApproved === "boolean",
        "contract.patchTask.explicitlyApproved: expected boolean");
      if (input.patchTask.enabled === true) {
        add(errors, input.patchTask.explicitlyApproved === true,
          "contract.patchTask: Aider requires explicit patch-task approval");
        add(errors, input.roleAssignments?.aider?.enabled === true &&
          input.roleAssignments?.aider?.required === true,
        "contract.patchTask: enabled patch task requires Aider role assignment");
        add(errors, nonEmptyString(input.patchTask.taskId, 4, 64) &&
          /^[A-Z][A-Z0-9_-]+$/.test(input.patchTask.taskId) &&
          input.patchTask.taskId !== input.taskId,
        "contract.patchTask.taskId: expected a distinct patch-task ID");
        add(errors, typeof input.patchTask.baseSha === "string" &&
          /^[a-f0-9]{40}$/.test(input.patchTask.baseSha),
        "contract.patchTask.baseSha: expected immutable lowercase Git SHA");
      } else {
        add(errors, input.patchTask.explicitlyApproved === false &&
          input.patchTask.taskId === null && input.patchTask.baseSha === null,
        "contract.patchTask: disabled patch task must have no approval, task ID or base SHA");
        add(errors, input.roleAssignments?.aider?.enabled === false &&
          input.roleAssignments?.aider?.required === false,
        "contract.patchTask: Aider must remain disabled without an explicit patch task");
      }
    }

    if (exactKeys(input.writePolicy, WRITE_POLICY_KEYS, "contract.writePolicy", errors)) {
      add(errors, input.writePolicy.oneWriterPerTask === true,
        "contract.writePolicy.oneWriterPerTask: must be true");
      add(errors, input.writePolicy.sharedWritableWorktree === false,
        "contract.writePolicy.sharedWritableWorktree: must be false");
      add(errors, input.writePolicy.maxActiveWriters === 1,
        "contract.writePolicy.maxActiveWriters: must equal 1");
      for (const key of WRITE_POLICY_KEYS.filter((key) => key.endsWith("Allowed"))) {
        add(errors, input.writePolicy[key] === false,
          "contract.writePolicy." + key + ": must be false");
      }
    }

    if (exactKeys(input.verification, VERIFICATION_KEYS, "contract.verification", errors)) {
      for (const key of [
        "exactHeadCiRequired",
        "independentQaRequired",
        "independentSecurityAuditRequired",
        "provenanceRequired"
      ]) {
        add(errors, input.verification[key] === true,
          "contract.verification." + key + ": must be true");
      }
      add(errors, input.verification.missingEvidence === "NOT_VERIFIED",
        "contract.verification.missingEvidence: must be NOT_VERIFIED");
    }

    if (exactKeys(input.budgets, BUDGET_KEYS, "contract.budgets", errors)) {
      add(errors, integerInRange(input.budgets.maxRunDurationSeconds, 60, 21600),
        "contract.budgets.maxRunDurationSeconds: expected 60..21600");
      add(errors, integerInRange(input.budgets.maxOutputBytes, 1024, 10485760),
        "contract.budgets.maxOutputBytes: expected 1024..10485760");
      add(errors, integerInRange(input.budgets.maxConcurrentAgents, 1, 5),
        "contract.budgets.maxConcurrentAgents: expected 1..5");
      add(errors, integerInRange(input.budgets.maxProviderRequests, 0, 1000),
        "contract.budgets.maxProviderRequests: expected 0..1000");
      add(errors, integerInRange(input.budgets.maxProviderTokens, 0, 500000),
        "contract.budgets.maxProviderTokens: expected 0..500000");
      if (isPlainObject(input.roleAssignments)) {
        const enabledCount = ROLE_NAMES.filter((name) =>
          input.roleAssignments[name]?.enabled === true
        ).length;
        add(errors, integerInRange(input.budgets.maxConcurrentAgents, 1, enabledCount),
          "contract.budgets.maxConcurrentAgents: cannot exceed enabled role count");
      }
    }
  } catch {
    errors.push("contract: input could not be inspected safely");
  }

  return Object.freeze({
    valid: errors.length === 0,
    errors: Object.freeze([...errors])
  });
}

export function assertValidTaskContract(input) {
  const result = validateTaskContract(input);
  if (!result.valid) {
    throw new TypeError("INVALID_TASK_CONTRACT: " + result.errors.join("; "));
  }
  return input;
}

/**
 * Maximum UTF-8 size accepted by the raw Task Contract JSON boundary.
 * This bounds parsing and hashing work before schema validation.
 */
export const MAX_TASK_CONTRACT_JSON_BYTES = 32768;

function parseValidatedTaskContractJson(jsonText) {
  if (typeof jsonText !== "string") {
    throw new TypeError("INVALID_TASK_CONTRACT_JSON: expected a JSON string");
  }
  if (jsonText.length === 0 || jsonText.length > MAX_TASK_CONTRACT_JSON_BYTES) {
    throw new RangeError("INVALID_TASK_CONTRACT_JSON: payload exceeds the 32768-byte limit");
  }

  const encoded = new TextEncoder().encode(jsonText);
  if (encoded.byteLength > MAX_TASK_CONTRACT_JSON_BYTES) {
    throw new RangeError("INVALID_TASK_CONTRACT_JSON: payload exceeds the 32768-byte limit");
  }

  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new SyntaxError("INVALID_TASK_CONTRACT_JSON: malformed JSON");
  }

  return assertValidTaskContract(parsed);
}

/**
 * Produces a deterministic JSON representation for an already schema-valid
 * contract. Object keys use JavaScript's deterministic UTF-16 lexical sort;
 * arrays retain their original order; primitive encoding uses JSON.stringify.
 *
 * The function is intentionally fed only JSON.parse output, so getters,
 * prototypes, cycles, sparse arrays and non-JSON values cannot enter this
 * canonicalization boundary.
 */
function canonicalizeJsonValue(value) {
  if (value === null || typeof value === "boolean" || typeof value === "string") {
    return JSON.stringify(value);
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new TypeError("INVALID_TASK_CONTRACT_JSON: non-finite number");
    }
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return "[" + value.map(canonicalizeJsonValue).join(",") + "]";
  }
  if (isPlainObject(value)) {
    const keys = Object.keys(value).sort();
    return "{" + keys.map((key) =>
      JSON.stringify(key) + ":" + canonicalizeJsonValue(value[key])
    ).join(",") + "}";
  }
  throw new TypeError("INVALID_TASK_CONTRACT_JSON: unsupported JSON value");
}

/**
 * Parses, size-bounds and validates raw contract JSON, then returns its
 * deterministic canonical JSON representation.
 */
export function canonicalizeTaskContractJson(jsonText) {
  return canonicalizeJsonValue(parseValidatedTaskContractJson(jsonText));
}

/**
 * Computes SHA-256 over the canonical, schema-valid Task Contract JSON.
 * The result is a lowercase "sha256:<hex>" identifier.
 */
export async function digestTaskContractJson(jsonText) {
  const canonical = canonicalizeTaskContractJson(jsonText);
  const subtle = globalThis.crypto?.subtle;
  if (!subtle || typeof subtle.digest !== "function") {
    throw new Error("TASK_CONTRACT_DIGEST_UNAVAILABLE: Web Crypto SHA-256 is required");
  }

  const digest = await subtle.digest("SHA-256", new TextEncoder().encode(canonical));
  const hex = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
  return "sha256:" + hex;
}

/**
 * Verifies a previously recorded SHA-256 digest against the current canonical
 * contract JSON. This is a digest comparison, not a signature or authorization.
 */
export async function verifyTaskContractDigest(jsonText, expectedDigest) {
  if (typeof expectedDigest !== "string" || !/^sha256:[a-f0-9]{64}$/.test(expectedDigest)) {
    return false;
  }
  return (await digestTaskContractJson(jsonText)) === expectedDigest;
}
