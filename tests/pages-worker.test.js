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

const request = (path, method = "GET") => new Request("https://pool.test" + path, { method });

test("deployed Pages Worker health reads the preview D1 state and remains dispatch-disabled", async () => {
  const env = { POOL_DB: makeD1({stage:"preview",pool_status:"not_running",active_runners:0,updated_at:1796588325,source_sha:"133a6f27714bbf2eb79fd285ef5b54da58ec6638"}) };
  const response = await worker.fetch(request("/api/v1/health"), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const body = await response.json();
  assert.equal(body.service, "developer-cloud-pool-observer");
  assert.equal(body.service_status, "ok");
  assert.equal(body.database_status, "connected");
  assert.equal(body.stage, "preview");
  assert.equal(body.pool_status, "not_running");
  assert.equal(body.active_runners, 0);
  assert.equal(body.dispatch_enabled, false);
  assert.equal(body.capabilities.task_admission, false);
  assert.equal(body.capabilities.executor_dispatch, false);
});

test("Pages Worker health degrades without leaking D1 error details", async () => {
  const response = await worker.fetch(request("/api/v1/health"), {POOL_DB:makeD1(null,new Error("private database detail"))});
  assert.equal(response.status, 200);
  const raw = await response.text();
  assert.equal(raw.includes("private database detail"), false);
  const body = JSON.parse(raw);
  assert.equal(body.service_status, "degraded");
  assert.equal(body.database_status, "unavailable");
  assert.equal(body.dispatch_enabled, false);
});

test("Pages Worker rejects all mutating API methods", async () => {
  for (const method of ["POST","PUT","PATCH","DELETE"]) {
    const response = await worker.fetch(request("/api/v1/tasks",method), {});
    assert.equal(response.status, 405);
    assert.equal(response.headers.get("allow"), "GET, HEAD");
  }
});

test("Pages Worker does not expose unknown API routes", async () => {
  const response = await worker.fetch(request("/api/v1/tasks"), {});
  assert.equal(response.status, 404);
});

test("Pages Worker serves the mobile-responsive observer shell", async () => {
  const [html,css,js] = await Promise.all([
    worker.fetch(request("/"),{}),
    worker.fetch(request("/styles.css"),{}),
    worker.fetch(request("/app.js"),{})
  ]);
  assert.equal(html.status,200);
  assert.match(await html.text(),/READ-ONLY PREVIEW/);
  assert.match(await css.text(),/@media\(max-width:480px\)/);
  assert.match(await js.text(),/api\/v1\/health/);
});

test("Pages Worker applies restrictive security headers to UI and API", async () => {
  const response = await worker.fetch(request("/"),{});
  assert.equal(response.headers.get("x-content-type-options"),"nosniff");
  assert.equal(response.headers.get("x-frame-options"),"DENY");
  assert.match(response.headers.get("content-security-policy") || "",/frame-ancestors 'none'/);
});
