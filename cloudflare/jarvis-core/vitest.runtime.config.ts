import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

// Deliberately do not load wrangler.jsonc or .dev.vars/.env.
// All application values are synthetic and the suite uses local workerd only.
export default defineConfig({
  plugins: [
    cloudflareTest({
      main: "./src/server.ts",
      remoteBindings: false,
      miniflare: {
        compatibilityDate: "2026-12-07",
        compatibilityFlags: ["nodejs_compat"],
        bindings: {
          PUBLIC_ORIGIN: "https://jarvis.example.test",
          GITHUB_OAUTH_CLIENT_ID: "synthetic-oauth-client",
          GITHUB_OAUTH_CLIENT_SECRET: "synthetic-not-a-credential",
          GITHUB_ALLOWED_USER_ID: "12345",
          TURNSTILE_SITE_KEY: "synthetic-turnstile-sitekey",
          TURNSTILE_SECRET_KEY: "synthetic-turnstile-not-a-credential"
        },
        serviceBindings: {
          ASSETS: async (request: Request) => {
            const path = new URL(request.url).pathname;
            if (path === "/" || path === "/index.html") {
              return new Response(
                "<!doctype html><title>Jarvis Worker test asset</title>",
                { headers: { "Content-Type": "text/html; charset=utf-8" } }
              );
            }
            return new Response("Not Found", { status: 404 });
          }
        },
        durableObjects: {
          AUTH_STORE: { className: "AuthStore", useSQLite: true },
          ChatAgent: { className: "ChatAgent", useSQLite: true }
        }
      }
    })
  ],
  test: {
    include: ["runtime-tests/**/*.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 30_000,
    fileParallelism: false
  }
});
