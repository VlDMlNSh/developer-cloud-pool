const HTML="<!doctype html>\n<html lang=\"ru\"><head>\n<meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<meta name=\"theme-color\" content=\"#101317\"><meta name=\"description\" content=\"Read-only observer for Developer Cloud Pool.\">\n<title>Developer Cloud Pool · Observer</title><link rel=\"stylesheet\" href=\"/styles.css\"><script src=\"/app.js\" defer></script>\n</head><body>\n<header class=\"topbar\"><a class=\"brand\" href=\"/\"><span class=\"mark\">P</span><span><strong>DEVELOPER CLOUD POOL</strong><small>Cloud control plane · observer</small></span></a><span class=\"environment\"><i></i> PREVIEW</span></header>\n<main>\n<section class=\"intro\"><p class=\"eyebrow\">CONTOUR A · STAGED BOOTSTRAP</p><h1>Облачный пул</h1><p class=\"lead\">Первый удалённый контрольный экран. Сейчас он показывает фактическое состояние observer-сервиса; исполнение задач ещё не включено.</p><div class=\"notice\"><strong>READ-ONLY PREVIEW</strong><span>Никаких управляющих действий, запуска агентов или доступа к секретам.</span></div></section>\n<section class=\"grid\" aria-label=\"Состояние облачного пула\">\n<article class=\"card\"><span class=\"label\">Observer API</span><strong id=\"service-status\" class=\"value\">Проверка…</strong><small id=\"service-detail\">Ожидание ответа Worker</small></article>\n<article class=\"card\"><span class=\"label\">Активные Runner</span><strong id=\"runner-count\" class=\"value\">—</strong><small>Подтверждённые активные исполнители</small></article>\n<article class=\"card\"><span class=\"label\">Durable storage</span><strong id=\"database-status\" class=\"value\">—</strong><small>Live read from hosted D1</small></article>\n<article class=\"card\"><span class=\"label\">Task dispatch</span><strong id=\"dispatch-status\" class=\"value\">—</strong><small>Остаётся закрытым до qualification gates</small></article></section>\n<section class=\"panel\"><div class=\"panel-head\"><div><p class=\"eyebrow\">BOOTSTRAP ROADMAP</p><h2>Порядок запуска</h2></div><span class=\"tag\">Фактические gates</span></div>\n<ol class=\"steps\">\n<li class=\"done\"><span>01</span><div><strong>Cloudflare Worker observer</strong><small>Read-only preview, health endpoint, security headers</small></div><b>THIS STAGE</b></li>\n<li><span>02</span><div><strong>Owner authentication + durable state</strong><small>Web Console session, hosted D1, migrations and audit</small></div><b>NOT RUN</b></li>\n<li><span>03</span><div><strong>Task admission and one executor</strong><small>Single-use admission, bounded runner, quotas and artifacts</small></div><b>BLOCKED</b></li>\n<li><span>04</span><div><strong>Independent qualification</strong><small>Mobile/desktop, recovery, isolation, audit and security review</small></div><b>BLOCKED</b></li></ol></section>\n<section class=\"panel split\"><div><p class=\"eyebrow\">AUTHORITY</p><h2>Безопасный режим</h2><p>Пока не настроены owner authentication и durable admission, API не принимает задачи и не выдаёт полномочия исполнителям.</p></div>\n<div class=\"guard-list\"><span><i class=\"good\"></i> Read-only observer: <b>ON</b></span><span><i class=\"off\"></i> Provider execution: <b>OFF</b></span><span><i class=\"off\"></i> Secret access: <b>OFF</b></span><span><i class=\"off\"></i> Dispatch: <b>OFF</b></span></div></section>\n<footer><span>DEVELOPER CLOUD POOL</span><span id=\"updated\">Состояние ещё не получено</span></footer>\n</main></body></html>";
const CSS=":root{color-scheme:dark;font-family:Inter,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif;background:#101317;color:#e8edf3}*{box-sizing:border-box}body{margin:0;min-width:320px;background:radial-gradient(ellipse at 85% -10%,#1b3440 0,transparent 40%),#101317}.topbar{height:72px;padding:0 clamp(18px,5vw,72px);display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #28333d;background:#101317ef;position:sticky;top:0;z-index:2;backdrop-filter:blur(12px)}.brand{display:flex;gap:12px;align-items:center;color:inherit;text-decoration:none}.mark{display:grid;place-items:center;width:38px;height:38px;border:1px solid #5d8192;border-radius:11px;background:#1b3039;color:#d6f2ff;font-weight:800}.brand strong,.brand small{display:block}.brand strong{font-size:12px;letter-spacing:.12em}.brand small{color:#91a2ae;font-size:11px;margin-top:3px}.environment{font-size:10px;letter-spacing:.14em;color:#b9d8c8;border:1px solid #385a4b;border-radius:20px;padding:7px 11px}.environment i,.good{display:inline-block;width:7px;height:7px;border-radius:50%;background:#70d5a1;margin-right:7px}main{max-width:1120px;margin:0 auto;padding:58px 24px 32px}.eyebrow{font-size:10px;letter-spacing:.19em;color:#83a9b9;font-weight:700}.intro h1{font-size:clamp(34px,6vw,56px);letter-spacing:-.045em;margin:12px 0}.lead{color:#aebbc5;line-height:1.7;font-size:15px;max-width:680px}.notice{display:flex;gap:14px;align-items:center;margin:25px 0 34px;padding:14px 16px;border:1px solid #425866;border-radius:10px;background:#17232a}.notice strong{font-size:10px;letter-spacing:.13em;color:#b8e0f1;white-space:nowrap}.notice span{font-size:12px;color:#aab9c3}.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:18px}.card,.panel{border:1px solid #293640;background:#171e24;border-radius:13px}.card{padding:19px;min-height:132px}.label{display:block;color:#9babb6;font-size:12px}.value{display:block;font-size:26px;margin:15px 0 5px}.card small{color:#7f909c;font-size:11px}.panel{padding:24px;margin-top:16px}.panel-head{display:flex;justify-content:space-between;align-items:center;gap:15px}.panel h2{font-size:19px;margin:6px 0 18px}.tag{border:1px solid #344651;border-radius:20px;padding:6px 10px;font-size:10px;color:#a6bdc9}.steps{list-style:none;margin:0;padding:0}.steps li{display:grid;grid-template-columns:38px 1fr auto;align-items:center;gap:13px;padding:16px 0;border-top:1px solid #28333c}.steps li>span{color:#718894;font-size:12px}.steps strong,.steps small{display:block}.steps strong{font-size:13px}.steps small{color:#8d9da8;font-size:11px;margin-top:5px}.steps b{font-size:9px;letter-spacing:.1em;color:#81919c}.steps .done b{color:#82d8ad}.split{display:grid;grid-template-columns:1fr 1fr;gap:32px}.split p:not(.eyebrow){font-size:12px;color:#9aabb6;line-height:1.7}.guard-list{display:grid;align-content:center;gap:13px;font-size:12px;color:#aebbc5}.guard-list span{display:flex;align-items:center}.guard-list b{margin-left:auto;color:#e4ebf0;font-size:10px;letter-spacing:.1em}.off{display:inline-block;width:7px;height:7px;border-radius:50%;background:#7c8790;margin-right:7px}footer{display:flex;justify-content:space-between;gap:12px;padding:26px 2px;color:#72828e;font-size:9px;letter-spacing:.12em}#service-status[data-state=ok]{color:#82d8ad}#service-status[data-state=error]{color:#ffb18f}@media(max-width:800px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.split{grid-template-columns:1fr}main{padding-top:38px}}@media(max-width:480px){.brand strong{font-size:10px}.brand small{font-size:10px}.grid{gap:9px}.card{padding:14px;min-height:124px}.value{font-size:22px}.panel{padding:17px}.steps li{grid-template-columns:28px 1fr;gap:9px}.steps b{grid-column:2}footer{flex-direction:column}.notice{align-items:flex-start;flex-direction:column;gap:7px}}";
const JS="const $ = (id) => document.getElementById(id);\nasync function refresh() {\n  try {\n    const response = await fetch(\"/api/v1/health\", { cache: \"no-store\", headers: { accept: \"application/json\" } });\n    if (!response.ok) throw new Error(\"HTTP \" + response.status);\n    const data = await response.json();\n    $(\"service-status\").textContent = data.service_status === \"ok\" ? \"ONLINE\" : \"DEGRADED\";\n    $(\"service-status\").dataset.state = data.service_status === \"ok\" ? \"ok\" : \"error\";\n    $(\"service-detail\").textContent = data.stage.toUpperCase() + \" · \" + data.service;\n    $(\"runner-count\").textContent = String(data.active_runners);\n    $(\"database-status\").textContent = (data.database_status || \"not_configured\").replaceAll(\"_\", \" \").toUpperCase();\n    $(\"dispatch-status\").textContent = data.dispatch_enabled ? \"ENABLED\" : \"DISABLED\";\n    $(\"updated\").textContent = \"API snapshot · \" + new Date(data.generated_at).toLocaleTimeString();\n  } catch {\n    $(\"service-status\").textContent = \"UNAVAILABLE\";\n    $(\"service-status\").dataset.state = \"error\";\n    $(\"service-detail\").textContent = \"Не удалось получить health snapshot\";\n    $(\"updated\").textContent = \"Проверка API не удалась\";\n  }\n}\nrefresh();\nsetInterval(refresh, 30000);";
const SECURITY = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin"
};
const API_SECURITY = {
  ...SECURITY,
  "Cache-Control": "no-store",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'; base-uri 'none'"
};
function jsonResponse(payload, status = 200, head = false, extraHeaders = {}) {
  return new Response(head ? null : JSON.stringify(payload), {
    status,
    headers: { ...API_SECURITY, "Content-Type": "application/json", ...extraHeaders }
  });
}
async function readRuntimeState(env) {
  const db = env?.POOL_DB;
  if (!db || typeof db.prepare !== "function") {
    return { configured: false, status: "not_configured", row: null };
  }
  try {
    const row = await db.prepare(
      "SELECT stage, pool_status, active_runners, updated_at, source_sha FROM pool_runtime_state WHERE id = ?"
    ).bind("primary").first();
    return row
      ? { configured: true, status: "connected", row }
      : { configured: true, status: "schema_unavailable", row: null };
  } catch {
    return { configured: true, status: "unavailable", row: null };
  }
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const isHead = request.method === "HEAD";
    if (url.pathname === "/api/v1/health") {
      if (request.method !== "GET" && !isHead) {
        return new Response(JSON.stringify({ error: "METHOD_NOT_ALLOWED" }), {
          status: 405,
          headers: { ...API_SECURITY, "Content-Type": "application/json", "Allow": "GET, HEAD" }
        });
      }
      const storage = await readRuntimeState(env);
      const row = storage.row;
      return jsonResponse({
        service: "developer-cloud-pool-observer",
        service_status: storage.configured && storage.status !== "connected" ? "degraded" : "ok",
        stage: row?.stage ?? "preview",
        pool_status: row?.pool_status ?? "not_running",
        active_runners: Number.isSafeInteger(row?.active_runners) ? row.active_runners : 0,
        configured_database: storage.configured,
        database_status: storage.status,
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
      }, 200, isHead);
    }
    if (url.pathname.startsWith("/api/")) {
      if (request.method !== "GET" && !isHead) {
        return jsonResponse({ error: "METHOD_NOT_ALLOWED" }, 405, false, { "Allow": "GET, HEAD" });
      }
      return jsonResponse({ error: "NOT_FOUND" }, 404, isHead);
    }
    if (request.method !== "GET" && !isHead) {
      return new Response("Method Not Allowed", { status: 405, headers: { ...SECURITY, "Allow": "GET, HEAD" } });
    }
    let body;
    let contentType;
    if (url.pathname === "/" || url.pathname === "/index.html") {
      body = HTML;
      contentType = "text/html; charset=utf-8";
    } else if (url.pathname === "/styles.css") {
      body = CSS;
      contentType = "text/css; charset=utf-8";
    } else if (url.pathname === "/app.js") {
      body = JS;
      contentType = "text/javascript; charset=utf-8";
    } else {
      return new Response("Not Found", { status: 404, headers: SECURITY });
    }
    return new Response(isHead ? null : body, {
      status: 200,
      headers: {
        ...SECURITY,
        "Content-Type": contentType,
        "Content-Security-Policy": "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
        "Cache-Control": "no-store"
      }
    });
  }
};
