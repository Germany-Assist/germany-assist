#!/usr/bin/env node
/**
 * Build-time guard for client-exposed Vite variables and the built bundle.
 *
 * 1. Pre-build: scans `VITE_*` variables from the process environment and
 *    client `.env*` files. Fails on secret-like variable names (Stripe secret
 *    keys, tokens, credentials, private keys, ...) unless explicitly listed
 *    as public, and on secret-like values (sk_live_, whsec_, private keys).
 * 2. Post-build: scans the Vite output directory for secret-like patterns and
 *    for accidentally emitted env files.
 *
 * Secret values are never printed in error messages.
 *
 * Usage:
 *   node scripts/check-client-env.mjs --prebuild
 *   node scripts/check-client-env.mjs --postbuild [--out-dir <dir>]
 *   node scripts/check-client-env.mjs            # pre-build + post-build if present
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const CLIENT_ROOT = path.resolve(__dirname, "..");
export const DEFAULT_OUT_DIR = path.resolve(CLIENT_ROOT, "../server/public");

export const PUBLIC_VITE_VARS = new Set([
  "VITE_NODE_ENV",
  "VITE_GOOGLE_CLIENT_ID",
  "VITE_STRIPE_PUBLISHABLE_KEY",
  "VITE_SOCKET_ORIGIN",
  "VITE_SOCKET_PATH",
  "VITE_DROPLET_STAGING_URL",
  "VITE_LOCAL_BACKEND_URL",
  "VITE_DROPLET_BACKEND_URL",
  "VITE_DROPLET_ORIGIN",
]);

const SECRET_NAME_PATTERNS = [
  { label: "secret-key suffix (*_SK)", re: /_SK$/i },
  { label: "SECRET name", re: /SECRET/i },
  { label: "PRIVATE name", re: /PRIVATE/i },
  { label: "TOKEN name", re: /TOKEN/i },
  { label: "password/credential name", re: /PASSWORD|PASSWD|CREDENTIAL/i },
  { label: "service-role name", re: /SERVICE_ROLE/i },
];

export const SECRET_VALUE_PATTERNS = [
  { label: "Stripe secret key (sk_live_/sk_test_)", re: /\bsk_(?:live|test)_/ },
  { label: "Stripe restricted key (rk_live_/rk_test_)", re: /\brk_(?:live|test)_/ },
  { label: "Stripe webhook secret (whsec_)", re: /\bwhsec_/ },
  {
    label: "private key block",
    re: /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/,
  },
  { label: "AWS access key id", re: /\bAKIA[0-9A-Z]{16}\b/ },
  {
    label: "GitHub token",
    re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b|\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
  },
  { label: "Slack token", re: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
];

const ENV_FILE_RE = /^\.env(?:\..+)?$/;

function envLooksLikeSecretName(name) {
  if (!name.startsWith("VITE_")) return false;
  if (PUBLIC_VITE_VARS.has(name)) return false;
  return SECRET_NAME_PATTERNS.some((pattern) => pattern.re.test(name));
}

function valueSecretPattern(value) {
  if (typeof value !== "string" || !value) return null;
  return (
    SECRET_VALUE_PATTERNS.find((pattern) => pattern.re.test(value)) || null
  );
}

export function parseEnvFile(content) {
  const entries = [];
  for (const rawLine of String(content || "").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = line.match(
      /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/,
    );
    if (!match) continue;
    const [, name, rawValue] = match;
    if (!name.startsWith("VITE_")) continue;
    let value = rawValue.trim();
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
    ) {
      value = value.slice(1, -1);
    }
    entries.push({ name, value, source: ".env file" });
  }
  return entries;
}

export function collectViteEnvEntries({
  env = process.env,
  rootDir = CLIENT_ROOT,
} = {}) {
  const entries = [];
  for (const [name, value] of Object.entries(env)) {
    if (!name.startsWith("VITE_")) continue;
    entries.push({ name, value: String(value ?? ""), source: "process env" });
  }

  let fileNames = [];
  try {
    fileNames = fs
      .readdirSync(rootDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && ENV_FILE_RE.test(entry.name))
      .map((entry) => entry.name)
      .sort();
  } catch {
    fileNames = [];
  }

  for (const fileName of fileNames) {
    const fullPath = path.join(rootDir, fileName);
    let content;
    try {
      content = fs.readFileSync(fullPath, "utf8");
    } catch {
      continue;
    }
    for (const entry of parseEnvFile(content)) {
      entries.push({ ...entry, source: fileName });
    }
  }
  return entries;
}

export function scanEnvEntries(entries) {
  const problems = [];
  const seen = new Set();
  const add = (message) => {
    if (seen.has(message)) return;
    seen.add(message);
    problems.push(message);
  };

  for (const entry of entries) {
    const { name, value, source } = entry;
    if (!name?.startsWith("VITE_")) continue;
    if (envLooksLikeSecretName(name)) {
      add(
        `${source}: ${name} looks like a secret and must not be exposed to the client bundle`,
      );
    }
    const pattern = valueSecretPattern(value);
    if (pattern) {
      add(`${source}: ${name} contains a secret-like value (${pattern.label})`);
    }
  }
  return problems;
}

function isEnvLikeFilename(name) {
  return (
    name === ".env" ||
    name.startsWith(".env.") ||
    name === "env.example" ||
    name.endsWith(".env") ||
    name.includes(".env.")
  );
}

function walkFiles(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(fullPath));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

export function scanBuildOutput(outDir) {
  const problems = [];
  if (!fs.existsSync(outDir) || !fs.statSync(outDir).isDirectory()) {
    return [`build output directory not found: ${outDir}`];
  }
  for (const file of walkFiles(outDir)) {
    const relative = path.relative(outDir, file);
    if (isEnvLikeFilename(path.basename(file))) {
      problems.push(`build output contains env-like file: ${relative}`);
    }
    let content;
    try {
      content = fs.readFileSync(file, "utf8");
    } catch {
      continue;
    }
    for (const pattern of SECRET_VALUE_PATTERNS) {
      if (pattern.re.test(content)) {
        problems.push(
          `build output ${relative} contains a secret-like value (${pattern.label})`,
        );
      }
    }
  }
  return problems;
}

export function runPrebuild({ rootDir = CLIENT_ROOT, env = process.env } = {}) {
  const entries = collectViteEnvEntries({ env, rootDir });
  return scanEnvEntries(entries);
}

export function runPostbuild({ outDir = DEFAULT_OUT_DIR } = {}) {
  return scanBuildOutput(outDir);
}

function parseArgs(argv) {
  const args = {
    prebuild: false,
    postbuild: false,
    rootDir: CLIENT_ROOT,
    outDir: DEFAULT_OUT_DIR,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--prebuild") args.prebuild = true;
    else if (arg === "--postbuild") args.postbuild = true;
    else if (arg === "--root") {
      args.rootDir = path.resolve(argv[index + 1] || "");
      index += 1;
    } else if (arg === "--out-dir") {
      args.outDir = path.resolve(argv[index + 1] || "");
      index += 1;
    } else if (arg === "--help" || arg === "-h") {
      args.help = true;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  if (!args.prebuild && !args.postbuild) {
    args.prebuild = true;
    args.postbuild = true;
  }
  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(
      "Usage: node scripts/check-client-env.mjs [--prebuild] [--postbuild] [--root <dir>] [--out-dir <dir>]",
    );
    return;
  }
  const problems = [];
  const stages = [];
  if (args.prebuild) {
    stages.push("env names/values");
    problems.push(...runPrebuild({ rootDir: args.rootDir }));
  }
  let scannedBuild = false;
  if (args.postbuild) {
    if (process.argv.includes("--postbuild") || fs.existsSync(args.outDir)) {
      scannedBuild = true;
      stages.push("build output");
      problems.push(...runPostbuild({ outDir: args.outDir }));
    }
  }
  if (problems.length) {
    console.error(
      `Client env guard failed with ${problems.length} problem(s):\n`,
    );
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
  console.log(
    `Client env guard passed (${stages.join(", ")}${
      scannedBuild ? "" : "; build output not present"
    }).`,
  );
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main();
}
