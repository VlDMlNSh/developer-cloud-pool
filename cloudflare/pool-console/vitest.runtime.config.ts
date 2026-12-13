import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

// Uses only the local Wrangler bindings. No remote bindings, .dev.vars, or secrets.
export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "./wrangler.jsonc" },
      miniflare: {
        // The reused, pinned 1.4.7 integration embeds workerd through 2026-10-26.
        // Production Wrangler remains on 2026-12-12; the auth APIs covered here predate that target.
        compatibilityDate: "2026-10-26",
        bindings: {
          PUBLIC_ORIGIN: "https://pool-console.test",
          GITHUB_OAUTH_CLIENT_ID: "synthetic-oauth-client",
          GITHUB_OAUTH_CLIENT_SECRET: "synthetic-not-a-credential",
          GITHUB_ALLOWED_USER_ID: "12345",
          TURNSTILE_SITE_KEY: "synthetic-turnstile-sitekey",
          TURNSTILE_SECRET_KEY: "synthetic-turnstile-not-a-credential"
        }
      }
    })
  ],
  test: {
    include: ["runtime-tests/**/*.test.ts"],
    testTimeout: 30000,
    hookTimeout: 30000,
    fileParallelism: false
  }
});
