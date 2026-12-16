#!/usr/bin/env node
/**
 * Lightweight tracked-file secret scan for CI and the pre-push hook.
 *
 * Scans tracked files only (so local untracked .env files, node_modules and
 * logs are never read) and deliberately skips local ADR folders (docs/adr/),
 * the legacy .security/ location and the private security audit plan.
 * Findings print only the rule id and file/line, never the matched secret
 * value.
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const repoRoot = spawnSync("git", ["rev-parse", "--show-toplevel"], {
  encoding: "utf8",
});
if (repoRoot.status !== 0) {
  console.error("secret-scan: not inside a git repository");
  process.exit(2);
}
const root = repoRoot.stdout.trim();

const list = spawnSync("git", ["-C", root, "ls-files", "-z"], {
  encoding: "utf8",
  maxBuffer: 16 * 1024 * 1024,
});
if (list.status !== 0) {
  console.error("secret-scan: failed to list tracked files");
  process.exit(2);
}

const IGNORED_PATH_PATTERNS = [
  /^docs\/adr\//,
  /^\.security\//,
  /(^|\/)SECURITY_AUDIT_ACTION_PLAN\.md$/,
  /(^|\/)node_modules\//,
  /(^|\/)\.git\//,
  /(^|\/)logs\//,
  /(^|\/)server\/public\//,
  /(^|\/)client\/(dist|build|playwright-report|test-results)\//,
];

// Existing placeholder/template files (they contain asterisks/dummy values,
// never real credentials). Keep this list narrow and explicit.
const ALLOWLISTED_PATHS = new Set([
  "server/dev.env.txt",
  "server/test.env.txt",
  "client/env.example",
]);

const RULES = [
  { id: "private-key", pattern: /-----BEGIN (?:[A-Z0-9]+ )?PRIVATE KEY-----/ },
  { id: "aws-access-key-id", pattern: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g },
  {
    id: "github-token",
    pattern: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{20,})\b/g,
  },
  {
    id: "stripe-secret-key",
    pattern: /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}\b/g,
  },
  { id: "stripe-webhook-secret", pattern: /\bwhsec_[A-Za-z0-9]{20,}\b/g },
  { id: "google-api-key", pattern: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { id: "google-oauth-secret", pattern: /\bGOCSPX-[0-9A-Za-z_-]{20,}\b/g },
  { id: "slack-token", pattern: /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/g },
  { id: "resend-api-key", pattern: /\bre_[A-Za-z0-9_]{20,}\b/g },
  { id: "npm-token", pattern: /\bnpm_[A-Za-z0-9]{36}\b/g },
  {
    id: "sentry-dsn",
    pattern: /https:\/\/[0-9a-f]{32}@o[0-9]+\.ingest\.[a-z0-9.-]+/gi,
  },
];

const isIgnored = (relativePath) =>
  IGNORED_PATH_PATTERNS.some((pattern) => pattern.test(relativePath));

const files = list.stdout.split("\0").filter(Boolean);
const findings = [];

for (const relativePath of files) {
  if (isIgnored(relativePath) || ALLOWLISTED_PATHS.has(relativePath)) continue;

  const absolutePath = path.join(root, relativePath);
  let stat;
  try {
    stat = fs.statSync(absolutePath);
  } catch {
    continue;
  }
  if (!stat.isFile() || stat.size > 5 * 1024 * 1024) continue;

  let buffer;
  try {
    buffer = fs.readFileSync(absolutePath);
  } catch {
    continue;
  }
  if (buffer.includes(0)) continue; // binary
  const content = buffer.toString("utf8");
  const lines = content.split(/\r?\n/);

  for (const rule of RULES) {
    if (rule.pattern.global) rule.pattern.lastIndex = 0;
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      if (rule.pattern.global) rule.pattern.lastIndex = 0;
      if (rule.pattern.test(line)) {
        findings.push({
          rule: rule.id,
          file: relativePath,
          line: index + 1,
        });
      }
    }
  }
}

if (findings.length > 0) {
  console.error("secret-scan: potential secrets found in tracked files:");
  for (const finding of findings) {
    console.error(`  ${finding.file}:${finding.line} [${finding.rule}]`);
  }
  console.error(
    "Remove the secret, rotate it if it was real, and use local untracked env files or placeholders.",
  );
  process.exit(1);
}

console.log(`secret-scan: scanned ${files.length} tracked files, no secrets found`);
