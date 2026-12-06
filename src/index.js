import { Hono } from "hono";
const app = new Hono();

app.use("/api/*", async (c, next) => {
  c.header("Cache-Control", "no-store");
  c.header("X-Content-Type-Options", "nosniff");
  c.header("Referrer-Policy", "no-referrer");
  c.header("X-Frame-Options", "DENY");
  c.header("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'; base-uri 'none'");
  c.header("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
  c.header("Cross-Origin-Opener-Policy", "same-origin");
  c.header("Cross-Origin-Resource-Policy", "same-origin");
  await next();
});

app.get("/api/v1/health", async (c) => {
  const db = c.env?.POOL_DB;
  let row = null;
  let databaseStatus = db ? "unavailable" : "not_configured";

  if (db) {
    try {
      row = await db.prepare(
        "SELECT stage, pool_status, active_runners, updated_at, source_sha FROM pool_runtime_state WHERE id = ?"
      ).bind("primary").first();
      databaseStatus = row ? "connected" : "schema_unavailable";
    } catch {
      databaseStatus = "unavailable";
    }
  }

  const databaseConnected = databaseStatus === "connected";
  return c.json({
    service: "developer-cloud-pool-observer",
    service_status: db && !databaseConnected ? "degraded" : "ok",
    stage: row?.stage ?? "preview",
    pool_status: row?.pool_status ?? "not_running",
    active_runners: Number.isSafeInteger(row?.active_runners) ? row.active_runners : 0,
    configured_database: Boolean(db),
    database_status: databaseStatus,
    state_updated_at: Number.isSafeInteger(row?.updated_at) ? row.updated_at : null,
    source_sha: typeof row?.source_sha === "string" ? row.source_sha : null,
    owner_authentication: false,
    provider_execution: false,
    dispatch_enabled: false,
    capabilities: {
      read_only_observer: true,
      task_admission: false,
      executor_dispatch: false,
      credential_access: false,
      production_mutations: false
    },
    generated_at: new Date().toISOString()
  });
});

app.all("/api/*", (c) => {
  if (c.req.method !== "GET" && c.req.method !== "HEAD") {
    c.header("Allow", "GET, HEAD");
    return c.json({ error: "METHOD_NOT_ALLOWED" }, 405);
  }
  return c.json({ error: "NOT_FOUND" }, 404);
});

app.notFound((c) => c.json({ error: "NOT_FOUND" }, 404));
export { app };
export default app;
