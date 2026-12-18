#!/usr/bin/env node
/**
 * Changelog eval gate.
 *
 * Validates the platform changelog used by the admin/super-admin release
 * ledger and ensures every push to the deploy branch updates it.
 *
 * Run from the repo root: npm run eval:changelog
 * Optional: node scripts/evals/changelog.eval.mjs --base <git-sha>
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const CHANGELOG_REL = "server/src/modules/changelog/changelog.json";
const CHANGELOG_PATH = path.join(repoRoot, CHANGELOG_REL);
const ROUTES_REL = "client/src/config/routesConfig.js";
const ROUTES_PATH = path.join(repoRoot, ROUTES_REL);

const ALLOWED_TYPES = new Set(["feature", "fix", "improvement", "maintenance"]);
const ALLOWED_ACTORS = new Set([
  "admin",
  "super_admin",
  "client",
  "service_provider",
  "service_provider_root",
  "service_provider_rep",
  "guest",
  "affiliate",
  "employer_root",
  "employer_rep",
]);

const problems = [];
const warnings = [];
const addProblem = (message) => problems.push(message);
const addWarning = (message) => warnings.push(message);

const git = (args) =>
  spawnSync("git", args, {
    cwd: repoRoot,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });

const isNonEmptyString = (value) =>
  typeof value === "string" && value.trim().length > 0;

const normalizePath = (value = "/") => {
  let normalized = String(value || "/").trim();
  if (!normalized.startsWith("/")) normalized = `/${normalized}`;
  if (normalized.length > 1) normalized = normalized.replace(/\/+$/, "");
  return normalized || "/";
};

/* ----------------------------- route parsing ----------------------------- */

function tokenize(source) {
  const tokens = [];
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === "/" && source[i + 1] === "/") {
      while (i < source.length && source[i] !== "\n") i += 1;
      continue;
    }
    if (ch === "/" && source[i + 1] === "*") {
      i += 2;
      while (i < source.length && !(source[i] === "*" && source[i + 1] === "/")) {
        i += 1;
      }
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      const quote = ch;
      let value = "";
      i += 1;
      while (i < source.length && source[i] !== quote) {
        if (source[i] === "\\") {
          value += source[i + 1] ?? "";
          i += 2;
        } else {
          value += source[i];
          i += 1;
        }
      }
      i += 1;
      tokens.push({ type: "string", value });
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      const start = i;
      while (i < source.length && /[A-Za-z0-9_$]/.test(source[i])) i += 1;
      tokens.push({ type: "ident", value: source.slice(start, i) });
      continue;
    }
    tokens.push({ type: "punct", value: ch });
    i += 1;
  }
  return tokens;
}

const isPunct = (token, value) =>
  token?.type === "punct" && token.value === value;

const OPENERS = { "{": "}", "[": "]", "(": ")" };
const CLOSERS = new Set(["}", "]", ")"]);

function skipExpression(tokens, start, stopAt) {
  let i = start;
  let depth = 0;
  while (i < tokens.length) {
    const token = tokens[i];
    if (depth === 0 && token?.type === "punct" && stopAt.has(token.value)) {
      return i;
    }
    if (token?.type === "punct" && OPENERS[token.value]) {
      depth += 1;
    } else if (token?.type === "punct" && CLOSERS.has(token.value)) {
      if (depth === 0) return i;
      depth -= 1;
    }
    i += 1;
  }
  return i;
}

function parseRouteArray(tokens, start) {
  let i = start + 1;
  const routes = [];
  while (i < tokens.length) {
    const token = tokens[i];
    if (isPunct(token, "]")) return { routes, next: i + 1 };
    if (isPunct(token, "{")) {
      const parsed = parseRouteObject(tokens, i);
      routes.push(parsed.route);
      i = parsed.next;
    } else {
      i = skipExpression(tokens, i, new Set([",", "]"]));
    }
    if (isPunct(tokens[i], ",")) i += 1;
  }
  return { routes, next: i };
}

