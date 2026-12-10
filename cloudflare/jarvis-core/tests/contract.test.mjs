import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("chat runtime uses durable Agent chat with recovery and bounded history", async () => {
  const server = await read("../src/server.ts");
  assert.match(server, /extends AIChatAgent<JarvisEnv>/);
  assert.doesNotMatch(server, /chatRecovery\s*=\s*false/);
  assert.match(server, /maxPersistedMessages = 80/);
  assert.match(server, /routeAgentRequest\(request, env\)/);
});

test("chat runtime exposes no dynamic MCP, shell, or task dispatch tools", async () => {
  const server = await read("../src/server.ts");
  assert.doesNotMatch(server, /addMcpServer|removeMcpServer|this\.mcp|child_process|execSync|spawn\(/);
  assert.doesNotMatch(server, /POOL_DISPATCH_ENABLED|workflow_dispatch|executeTask/);
});

test("model route is Workers AI and does not silently select a paid fallback", async () => {
  const server = await read("../src/server.ts");
  assert.match(server, /createAI\(\{ binding: this\.env\.AI \}\)/);
  assert.match(server, /@cf\/zai-org\/glm-4\.7-flash/);
  assert.doesNotMatch(server, /OPENAI_API_KEY|ANTHROPIC_API_KEY|GEMINI_API_KEY|fallbackModel/);
});

test("responsive client presents chat only and does not expose task execution", async () => {
  const app = await read("../src/app.tsx");
  const css = await read("../src/styles.css");
  assert.match(app, /useAgentChat/);
  assert.match(app, /no task execution/);
  assert.match(css, /@media \(max-width: 600px\)/);
  assert.doesNotMatch(app, /workflow_dispatch|shell command|run command/i);
});
