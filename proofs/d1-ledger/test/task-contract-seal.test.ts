import { describe, expect, it } from "vitest";
import {
  canonicalizeTaskContractJson,
  sealTaskContract,
  TASK_CONTRACT_MAX_JSON_BYTES,
  verifyTaskContractSeal
} from "../src/task-contract-seal.mjs";

const SHA = "a".repeat(40);

function validContract() {
  return {
    schemaVersion: 1,
    runId: "CDP-2026-408",
    taskId: "CLOUD-408",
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
      objective: "Verify canonical Task Contract serialization and digest integrity.",
      nonGoals: ["No provider calls", "No dispatch", "No production mutation"],
      allowedPaths: ["proofs/d1-ledger/**"],
      deniedPaths: ["**/.github/workflows/**"]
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
      enabled: false, explicitlyApproved: false, taskId: null, baseSha: null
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
}

function reverseKeys(value) {
  if (Array.isArray(value)) return value.map(reverseKeys);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value).reverse().map((key) => [key, reverseKeys(value[key])])
    );
  }
  return value;
}

describe("Cloud Pool Task Contract canonical seal v1", () => {
  it("produces the same canonical JSON and digest regardless of object key order", async () => {
    const contract = validContract();
    const first = await sealTaskContract(JSON.stringify(contract));
    const second = await sealTaskContract(JSON.stringify(reverseKeys(contract)));
    expect(second.canonicalJson).toBe(first.canonicalJson);
    expect(second.digest).toBe(first.digest);
  });

  it("normalizes insignificant JSON whitespace", async () => {
    const compact = await sealTaskContract(JSON.stringify(validContract()));
    const pretty = await sealTaskContract(JSON.stringify(validContract(), null, 2));
    expect(pretty.canonicalJson).toBe(compact.canonicalJson);
    expect(pretty.digest).toBe(compact.digest);
  });

  it("verifies the exact canonical content and returns a read-only decision", async () => {
    const source = JSON.stringify(validContract());
    const seal = await sealTaskContract(source);
    await expect(verifyTaskContractSeal(source, seal.digest)).resolves.toMatchObject({
      decision: "VERIFIED",
      schema: "cloud-pool.development-task-contract-seal",
      version: 1,
      digest: seal.digest,
      canonicalJson: seal.canonicalJson
    });
  });

  it("rejects content changed after the digest was created", async () => {
    const original = JSON.stringify(validContract());
    const seal = await sealTaskContract(original);
    const changed = validContract();
    changed.scope.objective += " changed";
    await expect(verifyTaskContractSeal(JSON.stringify(changed), seal.digest))
      .rejects.toThrow("TASK_CONTRACT_DIGEST_MISMATCH");
  });

  it("rejects malformed JSON", async () => {
    await expect(sealTaskContract("{")).rejects.toThrow("TASK_CONTRACT_JSON_INVALID");
  });

  it("rejects duplicate JSON keys, including escaped duplicate spellings", async () => {
    const source = JSON.stringify(validContract()).replace(
      '"schemaVersion":1',
      '"schemaVersion":1,"schema\\u0056ersion":1'
    );
    await expect(sealTaskContract(source))
      .rejects.toThrow("TASK_CONTRACT_DUPLICATE_JSON_KEY");
  });

  it("rejects unknown properties rather than sealing them", async () => {
    const contract = validContract();
    contract.providerApiKey = "must-never-be-stored";
    await expect(sealTaskContract(JSON.stringify(contract)))
      .rejects.toThrow("TASK_CONTRACT_SCHEMA_INVALID");
  });

  it("rejects inputs larger than the fixed UTF-8 byte limit", async () => {
    const source = JSON.stringify(validContract());
    const oversized = source + " ".repeat(TASK_CONTRACT_MAX_JSON_BYTES);
    expect(() => canonicalizeTaskContractJson(oversized))
      .toThrow("TASK_CONTRACT_JSON_TOO_LARGE");
  });

  it("rejects unpaired Unicode surrogates before UTF-8 hashing", async () => {
    const source = JSON.stringify(validContract()).replace(
      "Verify canonical Task Contract serialization and digest integrity.",
      "Verify canonical Task Contract " + String.fromCharCode(0xd800) + " integrity."
    );
    await expect(sealTaskContract(source))
      .rejects.toThrow("TASK_CONTRACT_UNICODE_INVALID");
  });

  it("accepts integer-valued decimal JSON number lexemes", async () => {
    let source = JSON.stringify(validContract());
    expect(source).toContain('"schemaVersion":1,');
    expect(source).toContain('"maxRunDurationSeconds":1800,');
    source = source
      .replace('"schemaVersion":1,', '"schemaVersion":1.0,')
      .replace('"maxRunDurationSeconds":1800,', '"maxRunDurationSeconds":1800.0,');

    await expect(sealTaskContract(source)).resolves.toMatchObject({
      schema: "cloud-pool.development-task-contract-seal",
      version: 1
    });
  });

  it("passes valid non-integral number syntax to schema validation", async () => {
    const source = JSON.stringify(validContract())
      .replace('"maxRunDurationSeconds":1800,', '"maxRunDurationSeconds":1800.5,');

    await expect(sealTaskContract(source)).rejects.toMatchObject({
      code: "TASK_CONTRACT_SCHEMA_INVALID"
    });
  });

  it("rejects malformed or non-SHA-256 digest values", async () => {
    await expect(verifyTaskContractSeal(JSON.stringify(validContract()), "not-a-digest"))
      .rejects.toThrow("TASK_CONTRACT_DIGEST_INVALID");
  });
});