function parseRouteObject(tokens, start) {
  let i = start + 1;
  const route = { path: "", children: [] };
  while (i < tokens.length) {
    const token = tokens[i];
    if (isPunct(token, "}")) return { route, next: i + 1 };
    if (isPunct(token, ",")) {
      i += 1;
      continue;
    }
    const keyToken = tokens[i];
    if (
      (keyToken?.type === "ident" || keyToken?.type === "string") &&
      isPunct(tokens[i + 1], ":")
    ) {
      const key = keyToken.value;
      i += 2;
      if (key === "path" && tokens[i]?.type === "string") {
        route.path = tokens[i].value;
        i += 1;
      } else if (key === "children" && isPunct(tokens[i], "[")) {
        const parsed = parseRouteArray(tokens, i);
        route.children = parsed.routes;
        i = parsed.next;
      } else {
        i = skipExpression(tokens, i, new Set([",", "}"]));
      }
    } else {
      i = skipExpression(tokens, i, new Set([",", "}"]));
    }
  }
  return { route, next: i };
}

function readRoutePatterns() {
  if (!fs.existsSync(ROUTES_PATH)) {
    addProblem(`Route config is missing: ${ROUTES_REL}`);
    return new Set();
  }
  const tokens = tokenize(fs.readFileSync(ROUTES_PATH, "utf8"));
  let routes = [];
  for (let i = 0; i < tokens.length - 3; i += 1) {
    if (
      tokens[i]?.type === "ident" &&
      tokens[i].value === "routesConfig" &&
      isPunct(tokens[i + 1], "=") &&
      isPunct(tokens[i + 2], "[")
    ) {
      routes = parseRouteArray(tokens, i + 2).routes;
      break;
    }
  }
  if (!routes.length) {
    addProblem(`Could not parse routes from ${ROUTES_REL}`);
    return new Set();
  }

  const patterns = new Set();
  const joinPath = (parent, child) => {
    if (!child) return normalizePath(parent || "/");
    if (child.startsWith("/")) return normalizePath(child);
    const base = normalizePath(parent || "/");
    if (base === "/") return normalizePath(`/${child}`);
    return normalizePath(`${base}/${child}`);
  };
  const walk = (list, parent) => {
    for (const route of list) {
      const full = joinPath(parent, route.path);
      if (route.path !== "*") patterns.add(full);
      if (route.children?.length) walk(route.children, full);
    }
  };
  walk(routes, "/");
  return patterns;
}

