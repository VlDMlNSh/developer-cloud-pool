import test from "node:test";
import assert from "node:assert/strict";
import { app } from "../src/index.js";

function makeD1(row, error = null) {
  return {
    prepare(sql) {
      assert.match(sql, /SELECT stage, pool_status, active_runners, updated_at, source_sha/);
      return {
        bind(id) {
          assert.equal(id, "primary");
          return {
            async first() {
              if (error) throw error;
              return row;
            }
          };
        }
      };
    }
  };
}

test("health reports the real scope of the read-only preview when no D1 binding is configured", async () => {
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
  assert.equal(body.database_status, "not_configured");
  assert.equal(body.owner_authentication, false);
  assert.equal(body.provider_execution, false);
  assert.equal(body.dispatch_enabled, false);
  assert.equal(body.capabilities.task_admission, false);
  assert.equal(body.capabilities.executor_dispatch, false);
  assert.equal(body.capabilities.credential_access, false);
  assert.equal(body.capabilities.production_mutations, false);
});

test("health reads persisted runtime state from the configured D1 binding", async () => {
  const db = makeD1({
    stage: "preview",
    pool_status: "not_running",
    active_runners: 0,
    updated_at: 1796588119,
    source_sha: "648d233bf542492c04f57d52773f2ee1b914b1c5"
  });
  const response = await app.request("/api/v1/health", {}, { POOL_DB: db });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.configured_database, true);
  assert.equal(body.database_status, "connected");
  assert.equal(body.stage, "preview");
  assert.equal(body.pool_status, "not_running");
  assert.equal(body.active_runners, 0);
  assert.equal(body.state_updated_at, 1796588119);
  assert.equal(body.source_sha, "648d233bf542492c04f57d52773f2ee1b914b1c5");
  assert.equal(body.dispatch_enabled, false);
  assert.equal(body.capabilities.executor_dispatch, false);
});

test("health does not expose D1 errors and stays fail-closed when storage is unavailable", async () => {
  const db = makeD1(null, new Error("sensitive database endpoint detail"));
  const response = await app.request("/api/v1/health", {}, { POOL_DB: db });
  assert.equal(response.status, 200);
  const raw = await response.text();
  assert.equal(raw.includes("sensitive database endpoint detail"), false);
  const body = JSON.parse(raw);
  assert.equal(body.configured_database, true);
  assert.equal(body.database_status, "unavailable");
  assert.equal(body.service_status, "degraded");
  assert.equal(body.pool_status, "not_running");
  assert.equal(body.active_runners, 0);
  assert.equal(body.dispatch_enabled, false);
  assert.equal(body.capabilities.task_admission, false);
  assert.equal(body.capabilities.executor_dispatch, false);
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
