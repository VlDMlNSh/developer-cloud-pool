import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPOSITORY = "VlDMlNSh/developer-cloud-pool";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MAX_WORKER_BYTES = 25 * 1024 * 1024;

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

function extractEmbeddedString(source, name) {
  const marker = `const ${name}=`;
  const markerAt = source.indexOf(marker);
  if (markerAt < 0) throw new Error(`Worker is missing embedded ${name}`);

  const literalStart = markerAt + marker.length;
  if (source[literalStart] !== '"') {
    throw new Error(`Worker embedded ${name} is not a JSON string literal`);
  }

  let escaped = false;
  let literalEnd = -1;
  for (let index = literalStart + 1; index < source.length; index += 1) {
    const character = source[index];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (character === "\\") {
      escaped = true;
      continue;
    }
    if (character === '"') {
      literalEnd = index;
      break;
    }
  }

  if (literalEnd < 0 || source[literalEnd + 1] !== ";") {
    throw new Error(`Worker embedded ${name} literal is incomplete`);
  }

  const value = JSON.parse(source.slice(literalStart, literalEnd + 1));
  if (typeof value !== "string") {
    throw new Error(`Worker embedded ${name} did not decode to a string`);
  }
  return value;
}

function shaLine(fileName, content) {
  return `${sha256(content)}  ${fileName}`;
}

