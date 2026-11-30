import assert from "node:assert/strict";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { collectSandboxCapabilities, parseSeccompStatus } from "./probe-sandbox-capabilities.mjs";

test("seccomp status parser handles present and absent kernel fields", () => {
  assert.deepEqual(parseSeccompStatus("Name:\ttest\nSeccomp:\t2\nSeccomp_filters:\t3\n"), { mode: 2, filters: 3 });
  assert.deepEqual(parseSeccompStatus("Name:\ttest\n"), { mode: null, filters: null });
});

test("capability report distinguishes missing facilities without authorizing execution", () => {
  const report = collectSandboxCapabilities({
    readFile: (path) => {
      if (path === "/proc/self/status") return "Seccomp:\t0\nSeccomp_filters:\t0\n";
      if (path === "/sys/fs/cgroup/cgroup.controllers") return "cpu memory pids";
      throw new Error("missing");
    },
    exists: () => false,
    probe: () => ({ available: false, detail: "synthetic unavailable" })
  });
  assert.equal(report.userNamespace.available, false);
  assert.equal(report.networkNamespace.available, false);
  assert.equal(report.bubblewrapPresent, false);
  assert.equal(report.cgroupV2, true);
  assert.equal(report.seccomp.mode, 0);
  assert.equal(report.untrustedCodeExecuted, false);
  assert.equal(report.secretsAccessed, false);
  assert.match(report.egressDenyTest, /^NOT_RUN:/);
});

test("importing the capability probe does not execute host capability checks", () => {
  const output = execFileSync(process.execPath, [
    "--input-type=module",
    "-e",
    'import "./scripts/probe-sandbox-capabilities.mjs"'
  ], { encoding: "utf8" });
  assert.equal(output, "");
});
