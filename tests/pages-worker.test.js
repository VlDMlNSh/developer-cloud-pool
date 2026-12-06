import test from "node:test";
import assert from "node:assert/strict";
import worker from "../cloudflare/pages/_worker.js";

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

const request = (path, method = "GET") =>
  new Request(`https://pool.example${path}`, { method });

test("Pages Worker health reads the preview D1 runtime row", async () => {
  const env = {
    POOL_DB: makeD1({
      stage: "preview",
      pool_status: "not_running",
      active_runners: 0,
      updated_at: 1796588119,
      source_sha: "648d233bf542492c04f57d52773f2ee1b914b1c5"
    })
  };
  const response = await worker.fetch(request("/api/v1/health"), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  const body = await response.json();
  assert.equal(body.database_status, "connected");
  assert.equal(body.configured_database, true);
  assert.equal(body.source_sha, "648d233bf542492c04f57d52773f2ee1b914b1c5");
  assert.equal(body.pool_status, "not_running");
  assert.equal(body.active_runners, 0);
  assert.equal(body.owner_authentication, false);
  assert.equal(body.provider_execution, false);
  assert.equal(body.dispatch_enabled, false);
  assert.equal(body.capabilities.task_admission, false);
  assert.equal(body.capabilities.executor_dispatch, false);
});

test("Pages Worker stays fail-closed when D1 is not configured", async () => {
  const response = await worker.fetch(request("/api/v1/health"), {});
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.database_status, "not_configured");
  assert.equal(body.pool_status, "not_running");
  assert.equal(body.active_runners, 0);
  assert.equal(body.owner_authentication, false);
  assert.equal(body.provider_execution, false);
  assert.equal(body.dispatch_enabled, false);
});

test("Pages Worker redacts D1 failures and remains degraded with dispatch disabled", async () => {
  const env = { POOL_DB: makeD1(null, new Error("private D1 endpoint detail")) };
  const response = await worker.fetch(request("/api/v1/health"), env);
  const raw = await response.text();
  assert.equal(response.status, 200);
  assert.equal(raw.includes("private D1 endpoint detail"), false);
  const body = JSON.parse(raw);
  assert.equal(body.database_status, "unavailable");
  assert.equal(body.service_status, "degraded");
  assert.equal(body.pool_status, "not_running");
  assert.equal(body.active_runners, 0);
  assert.equal(body.dispatch_enabled, false);
  assert.equal(body.capabilities.executor_dispatch, false);
});

test("Pages Worker rejects mutation methods on known and unknown API paths", async () => {
  for (const path of ["/api/v1/health", "/api/v1/tasks"]) {
    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
      const response = await worker.fetch(request(path, method), {});
      assert.equal(response.status, 405, `${method} ${path}`);
      assert.equal(response.headers.get("allow"), "GET, HEAD");
    }
  }
});

test("Pages Worker returns 404 for unknown read-only API paths", async () => {
  const response = await worker.fetch(request("/api/v1/unknown"), {});
  assert.equal(response.status, 404);
  assert.equal((await response.json()).error, "NOT_FOUND");
});

test("Pages Worker serves responsive static UI with restrictive security headers", async () => {
  const html = await worker.fetch(request("/"), {});
  assert.equal(html.status, 200);
  assert.match(html.headers.get("content-security-policy"), /frame-ancestors 'none'/);
  assert.match(await html.text(), /READ-ONLY PREVIEW/);

  const css = await worker.fetch(request("/styles.css"), {});
  assert.equal(css.status, 200);
  assert.match(await css.text(), /@media\(max-width:480px\)/);

  const js = await worker.fetch(request("/app.js"), {});
  assert.equal(js.status, 200);
  assert.match(await js.text(), /\/api\/v1\/health/);
});

test("Pages Worker handles HEAD without returning a response body", async () => {
  const response = await worker.fetch(request("/api/v1/health", "HEAD"), {});
  assert.equal(response.status, 200);
  assert.equal(await response.text(), "");
});
