#!/usr/bin/env node
/**
 * Guards the translation contract:
 *  - EN, DE and AR must expose exactly the same keys.
 *  - No locale may ship an empty value.
 *  - Placeholder tokens ({name}, {count}, …) must match across languages.
 *  - Every static t("key") call in client/src must exist in the English catalogue.
 *
 * Run with: npm run i18n:check --prefix client
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import en from "../src/i18n/locales/en/index.js";
import de from "../src/i18n/locales/de/index.js";
import ar from "../src/i18n/locales/ar/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.resolve(__dirname, "../src");
const locales = { en, de, ar };
const problems = [];

const keys = Object.fromEntries(
  Object.entries(locales).map(([code, messages]) => [
    code,
    new Set(Object.keys(messages)),
  ]),
);

for (const code of ["de", "ar"]) {
  for (const key of keys.en) {
    if (!keys[code].has(key)) problems.push(`${code}: missing key "${key}"`);
  }
  for (const key of keys[code]) {
    if (!keys.en.has(key)) problems.push(`${code}: extra key "${key}" (not in en)`);
  }
}

const placeholders = (value) =>
  [...String(value).matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((match) => match[1]).sort();

for (const [code, messages] of Object.entries(locales)) {
  for (const [key, value] of Object.entries(messages)) {
    if (typeof value !== "string" || value.trim() === "") {
      problems.push(`${code}: "${key}" is empty or not a string`);
      continue;
    }
    if (code === "en") continue;
    const expected = placeholders(messages[key] ?? "");
    const actual = placeholders(en[key] ?? "");
    if (expected.join(",") !== actual.join(",")) {
      problems.push(
        `${code}: "${key}" placeholders differ (expected {${actual.join(
          "},{",
        )}}, got {${expected.join("},{")}})`,
      );
    }
  }
}

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    return entry.isFile() && /\.(js|jsx|ts|tsx)$/.test(entry.name) ? [full] : [];
  });

const used = new Map();
for (const file of walk(srcRoot)) {
  const source = fs.readFileSync(file, "utf8");
  for (const match of source.matchAll(/\bt\(\s*["'`]([^"'`$]+)["'`]/g)) {
    const key = match[1];
    if (!key.includes(".")) continue;
    used.set(key, file);
  }
}

for (const [key, file] of used) {
  if (!keys.en.has(key)) {
    problems.push(
      `${path.relative(srcRoot, file)}: t("${key}") is missing from the English catalogue`,
    );
  }
}

if (problems.length) {
  console.error(`i18n check failed with ${problems.length} problem(s):\n`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(
  `i18n check passed: ${keys.en.size} keys in EN/DE/AR, ${used.size} static t() calls resolved.`,
);
