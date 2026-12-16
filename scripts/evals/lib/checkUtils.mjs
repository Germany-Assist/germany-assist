import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export function readText(repoRoot, relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), "utf8");
}

export function fileExists(repoRoot, relativePath) {
  return fs.existsSync(path.join(repoRoot, relativePath));
}

export function importRepoModule(repoRoot, relativePath) {
  const url = pathToFileURL(path.join(repoRoot, relativePath)).href;
  return import(url);
}

export function runNode(repoRoot, script, args = [], env = {}) {
  return spawnSync(process.execPath, [path.join(repoRoot, script), ...args], {
    cwd: repoRoot,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
    env: { ...process.env, ...env },
  });
}

export function runGit(repoRoot, args) {
  return spawnSync("git", args, {
    cwd: repoRoot,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
}

export function runNpm(repoRoot, args) {
  return spawnSync("npm", args, {
    cwd: repoRoot,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
}

export function walkSourceFiles(rootDir, extensions = /\.(?:js|jsx|ts|tsx)$/) {
  if (!fs.existsSync(rootDir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(rootDir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const full = path.join(rootDir, entry.name);
    if (entry.isDirectory()) results.push(...walkSourceFiles(full, extensions));
    else if (entry.isFile() && extensions.test(entry.name)) results.push(full);
  }
  return results;
}

export function assertFilesExist(repoRoot, files, label = "files") {
  const missing = files.filter((file) => !fileExists(repoRoot, file));
  if (missing.length) {
    throw new Error(`Missing ${label}: ${missing.join(", ")}`);
  }
}
