import { describe, expect, it } from "vitest";
import { assertValidTaskContract, validateTaskContract, canonicalizeTaskContractJson, digestTaskContractJson, verifyTaskContractDigest, MAX_TASK_CONTRACT_JSON_BYTES } from "../src/task-contract.mjs";

const SHA = "a".repeat(40);
const PATCH_SHA = "b".repeat(40);

function validContract(overrides = {}) {
  const base = {
    schemaVersion: 1,
    runId: "CDP-2026-406",
    taskId: "CLOUD-406",
    repository: "VlDMlNSh/developer-cloud-pool",
    targetSha: SHA,
    sourceEvent: {
      issueNumber: 96,
      commentId: "7012345678",
      authorId: 157891068,
      authorAssociation: "OWNER",
      eventName: "issue_comment.created",
      commentBody: "/next"
    },
    scope: {
      objective: "Validate a bounded orchestration task contract without dispatch.",
      nonGoals: ["No provider calls", "No runner dispatch", "No production mutation"],
      allowedPaths: ["proofs/d1-ledger/**", "docs/contracts/**"],
      deniedPaths: ["**/.github/workflows/**", "**/.env*"]
    },
    implementationOwner: "claude-code",
    roleAssignments: {
      "gemini-cli": {
        enabled: true, required: true, role: "research",
        mode: "read-only", outputPath: "evidence/research.md"
      },
      "claude-code": {
        enabled: true, required: true, role: "implementation",
        mode: "isolated-write", outputPath: "evidence/implementation.md"
      },
      aider: {
        enabled: false, required: false, role: "patch",
        mode: "isolated-write", outputPath: "evidence/patch.md"
      },
      openhands: {
        enabled: true, required: true, role: "testing",
        mode: "read-only-source", outputPath: "evidence/test-report.json"
      },
      goose: {
        enabled: true, required: true, role: "audit",
        mode: "read-only", outputPath: "evidence/security-report.json"
      }
    },
    patchTask: {
      enabled: false,
      explicitlyApproved: false,
      taskId: null,
      baseSha: null
    },
    writePolicy: {
      oneWriterPerTask: true,
      sharedWritableWorktree: false,
      maxActiveWriters: 1,
      mergeAllowed: false,
      deployAllowed: false,
      secretAdminAllowed: false,
      permissionChangesAllowed: false,
      siblingDispatchAllowed: false,
      productionMutationAllowed: false
    },
    verification: {
      exactHeadCiRequired: true,
      independentQaRequired: true,
      independentSecurityAuditRequired: true,
      provenanceRequired: true,
      missingEvidence: "NOT_VERIFIED"
    },
    budgets: {
      maxRunDurationSeconds: 1800,
      maxOutputBytes: 1048576,
      maxConcurrentAgents: 4,
      maxProviderRequests: 100,
      maxProviderTokens: 50000
    }
  };

  const roleAssignments = { ...base.roleAssignments };
  for (const [name, assignment] of Object.entries(overrides.roleAssignments || {})) {
    roleAssignments[name] = { ...(base.roleAssignments[name] || {}), ...assignment };
  }

  return {
    ...base,
    ...overrides,
    sourceEvent: { ...base.sourceEvent, ...(overrides.sourceEvent || {}) },
    scope: { ...base.scope, ...(overrides.scope || {}) },
    roleAssignments,
    patchTask: { ...base.patchTask, ...(overrides.patchTask || {}) },
    writePolicy: { ...base.writePolicy, ...(overrides.writePolicy || {}) },
    verification: { ...base.verification, ...(overrides.verification || {}) },
    budgets: { ...base.budgets, ...(overrides.budgets || {}) }
  };
}

function expectInvalid(input, expectedFragment) {
  const result = validateTaskContract(input);
  expect(result.valid).toBe(false);
  expect(result.errors.join("\n")).toContain(expectedFragment);
}

