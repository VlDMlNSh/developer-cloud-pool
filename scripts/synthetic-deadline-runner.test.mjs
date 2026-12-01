import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { runSyntheticChildUntilDeadline } from "./synthetic-deadline-runner.mjs";

function clockNow() {
  return Date.now();
}

function deadlineAfter(ms) {
  return new Date(Date.now() + ms).toISOString();
}

function assertCode(code) {
  return (error) => error?.code === code;
}

test("starts a benign child within an absolute deadline and returns bounded evidence", async () => {
  const result = await runSyntheticChildUntilDeadline(
    [process.execPath, "-e", "process.stdout.write('synthetic-ok')"],
    deadlineAfter(3000),
    { trustedNow: clockNow }
  );
  assert.equal(result.status, "SUCCEEDED");
  assert.equal(result.exitCode, 0);
  assert.equal(result.stdout, "synthetic-ok");
  assert.ok(result.timeoutBudgetMs > 0 && result.timeoutBudgetMs <= 3000);
  assert.equal(Object.isFrozen(result), true);
});

test("rejects work already expired before spawn", async () => {
  const expired = new Date(Date.now() - 1000).toISOString();
  await assert.rejects(
    runSyntheticChildUntilDeadline(
      ["/this-command-must-never-be-spawned"],
      expired,
      { trustedNow: clockNow }
    ),
    assertCode("EXECUTION_DEADLINE_EXPIRED_BEFORE_START")
  );
});

test("deducts elapsed spawn time and refuses a deadline crossed during startup", async () => {
  const expires = deadlineAfter(1000);
  const expiryMs = Date.parse(expires);
  const samples = [expiryMs - 1, expiryMs];
  await assert.rejects(
    runSyntheticChildUntilDeadline(
      [process.execPath, "-e", "setTimeout(() => {}, 5000)"],
      expires,
      { trustedNow: () => samples.shift() }
    ),
    (error) => error?.code === "EXECUTION_DEADLINE_EXPIRED_DURING_START" ||
      error?.code === "TRUSTED_CLOCK_INVALID"
  );
});

test("terminates a running child when the absolute deadline expires", async () => {
  await assert.rejects(
    runSyntheticChildUntilDeadline(
      [process.execPath, "-e", "setTimeout(() => {}, 5000)"],
      deadlineAfter(180),
      { trustedNow: clockNow, killGraceMs: 50 }
    ),
    assertCode("EXECUTION_DEADLINE_EXCEEDED")
  );
});

test("deadline termination kills a SIGTERM-resistant descendant in the same process group", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "cloud-pool-deadline-"));
  const marker = path.join(root, "descendant-survived.txt");
  try {
    const descendant = [
      'process.on("SIGTERM", () => {});',
      'setTimeout(() => require("node:fs").writeFileSync(' + JSON.stringify(marker) + ', "survived"), 1800);'
    ].join("");
    const parent = [
      'const { spawn } = require("node:child_process");',
      'const child = spawn(process.execPath, ["-e", ' + JSON.stringify(descendant) + '], { stdio: "ignore" });',
      'setTimeout(() => {}, 5000);'
    ].join("");
    await assert.rejects(
      runSyntheticChildUntilDeadline(
        [process.execPath, "-e", parent],
        deadlineAfter(650),
        { trustedNow: clockNow, killGraceMs: 50 }
      ),
      assertCode("EXECUTION_DEADLINE_EXCEEDED")
    );
    await new Promise((resolve) => setTimeout(resolve, 1400));
    assert.equal(fs.existsSync(marker), false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("fails closed on malformed deadline, clock, output budget and command arguments", async () => {
  const validDeadline = deadlineAfter(1000);
  assert.throws(
    () => runSyntheticChildUntilDeadline(["true"], "not-a-date", { trustedNow: clockNow }),
    assertCode("EXECUTION_DEADLINE_INVALID")
  );
  assert.throws(
    () => runSyntheticChildUntilDeadline(["true"], validDeadline, {}),
    assertCode("TRUSTED_CLOCK_REQUIRED")
  );
  assert.throws(
    () => runSyntheticChildUntilDeadline(["true"], validDeadline, { trustedNow: () => NaN }),
    assertCode("TRUSTED_CLOCK_INVALID")
  );
  assert.throws(
    () => runSyntheticChildUntilDeadline(["true"], validDeadline, { trustedNow: clockNow, maxOutputBytes: 0 }),
    assertCode("OUTPUT_LIMIT_INVALID")
  );
  assert.throws(
    () => runSyntheticChildUntilDeadline(["true"], validDeadline, { trustedNow: clockNow, killGraceMs: 1 }),
    assertCode("KILL_GRACE_INVALID")
  );
  assert.throws(
    () => runSyntheticChildUntilDeadline("true", validDeadline, { trustedNow: clockNow }),
    assertCode("CHILD_ARGUMENTS_INVALID")
  );
});

test("bounds stdout and stderr together and kills an over-producing child", async () => {
  await assert.rejects(
    runSyntheticChildUntilDeadline(
      [process.execPath, "-e", "process.stdout.write('x'.repeat(8192)); setTimeout(() => {}, 5000)"],
      deadlineAfter(3000),
      { trustedNow: clockNow, maxOutputBytes: 1024, killGraceMs: 50 }
    ),
    assertCode("CHILD_OUTPUT_TOO_LARGE")
  );
});
