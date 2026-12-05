import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const root = new URL("../web/", import.meta.url);
const [html, js, css] = await Promise.all([readFile(new URL("index.html", root), "utf8"),readFile(new URL("app.js", root), "utf8"),readFile(new URL("styles.css", root), "utf8")]);
assert.match(html,/READ-ONLY PREVIEW/);assert.match(html,/Активные Runner/);assert.match(html,/Task admission and one executor/);assert.match(html,/BLOCKED/);assert.match(html,/id="service-status"/);assert.match(js,/fetch\("\/api\/v1\/health"/);assert.match(js,/setInterval\(refresh, 30000\)/);assert.match(css,/@media\(max-width:480px\)/);assert.doesNotMatch(html,/type="password"/i);
console.log("Cloud Pool observer UI contract: PASS");