describe("Cloud Pool immutable Task Contract v1", () => {
  it("accepts the five-profile contract with one Claude implementation owner", () => {
    const input = validContract();
    expect(validateTaskContract(input)).toEqual({ valid: true, errors: [] });
    expect(assertValidTaskContract(input)).toBe(input);
  });

  it("rejects a contract for any repository other than the Cloud Pool", () => {
    expectInvalid(validContract({ repository: "someone/other-repository" }), "repository identity");
  });

  it("does not mutate the caller's contract while validating", () => {
    const input = validContract();
    const before = structuredClone(input);
    validateTaskContract(input);
    expect(input).toEqual(before);
  });

  it("rejects unknown top-level fields, including credential material", () => {
    const input = validContract();
    input.providerApiKey = "must-never-be-stored";
    expectInvalid(input, "unknown field providerApiKey");
  });

  it("rejects credential or token fields inside role assignments", () => {
    const input = validContract();
    input.roleAssignments["gemini-cli"].apiToken = "must-never-be-stored";
    expectInvalid(input, "unknown field apiToken");
  });

  it.each([
    [{ targetSha: "not-a-sha" }, "targetSha"],
    [{ implementationOwner: "aider" }, "implementationOwner"],
    [{ sourceEvent: { commentBody: "prefix /next" } }, "commentBody"],
    [{ sourceEvent: { authorId: 42 } }, "authorId"],
    [{ sourceEvent: { issueNumber: 94 } }, "issueNumber"],
    [{ verification: { exactHeadCiRequired: false } }, "exactHeadCiRequired"],
    [{ writePolicy: { maxActiveWriters: 2 } }, "maxActiveWriters"],
    [{ writePolicy: { mergeAllowed: true } }, "mergeAllowed"]
  ])("rejects untrusted provenance or weakened authority policy", (patch, expected) => {
    expectInvalid(validContract(patch), expected);
  });

  it("rejects unsafe path traversal and absolute path patterns", () => {
    expectInvalid(validContract({
      scope: { allowedPaths: ["proofs/../secrets/**"] }
    }), "allowedPaths");
    expectInvalid(validContract({
      scope: { deniedPaths: ["/tmp/**"] }
    }), "deniedPaths");
    expectInvalid(validContract({
      scope: { allowedPaths: ["proofs\\secrets/**"] }
    }), "allowedPaths");
  });

  it("rejects duplicate output artifact paths", () => {
    expectInvalid(validContract({
      roleAssignments: {
        goose: { outputPath: "evidence/research.md" }
      }
    }), "output paths must be unique");
  });

  it("requires independent QA and security audit roles", () => {
    expectInvalid(validContract({
      roleAssignments: {
        openhands: { enabled: false, required: false }
      }
    }), "research, QA and audit gates must be enabled and required");
    expectInvalid(validContract({
      roleAssignments: {
        goose: { enabled: false, required: false }
      }
    }), "research, QA and audit gates must be enabled and required");
  });

  it("keeps Aider disabled unless a distinct explicitly approved patch task exists", () => {
    expect(validateTaskContract(validContract()).valid).toBe(true);
    const enabled = validContract({
      roleAssignments: { aider: { enabled: true, required: true } },
      patchTask: {
        enabled: true,
        explicitlyApproved: true,
        taskId: "CLOUD-PATCH-406",
        baseSha: PATCH_SHA
      },
      budgets: { maxConcurrentAgents: 5 }
    });
    expect(validateTaskContract(enabled).valid).toBe(true);

    const automatic = validContract({
      roleAssignments: { aider: { enabled: true, required: true } },
      patchTask: {
        enabled: true,
        explicitlyApproved: false,
        taskId: "CLOUD-PATCH-406",
        baseSha: PATCH_SHA
      },
      budgets: { maxConcurrentAgents: 5 }
    });
    expectInvalid(automatic, "explicit patch-task approval");
  });

  it("rejects a patch task whose Aider role is not isolated or whose base SHA is invalid", () => {
    const input = validContract({
      roleAssignments: { aider: { enabled: true, required: true } },
      patchTask: {
        enabled: true,
        explicitlyApproved: true,
        taskId: "CLOUD-PATCH-406",
        baseSha: "bad"
      },
      budgets: { maxConcurrentAgents: 5 }
    });
    expectInvalid(input, "baseSha");
  });

  it("rejects duplicated run/task identity and malformed budgets", () => {
    expectInvalid(validContract({ taskId: "CDP-2026-406" }), "must differ");
    expectInvalid(validContract({
      budgets: { maxRunDurationSeconds: 0 }
    }), "maxRunDurationSeconds");
    expectInvalid(validContract({
      budgets: { maxConcurrentAgents: 5 }
    }), "cannot exceed enabled role count");
  });

  it("rejects unknown profile assignments instead of silently granting them", () => {
    const input = validContract();
    input.roleAssignments["shell-agent"] = {
      enabled: true, required: true, role: "implementation",
      mode: "isolated-write", outputPath: "evidence/shell.md"
    };
    expectInvalid(input, "unknown field shell-agent");
  });

  it("rejects non-plain objects rather than evaluating inherited properties", () => {
    const input = Object.create({ implementationOwner: "aider" });
    Object.assign(input, validContract());
    expect(validateTaskContract(input).valid).toBe(false);
  });

  it("assertion helper fails with a stable error prefix", () => {
    expect(() => assertValidTaskContract(validContract({ targetSha: "bad" })))
      .toThrow("INVALID_TASK_CONTRACT");
  });

  function reverseObjectKeys(value) {
    if (Array.isArray(value)) return value.map(reverseObjectKeys);
    if (value !== null && typeof value === "object") {
      return Object.fromEntries(
        Object.keys(value).reverse().map((key) => [key, reverseObjectKeys(value[key])])
      );
    }
    return value;
  }

  it("canonicalizes equivalent contracts independently of object key insertion order", async () => {
    const first = JSON.stringify(validContract());
    const second = JSON.stringify(reverseObjectKeys(validContract()));

    expect(canonicalizeTaskContractJson(first)).toBe(canonicalizeTaskContractJson(second));
    expect(await digestTaskContractJson(first)).toBe(await digestTaskContractJson(second));
  });

  it("changes the SHA-256 digest when validated contract content changes", async () => {
    const original = JSON.stringify(validContract());
    const changed = JSON.stringify(validContract({
      scope: { objective: "Validate a changed bounded contract digest without dispatch." }
    }));

    const digest = await digestTaskContractJson(original);
    const changedDigest = await digestTaskContractJson(changed);
    expect(digest).toMatch(/^sha256:[a-f0-9]{64}$/);
    expect(changedDigest).not.toBe(digest);
  });

  it("preserves array order in canonical contract JSON", () => {
    const first = JSON.stringify(validContract());
    const reversed = validContract();
    reversed.scope.nonGoals.reverse();

    expect(canonicalizeTaskContractJson(first))
      .not.toBe(canonicalizeTaskContractJson(JSON.stringify(reversed)));
  });

  it("rejects malformed, oversized and schema-invalid JSON before canonicalization", () => {
    expect(() => canonicalizeTaskContractJson('{"schemaVersion":1,'))
      .toThrow("INVALID_TASK_CONTRACT_JSON: malformed JSON");

    const validJson = JSON.stringify(validContract());
    const oversized = validJson + " ".repeat(MAX_TASK_CONTRACT_JSON_BYTES - validJson.length + 1);
    expect(() => canonicalizeTaskContractJson(oversized))
      .toThrow("32768-byte limit");

    it("rejects UTF-8 byte overflow even when JavaScript string length is below the limit", () => {
      const multibyte = JSON.stringify({
        ...validContract(),
        padding: "🙂".repeat(9000)
      });
      expect(multibyte.length).toBeLessThan(MAX_TASK_CONTRACT_JSON_BYTES);
      expect(new TextEncoder().encode(multibyte).byteLength).toBeGreaterThan(MAX_TASK_CONTRACT_JSON_BYTES);
      expect(() => canonicalizeTaskContractJson(multibyte)).toThrow("32768-byte limit");
    });

    const invalid = validContract();
    invalid.providerApiKey = "must-not-leak";
    expect(() => canonicalizeTaskContractJson(JSON.stringify(invalid)))
      .toThrow("INVALID_TASK_CONTRACT:");
  });

  it("does not echo credential values when rejecting unknown contract fields", () => {
    const invalid = validContract();
    invalid.providerApiKey = "sensitive-test-sentinel";
    let message = "";
    try {
      canonicalizeTaskContractJson(JSON.stringify(invalid));
    } catch (error) {
      message = String(error);
    }
    expect(message).toContain("providerApiKey");
    expect(message).not.toContain("sensitive-test-sentinel");
  });

  it("verifies the expected digest and rejects a different or malformed digest", async () => {
    const input = JSON.stringify(validContract());
    const digest = await digestTaskContractJson(input);

    expect(await verifyTaskContractDigest(input, digest)).toBe(true);
    expect(await verifyTaskContractDigest(input, "sha256:" + "0".repeat(64))).toBe(false);
    expect(await verifyTaskContractDigest(input, "not-a-digest")).toBe(false);
  });

});
