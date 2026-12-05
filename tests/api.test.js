import test from "node:test";
import assert from "node:assert/strict";
import { app } from "../src/index.js";
test("health reports the real scope of the read-only preview", async () => {
  const response = await app.request("/api/v1/health");
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  const body = await response.json();
  assert.equal(body.service, "developer-cloud-pool-observer");
  assert.equal(body.service_status, "ok");
  assert.equal(body.stage, "preview");
  assert.equal(body.pool_status, "not_running");
  assert.equal(body.active_runners, 0);
  assert.equal(body.configured_database, false);
  assert.equal(body.owner_authentication, false);
  assert.equal(body.provider_execution, false);
  assert.equal(body.dispatch_enabled, false);
  assert.equal(body.capabilities.task_admission, false);
  assert.equal(body.capabilities.executor_dispatch, false);
  assert.equal(body.capabilities.credential_access, false);
  assert.equal(body.capabilities.production_mutations, false);
});
test("mutating API methods are rejected", async () => {
  for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
    const response = await app.request("/api/v1/tasks", { method });
    assert.equal(response.status, 405);
    assert.equal(response.headers.get("allow"), "GET, HEAD");
  }
});
test("unknown API paths return no data", async () => {
  const response = await app.request("/api/v1/unknown");
  assert.equal(response.status, 404);
});