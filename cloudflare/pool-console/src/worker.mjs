const securityHeaders = {
  "Cache-Control": "no-store",
  "Strict-Transport-Security": "max-age=31536000",
  "Permissions-Policy": "accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY"
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...securityHeaders, "Content-Type": "application/json; charset=utf-8" }
  });
}

const consolePage = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="referrer" content="no-referrer">
  <title>Cloud Development Pool</title>
  <style>
    :root {
      color-scheme: dark;
      font: 16px/1.5 system-ui, sans-serif;
      --pool-bg: #111111;
      --pool-surface: #1B1B1B;
      --pool-panel: #292929;
      --pool-border: #414141;
      --pool-secondary: #777777;
      --pool-muted: #B0B0B0;
      --pool-text: #D5D5D5;
      --pool-highlight: #F2F2F2;
    }
    * { box-sizing: border-box; }
    body {
      width: min(48rem, calc(100% - 2.5rem));
      margin: clamp(1.5rem, 10vh, 5rem) auto;
      background: var(--pool-bg);
      color: var(--pool-text);
    }
    main {
      border: 1px solid var(--pool-border);
      border-radius: .75rem;
      padding: clamp(1.25rem, 4vw, 2rem);
      background: var(--pool-surface);
    }
    h1 {
      margin-top: 0;
      color: var(--pool-highlight);
      font-size: clamp(1.5rem, 5vw, 2.25rem);
      line-height: 1.15;
    }
    p { line-height: 1.6; color: var(--pool-muted); }
    a {
      color: var(--pool-highlight);
      text-underline-offset: .18em;
    }
    a:hover { text-decoration-thickness: 2px; }
    a:focus-visible {
      outline: 2px solid var(--pool-text);
      outline-offset: 4px;
      border-radius: 2px;
    }
    code { color: var(--pool-highlight); }
    .state {
      display: inline-flex;
      border: 1px solid var(--pool-secondary);
      border-radius: 999px;
      padding: .2rem .65rem;
      background: var(--pool-panel);
      color: var(--pool-text);
      font-size: .875rem;
    }
  </style>
</head>
<body>
  <main>
    <p class="state">Console shell · execution disabled</p>
    <h1>Cloud Development Pool</h1>
    <p>The minimal Cloudflare Worker console is responding. This first slice exposes health and read-only D1 connectivity only.</p>
    <p>No task submission, provider routing, credentials, D1 writes, or executor dispatch are enabled.</p>
    <p><a href="/health">Worker health</a> · <a href="/api/status">Read-only ledger status</a></p>
    <p>Next gate: bind a separately approved hosted D1 database and qualify identity, quotas, and executor routing before enabling task operations.</p>
  </main>
</body>
</html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/auth/logout") {
      if (request.method !== "POST") {
        return json({ error: "METHOD_NOT_ALLOWED" }, 405);
      }
      let expectedOrigin = "";
      try {
        const configuredOrigin = new URL(env?.PUBLIC_ORIGIN ?? "");
        if (configuredOrigin.protocol === "https:" && configuredOrigin.origin === env.PUBLIC_ORIGIN) {
          expectedOrigin = configuredOrigin.origin;
        }
      } catch {
        // Missing or malformed origin configuration fails closed.
      }
      if (!expectedOrigin || request.headers.get("Origin") !== expectedOrigin) {
        return json({ error: "CSRF_ORIGIN_REJECTED" }, 403);
      }
      // Authentication/session revocation is deliberately not enabled in this slice.
      return json({ error: "AUTHENTICATION_NOT_CONFIGURED" }, 503);
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return json({ error: "METHOD_NOT_ALLOWED" }, 405);
    }

    if (url.pathname === "/health") {
      return json({
        status: "ok",
        service: "cloud-pool-console",
        execution: { dispatchEnabled: false }
      });
    }

    if (url.pathname === "/api/status") {
      if (!env?.POOL_DB || typeof env.POOL_DB.prepare !== "function") {
        return json({ status: "degraded", reason: "D1_BINDING_UNAVAILABLE", execution: { dispatchEnabled: false } }, 503);
      }
      try {
        // Read-only schema probe. Never reads task payloads or mutates the ledger.
        const result = await env.POOL_DB
          .prepare("SELECT COUNT(*) AS table_count FROM sqlite_master WHERE type = 'table'")
          .first();
        const tableCount = result?.table_count;
        if (!Number.isSafeInteger(tableCount) || tableCount < 0) {
          throw new TypeError("D1 returned an invalid schema count");
        }
        return json({
          status: "ok",
          ledger: { connected: true, tableCount, access: "read-only" },
          execution: { dispatchEnabled: false }
        });
      } catch {
        return json({ status: "degraded", reason: "D1_READ_FAILED", execution: { dispatchEnabled: false } }, 503);
      }
    }

    if (url.pathname === "/" || url.pathname === "/index.html") {
      return new Response(request.method === "HEAD" ? null : consolePage, {
        status: 200,
        headers: { ...securityHeaders, "Content-Type": "text/html; charset=utf-8" }
      });
    }

    return json({ error: "NOT_FOUND" }, 404);
  }
};
