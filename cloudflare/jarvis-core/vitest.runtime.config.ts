import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

// Deliberately do not load wrangler.jsonc or .dev.vars/.env.
// The suite uses synthetic bindings and the local workerd runtime only.
export default defineConfig({
  plugins: [
    cloudflareTest({
      main: "./src/server.ts",
      remoteBindings: false,
      miniflare: {
        compatibilityDate: "2026-12-07",
        compatibilityFlags: ["nodejs_compat"],
        durableObjects: {
          AUTH_STORE: { className: "AuthStore", useSQLite: true }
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
