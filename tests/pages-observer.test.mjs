import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "../cloudflare/pages/_worker.js";

function makeD1(row, error = null) {
  return {
    prepare(sql) {
      assert.equal(sql, "SELECT stage, pool_status, active_runners, updated_at, source_sha FROM pool_runtime_state WHERE id = ?");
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

const request = (path, method = "GET") => new Request("https://pool-preview.test" + path, { method });

test("health reads only the primary D1 runtime row and remains dispatch-disabled", async () => {
  const env = { POOL_DB: makeD1({
    stage: "preview",
    pool_status: "not_running",
    active_runners: 0,
    updated_at: 1796588325,
    source_sha: "133a6f27714bbf2eb79fd285ef5b54da58ec6638"
  }) };
  const response = await worker.fetch(request("/api/v1/health"), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "DENY");
  const body = await response.json();
  assert.equal(body.service, "developer-cloud-pool-observer");
  assert.equal(body.service_status, "ok");
  assert.equal(body.database_status, "connected");
  assert.equal(body.stage, "preview");
  assert.equal(body.pool_status, "not_running");
  assert.equal(body.active_runners, 0);
  assert.equal(body.source_sha, "133a6f27714bbf2eb79fd285ef5b54da58ec6638");
  assert.equal(body.owner_authentication, false);
  assert.equal(body.provider_execution, false);
  assert.equal(body.dispatch_enabled, false);
  assert.equal(body.capabilities.read_only_observer, true);
  assert.equal(body.capabilities.task_admission, false);
  assert.equal(body.capabilities.executor_dispatch, false);
  assert.equal(body.capabilities.credential_access, false);
  assert.equal(body.capabilities.production_mutations, false);
});

test("missing D1 is explicit and does not enable any capability", async () => {
  const response = await worker.fetch(request("/api/v1/health"), {});
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.database_status, "not_configured");
  assert.equal(body.configured_database, false);
  assert.equal(body.pool_status, "not_running");
  assert.equal(body.active_runners, 0);
  assert.equal(body.dispatch_enabled, false);
  assert.equal(body.capabilities.task_admission, false);
});

test("D1 errors are not leaked and observer fails closed", async () => {
  const response = await worker.fetch(
    request("/api/v1/health"),
    { POOL_DB: makeD1(null, new Error("private D1 connection detail")) }
  );
  const raw = await response.text();
  assert.equal(response.status, 200);
  assert.equal(raw.includes("private D1 connection detail"), false);
  const body = JSON.parse(raw);
  assert.equal(body.database_status, "unavailable");
  assert.equal(body.service_status, "degraded");
  assert.equal(body.active_runners, 0);
  assert.equal(body.dispatch_enabled, false);
  assert.equal(body.capabilities.executor_dispatch, false);
});

test("health endpoint rejects mutating methods", async () => {
  for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
    const response = await worker.fetch(request("/api/v1/health", method), {});
    assert.equal(response.status, 405, method);
    assert.equal(response.headers.get("allow"), "GET, HEAD");
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
});

test("unknown read-only API routes expose no data and mutations are rejected", async () => {
  const readResponse = await worker.fetch(request("/api/v1/tasks"), {});
  assert.equal(readResponse.status, 404);
  assert.deepEqual(await readResponse.json(), { error: "NOT_FOUND" });

  const mutationResponse = await worker.fetch(request("/api/v1/tasks", "POST"), {});
  assert.equal(mutationResponse.status, 405);
  assert.equal(mutationResponse.headers.get("allow"), "GET, HEAD");
  assert.deepEqual(await mutationResponse.json(), { error: "METHOD_NOT_ALLOWED" });
});

test("observer page and assets are served with responsive styles and a restrictive CSP", async () => {
  const page = await worker.fetch(request("/"), {});
  const html = await page.text();
  assert.equal(page.status, 200);
  assert.match(html, /Облачный пул/);
  assert.match(html, /READ-ONLY PREVIEW/);
  assert.match(html, /name="viewport"/);
  assert.match(page.headers.get("content-security-policy"), /default-src 'self'/);

  const css = await worker.fetch(request("/styles.css"), {});
  assert.equal(css.status, 200);
  assert.match(await css.text(), /@media\(max-width:480px\)/);

  const js = await worker.fetch(request("/app.js"), {});
  assert.equal(js.status, 200);
  assert.match(await js.text(), /\/api\/v1\/health/);
});

test("HEAD health is bodyless and read-only", async () => {
  const response = await worker.fetch(request("/api/v1/health", "HEAD"), {});
  assert.equal(response.status, 200);
  assert.equal(await response.text(), "");
  assert.equal(response.headers.get("cache-control"), "no-store");
});

test("unsupported methods cannot mutate static content", async () => {
  const response = await worker.fetch(request("/", "POST"), {});
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("allow"), "GET, HEAD");
});


test("checked-in static assets retain the responsive observer entrypoint", () => {
  const html = readFileSync(new URL("../web/index.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../web/styles.css", import.meta.url), "utf8");
  const js = readFileSync(new URL("../web/app.js", import.meta.url), "utf8");
  assert.match(html, /Developer Cloud Pool/);
  assert.match(html, /Облачный пул/);
  assert.match(html, /name="viewport"/);
  assert.match(html, /href="\/styles.css"/);
  assert.match(html, /src="\/app.js"/);
  assert.match(css, /@media\(max-width:480px\)/);
  assert.match(js, /\/api\/v1\/health/);
  assert.match(js, /cache: "no-store"/);
});