export async function buildPagesDirectUploadPackage({ sourceSha, outputDir }) {
  if (!/^[0-9a-f]{40}$/.test(sourceSha ?? "")) {
    throw new Error("sourceSha must be a full lowercase 40-character Git commit SHA");
  }
  if (!outputDir || typeof outputDir !== "string") {
    throw new Error("outputDir is required");
  }

  const absoluteOutput = path.resolve(outputDir);
  const relativeOutput = path.relative(ROOT, absoluteOutput);
  if (relativeOutput === "" || (!relativeOutput.startsWith("..") && !path.isAbsolute(relativeOutput))) {
    throw new Error("outputDir must be outside the repository checkout");
  }

  const workerPath = path.join(ROOT, "cloudflare/pages/_worker.js");
  const htmlPath = path.join(ROOT, "web/index.html");
  const cssPath = path.join(ROOT, "web/styles.css");
  const jsPath = path.join(ROOT, "web/app.js");

  const [worker, html, css, js] = await Promise.all([
    readFile(workerPath, "utf8"),
    readFile(htmlPath, "utf8"),
    readFile(cssPath, "utf8"),
    readFile(jsPath, "utf8")
  ]);

  const embedded = {
    html: extractEmbeddedString(worker, "HTML"),
    css: extractEmbeddedString(worker, "CSS"),
    js: extractEmbeddedString(worker, "JS")
  };

  if (embedded.html !== html || embedded.css !== css || embedded.js !== js) {
    throw new Error("Embedded Worker UI differs from source-controlled web assets");
  }
  if (/\bASSETS\b/.test(worker)) {
    throw new Error("Worker references an ASSETS binding; the empty Pages manifest is unsafe");
  }
  if (!worker.includes('url.pathname === "/styles.css"') ||
      !worker.includes('url.pathname === "/app.js"')) {
    throw new Error("Worker does not explicitly serve both embedded UI assets");
  }
  if (!html.includes('href="/styles.css"') || !html.includes('src="/app.js"')) {
    throw new Error("HTML UI source no longer references the verified Worker asset routes");
  }

  const workerBytes = Buffer.from(worker, "utf8");
  if (workerBytes.byteLength === 0 || workerBytes.byteLength > MAX_WORKER_BYTES) {
    throw new Error("Worker bundle size is outside the Pages API 25 MiB limit");
  }

  const manifestValue = "{}";
  const manifestFile = `${manifestValue}\n`;
  const previewBranch = `pass399-preview-${sourceSha.slice(0, 12)}`;
  const workerHash = sha256(workerBytes);
  const plan = {
    format: "cloudflare-pages-direct-upload-staging/v1",
    source: {
      repository: REPOSITORY,
      commit: sourceSha,
      files: {
        worker: {
          source_path: "cloudflare/pages/_worker.js",
          upload_part: "_worker.js",
          bytes: workerBytes.byteLength,
          sha256: workerHash
        },
        embedded_ui: {
          html: { source_path: "web/index.html", bytes: Buffer.byteLength(html), sha256: sha256(html) },
          css: { source_path: "web/styles.css", bytes: Buffer.byteLength(css), sha256: sha256(css) },
          javascript: { source_path: "web/app.js", bytes: Buffer.byteLength(js), sha256: sha256(js) }
        }
      }
    },
    target: {
      pages_project: "developer-cloud-pool",
      environment: "preview-only",
      production_mutation: false,
      deployment_performed: false
    },
    direct_upload: {
      worker_part: { name: "_worker.js", filename: "_worker.js", sha256: workerHash },
      manifest_field: {
        name: "manifest",
        content_type: "text/plain",
        value: manifestValue,
        static_asset_count: 0
      },
      manifest_hash_note: "No static asset hashes are present. SHA-256 values in this staging plan are integrity checks only, not Cloudflare Pages asset manifest hashes.",
      empty_manifest_api_acceptance: "NOT_VERIFIED"
    },
    wrangler_pages_deploy: {
      directory: "wrangler-preview",
      worker_file: "_worker.js",
      project_name: "developer-cloud-pool",
      branch: previewBranch,
      branch_must_differ_from_live_production_branch: true,
      expected_environment: "preview",
      commit_hash: sourceSha,
      command_template: "npx wrangler pages deploy wrangler-preview --project-name=developer-cloud-pool --branch=<NON_PRODUCTION_BRANCH> --commit-hash=<SOURCE_SHA>",
      dry_run_supported: false,
      creates_deployment: true,
      requires_explicit_owner_authorization: true,
      recovery: "Preview deployments are not Pages rollback targets; recovery requires a new preview deployment of a pinned last-known-good source SHA."
    },
    verification: {
      embedded_html_matches_source: true,
      embedded_css_matches_source: true,
      embedded_javascript_matches_source: true,
      worker_serves_styles_css: true,
      worker_serves_app_js: true,
      worker_uses_assets_binding: false,
      no_static_asset_upload_required_by_current_worker: true
    },
    safety_boundary: {
      cloudflare_api_called: false,
      upload_performed: false,
      deployment_performed: false,
      d1_read_or_write_performed: false,
      secrets_read: false,
      provider_calls: false,
      executor_dispatch: false
    }
  };

  const planFile = `${JSON.stringify(plan, null, 2)}\n`;
  const readme = [
    "# Cloudflare Pages Direct Upload staging payload",
    "",
    `Source: ${REPOSITORY}@${sourceSha}`,
    "",
    "This is a deterministic staging payload. The `wrangler-preview/` subdirectory is a separate Pages advanced-mode output directory; it is not itself deployed by this builder.",
    "",
    "- Preferred existing-project path: `npx wrangler pages deploy wrangler-preview --project-name=developer-cloud-pool --branch=<NON_PRODUCTION_BRANCH> --commit-hash=<SOURCE_SHA>`.",
    "- `wrangler-preview/` contains only the advanced-mode `_worker.js` file. The Worker embeds and serves the HTML, CSS and JavaScript and does not use an ASSETS binding.",
    "- The Wrangler command creates a preview deployment and has no documented Pages deploy dry-run. It MUST NOT run without explicit owner authorization and a preflight proving the branch differs from the live production branch.",
    "- `manifest.json` remains a candidate for the separate Pages multipart API path only; its empty-object server acceptance is NOT_VERIFIED and it is not used by the preferred Wrangler command.",
    "- The builder performs no Cloudflare request, upload, deployment, D1 operation, secret access or executor dispatch.",
    "",
    "The SHA256SUMS file covers the payload files and is for local artifact integrity only; it is not the Cloudflare Pages static-asset hash algorithm."
  ].join("\n") + "\n";

  await rm(absoluteOutput, { recursive: true, force: true });
  await mkdir(absoluteOutput, { recursive: true });
  const files = {
    "_worker.js": worker,
    "manifest.json": manifestFile,
    "upload-plan.json": planFile,
    "README.md": readme,
    "wrangler-preview/_worker.js": worker
  };
  for (const [fileName, content] of Object.entries(files)) {
    const targetPath = path.join(absoluteOutput, fileName);
    await mkdir(path.dirname(targetPath), { recursive: true });
    await writeFile(targetPath, content, { encoding: "utf8", mode: 0o644 });
  }

  const checksumNames = Object.keys(files).sort();
  const checksums = checksumNames.map((fileName) => shaLine(fileName, files[fileName])).join("\n") + "\n";
  await writeFile(path.join(absoluteOutput, "SHA256SUMS"), checksums, { encoding: "utf8", mode: 0o644 });

  return {
    outputDir: absoluteOutput,
    sourceSha,
    workerSha256: workerHash,
    manifestValue,
    fileNames: [...checksumNames, "SHA256SUMS"].sort()
  };
}

function readArgument(name) {
  const index = process.argv.indexOf(name);
  return index < 0 ? undefined : process.argv[index + 1];
}

const invokedPath = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : "";
if (import.meta.url === invokedPath) {
  const sourceSha = readArgument("--source-sha");
  const outputDir = readArgument("--output-dir");
  try {
    const result = await buildPagesDirectUploadPackage({ sourceSha, outputDir });
    process.stdout.write(`PASS399 Wrangler preview staging payload built: ${result.fileNames.join(", ")}\n`);
    process.stdout.write(`source_sha=${result.sourceSha}\nworker_sha256=${result.workerSha256}\nmanifest=${result.manifestValue}\n`);
  } catch (error) {
    process.stderr.write(`PASS397 package build failed: ${error.message}\n`);
    process.exitCode = 1;
  }
}
