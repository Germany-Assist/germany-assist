#!/usr/bin/env node
/**
 * Finds likely hardcoded UI copy in JSX. This is a review tool, not a perfect
 * parser: run it after translation work and inspect every hit.
 *
 *   npm run i18n:audit --prefix client
 *   npm run i18n:audit --prefix client -- --strict
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.resolve(__dirname, "../src");
const strict = process.argv.includes("--strict");

const ALLOW = new Set([
  "Germany Assist",
  "Germany",
  "EUR",
  "IBAN",
  "BIC",
  "TOTP",
  "2FA",
  "PDF",
  "JPG",
  "JPEG",
  "PNG",
  "WEBP",
  "CSV",
  "API",
  "URL",
  "FAQ",
  "ID",
  "MB",
  "GB",
  "OK",
  "WhatsApp",
  "Google",
  "Apple",
  "Facebook",
  "LinkedIn",
  "Stripe",
]);

const ATTRS = /(?:aria-label|title|placeholder|alt)=(?:"([^"]*[A-Za-z]{3}[^"]*)"|'([^']*[A-Za-z]{3}[^']*)')/g;
const TEXT = />([^<>{}]*[A-Za-z]{3}[^<>{}]*)</g;

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    return entry.isFile() && /\.jsx$/.test(entry.name) ? [full] : [];
  });

const looksTranslatable = (text) => {
  const value = text.replace(/\s+/g, " ").trim();
  if (!value || ALLOW.has(value)) return false;
  if (/^(?:https?:|www\.|[\w.+-]+@[\w.-]+\.\w+)/.test(value)) return false;
  if (/^[\d\s.,:;€%+\-–—/()]+$/.test(value)) return false;
  if (/^[A-Z0-9\s&/.-]{2,6}$/.test(value)) return false;
  return /[A-Za-z]{3}/.test(value);
};

const hits = [];
for (const file of walk(srcRoot)) {
  const lines = fs.readFileSync(file, "utf8").split("\n");
  lines.forEach((line, index) => {
    if (/\b(?:t|i18n)\s*\(/.test(line)) return;
    if (/<code|<pre|className=/.test(line) && !ATTRS.test(line)) {
      // still scan attributes below; text inside className lines is handled by TEXT
    }
    for (const match of line.matchAll(TEXT)) {
      if (looksTranslatable(match[1])) {
        hits.push({ file, line: index + 1, kind: "text", value: match[1].trim() });
      }
    }
    for (const match of line.matchAll(ATTRS)) {
      const value = match[1] ?? match[2];
      if (looksTranslatable(value)) {
        hits.push({ file, line: index + 1, kind: "attribute", value });
      }
    }
  });
}

const relative = (file) => path.relative(srcRoot, file);
const grouped = new Map();
for (const hit of hits) {
  if (!grouped.has(hit.file)) grouped.set(hit.file, []);
  grouped.get(hit.file).push(hit);
}

if (hits.length === 0) {
  console.log("i18n audit passed: no obvious hardcoded UI copy found.");
  process.exit(0);
}

console.log(`i18n audit found ${hits.length} likely hardcoded string(s):\n`);
for (const [file, items] of [...grouped.entries()].sort()) {
  console.log(relative(file));
  for (const item of items.slice(0, 12)) {
    console.log(`  ${item.line}: [${item.kind}] ${item.value.slice(0, 110)}`);
  }
  if (items.length > 12) console.log(`  … ${items.length - 12} more`);
}
console.log(
  "\nReview every hit. Dynamic data from props/API is fine; static UI copy must use t().",
);

if (strict) process.exit(1);
