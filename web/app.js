const $ = (id) => document.getElementById(id);
async function refresh() {
  try {
    const response = await fetch("/api/v1/health", { cache: "no-store", headers: { accept: "application/json" } });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const data = await response.json();
    $("service-status").textContent = data.service_status === "ok" ? "ONLINE" : "DEGRADED";
    $("service-status").dataset.state = data.service_status === "ok" ? "ok" : "error";
    $("service-detail").textContent = data.stage.toUpperCase() + " · " + data.service;
    $("runner-count").textContent = String(data.active_runners);
    $("database-status").textContent = (data.database_status || "not_configured").replaceAll("_", " ").toUpperCase();
    $("dispatch-status").textContent = data.dispatch_enabled ? "ENABLED" : "DISABLED";
    $("updated").textContent = "API snapshot · " + new Date(data.generated_at).toLocaleTimeString();
  } catch {
    $("service-status").textContent = "UNAVAILABLE";
    $("service-status").dataset.state = "error";
    $("service-detail").textContent = "Не удалось получить health snapshot";
    $("updated").textContent = "Проверка API не удалась";
  }
}
refresh();
setInterval(refresh, 30000);