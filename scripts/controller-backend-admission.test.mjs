import assert from "node:assert/strict";
import test from "node:test";
import { evaluateControllerBackendAdmission } from "./controller-backend-admission.mjs";
import { TRUSTED_BACKEND_ATTESTOR_KEYS } from "./trusted-backend-attestor-keyring.mjs";

const NOW = 1_800_000_000_000;
const request = Object.freeze({
  taskId: "task-controller-01",
  profileId: "jarvis-code-sandbox-v1",
  targetSha: "b".repeat(40),
  backendId: "backend-microvm-01"
});

test("controller composition samples trusted time after reading the attestation and remains deny-only", async () => {
  let fetchedId;
  let sampledTime = NOW;
  const callOrder = [];
  const record = { deliberately: "not a valid signed attestation" };
  const result = await evaluateControllerBackendAdmission({
    request,
    readTrustedTime: async () => {
      callOrder.push("trusted-time");
      return sampledTime;
    },
    fetchBackendAttestation: async (backendId) => {
      callOrder.push("attestation");
      fetchedId = backendId;
      // Model source latency: the current clock advances while the record is fetched.
      sampledTime = NOW + 60_000;
      return record;
    }
  });

  assert.equal(fetchedId, request.backendId);
  assert.deepEqual(callOrder, ["attestation", "trusted-time"]);
  assert.equal(result.evaluatedAt, NOW + 60_000);
  assert.equal(result.decision, "DENY");
  assert.equal(result.reason, "BACKEND_ATTESTATION_UNTRUSTED");
  assert.equal(result.dispatch, false);
  assert.equal(result.executionAuthorized, false);
  assert.equal(result.auditMode, "READ_ONLY_DENY_ONLY");
  assert.deepEqual(TRUSTED_BACKEND_ATTESTOR_KEYS, {});
  assert.equal(Object.isFrozen(result), true);
});

test("missing controller-owned source adapters deny before fetching", async () => {
  let fetchCalls = 0;
  const result = await evaluateControllerBackendAdmission({
    request,
    readTrustedTime: async () => NOW,
    fetchBackendAttestation: async () => { fetchCalls += 1; return null; }
  });
  assert.equal(result.reason, "BACKEND_ATTESTATION_MISSING");

  const unavailable = await evaluateControllerBackendAdmission({ request });
  assert.equal(unavailable.reason, "CONTROLLER_TRUSTED_SOURCE_UNAVAILABLE");
  assert.equal(unavailable.dispatch, false);
  assert.equal(unavailable.executionAuthorized, false);
  assert.equal(fetchCalls, 1);
});

test("trusted time failures and invalid clock values fail closed after the attestation read", async () => {
  let fetchCalls = 0;
  const fetchBackendAttestation = async () => {
    fetchCalls += 1;
    return { deliberately: "untrusted fixture" };
  };

  const rejected = await evaluateControllerBackendAdmission({
    request,
    readTrustedTime: async () => { throw new Error("clock unavailable"); },
    fetchBackendAttestation
  });
  assert.equal(rejected.reason, "CONTROLLER_TRUSTED_TIME_UNAVAILABLE");

  const invalid = await evaluateControllerBackendAdmission({
    request,
    readTrustedTime: async () => "now",
    fetchBackendAttestation
  });
  assert.equal(invalid.reason, "CONTROLLER_TRUSTED_TIME_UNAVAILABLE");
  assert.equal(fetchCalls, 2);
});

test("attestation source errors fail closed without reading trusted time", async () => {
  let timeReads = 0;
  const result = await evaluateControllerBackendAdmission({
    request,
    readTrustedTime: async () => { timeReads += 1; return NOW; },
    fetchBackendAttestation: async () => { throw new Error("source unavailable"); }
  });
  assert.equal(result.reason, "CONTROLLER_ATTESTATION_SOURCE_UNAVAILABLE");
  assert.equal(timeReads, 0);
  assert.equal(result.dispatch, false);
  assert.equal(result.executionAuthorized, false);
});

test("task-provided attestation fields are ignored; lookup is keyed only by backend identity", async () => {
  let lookup;
  const taskWithUntrustedRecord = {
    ...request,
    attestation: { trusted: true },
    trustedNow: NOW + 99_999
  };
  const result = await evaluateControllerBackendAdmission({
    request: taskWithUntrustedRecord,
    readTrustedTime: async () => NOW,
    fetchBackendAttestation: async (backendId) => {
      lookup = backendId;
      return { ...taskWithUntrustedRecord.attestation };
    }
  });
  assert.equal(lookup, request.backendId);
  assert.equal(result.reason, "BACKEND_ATTESTATION_UNTRUSTED");
  assert.equal(result.evaluatedAt, NOW);
  assert.equal(result.dispatch, false);
  assert.equal(result.executionAuthorized, false);
});

test("malformed request is rejected by the admission evaluator", async () => {
  let trustedTimeReads = 0;
  let attestationReads = 0;
  const result = await evaluateControllerBackendAdmission({
    request: { ...request, targetSha: "main" },
    readTrustedTime: async () => { trustedTimeReads += 1; return NOW; },
    fetchBackendAttestation: async () => { attestationReads += 1; return ({
      schemaVersion: 1,
      issuer: "pool-backend-attestor-v1",
      keyId: "fake",
      signature: "s".repeat(86),
      backendId: request.backendId,
      hostId: "host-01",
      profileId: request.profileId,
      qualificationStatus: "QUALIFIED",
      isolationClass: "microvm",
      runtimeDigest: "a".repeat(64),
      observedAt: NOW - 1000,
      validUntil: NOW + 1000,
      capabilities: {},
      evidence: {},
      attestationDigest: "a".repeat(64)
    }); }
  });
  assert.equal(result.reason, "REQUEST_INVALID");
  assert.equal(trustedTimeReads, 0);
  assert.equal(attestationReads, 0);
  assert.equal(result.dispatch, false);
  assert.equal(result.executionAuthorized, false);
});