function routePatternToRegex(pattern) {
  const body = pattern
    .split("/")
    .map((segment) => {
      if (segment.startsWith(":")) return "[^/]+";
      return segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("/");
  return new RegExp(`^${body}/?$`);
}

/* --------------------------------- checks -------------------------------- */

function validateEntry(entry, index, seenIds, routeRegexes, isShallow) {
  const where = `entries[${index}]${entry?.id ? ` (${entry.id})` : ""}`;
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
    addProblem(`${where}: entry must be an object`);
    return;
  }
  if (!isNonEmptyString(entry.id)) {
    addProblem(`${where}: id is required`);
  } else {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.id)) {
      addProblem(`${where}: id must be kebab-case`);
    }
    if (seenIds.has(entry.id)) {
      addProblem(`${where}: duplicate id`);
    }
    seenIds.add(entry.id);
  }

  if (!isNonEmptyString(entry.date) || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date)) {
    addProblem(`${where}: date must be YYYY-MM-DD`);
  } else {
    const parsed = new Date(`${entry.date}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== entry.date) {
      addProblem(`${where}: date is not a real calendar date`);
    }
  }

  if (!ALLOWED_TYPES.has(entry.type)) {
    addProblem(
      `${where}: type must be one of ${[...ALLOWED_TYPES].join(", ")}`,
    );
  }
  if (!isNonEmptyString(entry.title)) addProblem(`${where}: title is required`);
  if (!isNonEmptyString(entry.summary)) {
    addProblem(`${where}: summary is required`);
  }
  if (
    !Array.isArray(entry.highlights) ||
    entry.highlights.length === 0 ||
    entry.highlights.some((item) => !isNonEmptyString(item))
  ) {
    addProblem(`${where}: highlights must be a non-empty list of strings`);
  }

  if (!Array.isArray(entry.where) || entry.where.length === 0) {
    addProblem(`${where}: where must list at least one app page`);
  } else {
    for (const item of entry.where) {
      if (!isNonEmptyString(item?.label)) {
        addProblem(`${where}: every where item needs a label`);
      }
      if (!isNonEmptyString(item?.to) || !item.to.startsWith("/")) {
        addProblem(`${where}: where.to must be an app path starting with "/"`);
        continue;
      }
      const routePath = normalizePath(item.to.split(/[?#]/)[0]);
      const matches = [...routeRegexes].some((regex) => regex.test(routePath));
      if (!matches) {
        addProblem(
          `${where}: where.to "${item.to}" does not match a route in ${ROUTES_REL}`,
        );
      }
      if (routePath === `/${ROUTES_REL}`) {
        addProblem(`${where}: where.to must be an app route, not a file path`);
      }
    }
  }

  if (!Array.isArray(entry.actors) || entry.actors.length === 0) {
    addProblem(`${where}: actors must list at least one role`);
  } else {
    for (const actor of entry.actors) {
      if (!ALLOWED_ACTORS.has(actor)) {
        addProblem(
          `${where}: unknown actor "${actor}" (allowed: ${[...ALLOWED_ACTORS].join(", ")})`,
        );
      }
    }
  }

  if (!Array.isArray(entry.authors) || entry.authors.length === 0) {
    addProblem(`${where}: authors must list at least one person or team`);
  } else {
    for (const author of entry.authors) {
      if (!isNonEmptyString(author?.name)) {
        addProblem(`${where}: every author needs a name`);
      }
      if (author?.url !== undefined) {
        if (!isNonEmptyString(author.url) || !/^https?:\/\//i.test(author.url)) {
          addProblem(`${where}: author URL must be an http(s) URL`);
        }
      }
    }
  }

  if (entry.commit !== undefined && entry.commit !== null && entry.commit !== "") {
    if (typeof entry.commit !== "string" || !/^[0-9a-f]{7,40}$/.test(entry.commit)) {
      addProblem(`${where}: commit must be 7-40 lowercase hex characters`);
    } else if (!isShallow) {
      const result = git(["cat-file", "-e", `${entry.commit}^{commit}`]);
      if (result.status !== 0) {
        addProblem(`${where}: commit "${entry.commit}" does not exist in git history`);
      }
    } else {
      addWarning(`${where}: shallow checkout, skipping commit history check`);
    }
  }

  if (!Array.isArray(entry.sourceLinks) || entry.sourceLinks.length === 0) {
    addProblem(`${where}: sourceLinks must list at least one code or source link`);
  } else {
    for (const link of entry.sourceLinks) {
      if (!isNonEmptyString(link?.label)) {
        addProblem(`${where}: every source link needs a label`);
      }
      if (!isNonEmptyString(link?.href) || !/^https?:\/\//i.test(link.href)) {
        addProblem(`${where}: source link href must be an http(s) URL`);
        continue;
      }
      let url;
      try {
        url = new URL(link.href);
      } catch {
        addProblem(`${where}: malformed source link "${link.href}"`);
        continue;
      }
      const blobMarker = "/blob/main/";
      if (url.hostname === "github.com" && url.pathname.includes(blobMarker)) {
        const filePath = decodeURIComponent(
          url.pathname.slice(url.pathname.indexOf(blobMarker) + blobMarker.length),
        );
        if (!fs.existsSync(path.join(repoRoot, filePath))) {
          addProblem(
            `${where}: source link points to a file that does not exist: ${filePath}`,
          );
        }
      }
      const treeMarker = "/tree/main/";
      if (url.hostname === "github.com" && url.pathname.includes(treeMarker)) {
        const dirPath = decodeURIComponent(
          url.pathname.slice(url.pathname.indexOf(treeMarker) + treeMarker.length),
        );
        if (!fs.existsSync(path.join(repoRoot, dirPath))) {
          addProblem(
            `${where}: source link points to a directory that does not exist: ${dirPath}`,
          );
        }
      }
    }
  }
}

function validateCoverage(entries, declaredDirty) {
  const head = git(["rev-parse", "HEAD"]);
  if (head.status !== 0) {
    addWarning("Not a git checkout; skipping HEAD coverage checks");
    return;
  }
  const headSha = head.stdout.trim();
  const shallow = git(["rev-parse", "--is-shallow-repository"]).stdout.trim() === "true";

  const argIndex = process.argv.indexOf("--base");
  let base =
    (argIndex >= 0 ? process.argv[argIndex + 1] : null) ||
    process.env.CHANGELOG_BASE_SHA ||
    process.env.GITHUB_EVENT_BEFORE ||
    "";
  base = String(base || "").trim();
  if (/^0+$/.test(base)) base = "";

  const baseExists = (sha) =>
    Boolean(sha) && git(["cat-file", "-e", `${sha}^{commit}`]).status === 0;
  if (base && !baseExists(base)) base = "";
  if (!base) {
    const parent = git(["rev-parse", "HEAD~1"]);
    if (parent.status === 0) base = parent.stdout.trim();
  }
  if (base === headSha) {
    const parent = git(["rev-parse", "HEAD~1"]);
    if (parent.status === 0) base = parent.stdout.trim();
  }

  if (base && baseExists(base)) {
    const diff = git(["diff", "--name-only", `${base}..${headSha}`]);
    const changed = new Set(
      diff.status === 0
        ? diff.stdout
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean)
        : [],
    );
    const changelogTouched = changed.has(CHANGELOG_REL) || declaredDirty;
    if (!changelogTouched) {
      addProblem(
        `Push ${base.slice(0, 7)}..${headSha.slice(0, 7)} does not update ${CHANGELOG_REL}. Add a release entry before deploying.`,
      );
    }
  }

  const latest = entries[0];
  if (!latest) return;

  const headCommitFormats = ["%cs", "%as", "%cI", "%aI"];
  const headDates = new Set();
  for (const format of headCommitFormats) {
    const result = git(["show", "-s", `--format=${format}`, headSha]);
    if (result.status !== 0) continue;
    const value = result.stdout.trim();
    if (!value) continue;
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      headDates.add(value);
    } else {
      const parsed = new Date(value);
      if (!Number.isNaN(parsed.getTime())) {
        headDates.add(parsed.toISOString().slice(0, 10));
      }
    }
  }
  const now = new Date();
  const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const utcToday = now.toISOString().slice(0, 10);

  const commitMatches =
    isNonEmptyString(latest.commit) && headSha.startsWith(latest.commit);
  const dateMatchesHead = headDates.has(latest.date);
  const dateMatchesLocalWork =
    declaredDirty && (latest.date === localToday || latest.date === utcToday);

  if (!commitMatches && !dateMatchesHead && !dateMatchesLocalWork) {
    addProblem(
      `Newest entry "${latest.id}" (${latest.date}) does not represent HEAD ${headSha.slice(0, 7)} (${[...headDates].join(" / ")}). Add a fresh entry for this push or set "commit" to the pushed commit.`,
    );
  }
}

/* ---------------------------------- main --------------------------------- */

if (!fs.existsSync(CHANGELOG_PATH)) {
  console.error(`Changelog eval failed: ${CHANGELOG_REL} does not exist.`);
  process.exit(1);
}

let parsed;
try {
  parsed = JSON.parse(fs.readFileSync(CHANGELOG_PATH, "utf8"));
} catch (error) {
  console.error(`Changelog eval failed: invalid JSON in ${CHANGELOG_REL}: ${error.message}`);
  process.exit(1);
}

if (parsed?.schemaVersion !== 1) {
  addProblem("schemaVersion must be 1");
}
const entries = Array.isArray(parsed?.entries) ? parsed.entries : [];
if (!entries.length) {
  addProblem("entries must be a non-empty array");
}

const routePatterns = readRoutePatterns();
const routeRegexes = [...routePatterns].map(routePatternToRegex);
const seenIds = new Set();
const shallow =
  git(["rev-parse", "--is-shallow-repository"]).stdout.trim() === "true";

entries.forEach((entry, index) => {
  validateEntry(entry, index, seenIds, routeRegexes, shallow);
});

for (let i = 1; i < entries.length; i += 1) {
  const previous = entries[i - 1]?.date || "";
  const current = entries[i]?.date || "";
  if (previous < current) {
    addProblem(
      `entries must be sorted newest first: "${entries[i - 1]?.id}" (${previous}) appears before "${entries[i]?.id}" (${current})`,
    );
  }
}

const dirtyResult = git(["status", "--porcelain", "--", CHANGELOG_REL]);
const declaredDirty =
  dirtyResult.status === 0 && dirtyResult.stdout.trim().length > 0;

if (process.env.SKIP_COVERAGE !== "1") {
  validateCoverage(entries, declaredDirty);
}

if (warnings.length) {
  console.warn("Warnings:");
  for (const warning of warnings) console.warn(`  - ${warning}`);
}

if (problems.length) {
  console.error(`Changelog eval failed with ${problems.length} problem(s):\n`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

const routeCount = routePatterns.size;
console.log(
  `Changelog eval passed: ${entries.length} release(s), ${routeCount} app routes checked, newest entry "${entries[0]?.id}" (${entries[0]?.date}).`,
);
