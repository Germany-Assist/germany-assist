import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { categorize, NORMATIVE_HINT } from "./extract.mjs";
import { sanitizeStatement } from "./redact.mjs";

/**
 * Local ADR collector.
 *
 * ADRs live under docs/adr/{engineering,design,security}/ and are intentionally
 * untracked (see .gitignore). The builder extracts compact, redacted decision
 * statements for the tracked knowledge base without ever publishing the ADR
 * files themselves. Security records are summarized generically so
 * vulnerability details never leak into tracked files.
 */

const ADR_ROOT = "docs/adr";
const SKIP_DIRS = new Set(["node_modules", ".git"]);

function walkMarkdown(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      results.push(...walkMarkdown(full));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      results.push(full);
    }
  }
  return results;
}

function toPosix(value) {
  return value.split(path.sep).join("/");
}

function cleanTitle(raw) {
  return String(raw || "")
    .replace(/^#+\s*/, "")
    .replace(/^ADR[- ]?\d+\s*[:—-]\s*/i, "")
    .replace(/^Design ADR\s*[:—-]\s*/i, "")
    .trim();
}

function extractField(content, field) {
  const pattern = new RegExp(
    `\\*\\*${field}:\\*\\*\\s*([^\\n]+)`,
    "i",
  );
  const match = content.match(pattern);
  return match ? match[1].trim() : "";
}

function extractDecisionDetails(content, limit = 4) {
  const lines = content.split(/\r?\n/);
  const details = [];
  const seen = new Set();
  let inRelevantSection = false;
  let sectionLevel = 0;

  const relevantHeading =
    /\b(?:decision|decisions|rules?|invariants?|constraints?|non-negotiable|requirements?|consequence|target|scope|mandatory)\b/i;

  const addCandidate = (rawValue) => {
    if (details.length >= limit) return;
    const raw = String(rawValue || "")
      .replace(/`+/g, "")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
    if (raw.length < 24 || raw.length > 420) return;
    if (!NORMATIVE_HINT.test(raw)) return;
    if (raw.startsWith("|") || raw.startsWith("```")) return;
    // Skip "load these skills" bullets and table-like process instructions.
    if (
      /^(?:frontend-design|site-design|changelog|deployment|security-review|gha-security-review|secret-serialization|impeccable|evals)\b/i.test(
        raw,
      )
    ) {
      return;
    }
    if (/^(?:Load these skills|Read the relevant|Mandatory reading|See §)/i.test(raw)) {
      return;
    }
    const statement = sanitizeStatement(raw, { maxLength: 220 });
    if (!statement) return;
    const key = statement.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (!key || seen.has(key)) return;
    seen.add(key);
    details.push(statement);
  };

  let listItem = null;
  let paragraph = [];
  const flushListItem = () => {
    if (listItem !== null) {
      addCandidate(listItem);
      listItem = null;
    }
  };
  const flushParagraph = () => {
    if (paragraph.length) {
      addCandidate(paragraph.join(" "));
      paragraph = [];
    }
  };
  const flush = () => {
    flushListItem();
    flushParagraph();
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      flush();
      const level = heading[1].length;
      if (inRelevantSection && level <= sectionLevel) {
        inRelevantSection = false;
      }
      if (relevantHeading.test(heading[2])) {
        inRelevantSection = true;
        sectionLevel = level;
      }
      continue;
    }
    if (!inRelevantSection) continue;
    if (!line) {
      flush();
      continue;
    }
    if (line.startsWith("```")) {
      flush();
      continue;
    }
    const listMatch = /^(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line);
    if (listMatch) {
      flush();
      listItem = listMatch[1];
      continue;
    }
    if (listItem !== null) {
      if (/^\s+/.test(rawLine)) {
        listItem = `${listItem} ${line}`;
      } else {
        flushListItem();
        paragraph.push(line);
      }
      continue;
    }
    paragraph.push(line);
  }
  flush();

  if (!details.length) {
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!/^[-*•]\s+/.test(line)) continue;
      addCandidate(line.replace(/^[-*•]\s+/, ""));
      if (details.length >= limit) break;
    }
  }

  return details;
}

export function parseAdrFile(repoRoot, ref) {
  const fullPath = path.join(repoRoot, ref);
  const content = fs.readFileSync(fullPath, "utf8");
  const sha = crypto.createHash("sha256").update(content).digest("hex").slice(0, 16);
  const isSecurity = /(^|\/)security\//.test(ref);

  if (isSecurity) {
    return {
      ref,
      sha,
      title: "Local security record",
      date: extractField(content, "Date") || extractField(content, "Audit date") || "",
      status: "local-only",
      category: "security",
      details: [
        "Security records stay local and untracked; never commit, publish or copy vulnerability details into tracked files.",
      ],
      isSecurity: true,
    };
  }

  const firstHeading =
    content
      .split(/\r?\n/)
      .find((line) => /^#\s+/.test(line.trim())) || "";
  const title =
    cleanTitle(firstHeading) || path.basename(ref, ".md");
  const dateMatch =
    content.match(/\*\*Date:\*\*\s*(\d{4}-\d{2}-\d{2})/i) ||
    content.match(/\bDate:\s*(\d{4}-\d{2}-\d{2})/i);
  const date = dateMatch ? dateMatch[1] : "";
  const status = extractField(content, "Status");
  const details = extractDecisionDetails(content);
  const category = categorize(`${title} ${details.join(" ")}`);

  return {
    ref,
    sha,
    title: sanitizeStatement(title, { maxLength: 120 }) || path.basename(ref, ".md"),
    date,
    status: status.slice(0, 120),
    category,
    details,
    isSecurity: false,
  };
}

export function collectAdrs(repoRoot) {
  const root = path.join(repoRoot, ADR_ROOT);
  if (!fs.existsSync(root)) {
    return {
      available: false,
      skipped: "directory-not-found",
      adrs: [],
      warnings: [],
    };
  }
  const files = walkMarkdown(root).sort();
  const adrs = files.map((file) => {
    const ref = toPosix(path.relative(repoRoot, file));
    return parseAdrFile(repoRoot, ref);
  });
  return { available: true, skipped: null, adrs, warnings: [] };
}

export const ADR_SOURCE_DIR = ADR_ROOT;
