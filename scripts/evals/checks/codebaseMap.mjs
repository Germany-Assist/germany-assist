import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { readText } from "../lib/checkUtils.mjs";

const MAP_PATH = "docs/codebase-map.md";
const MAPPED_ROOTS = ["server/src/modules", "client/src/features"];
const MIN_MAP_LINES = 80;

function listDirs(repoRoot, relativeDir) {
  const abs = path.join(repoRoot, relativeDir);
  if (!fs.existsSync(abs)) return [];
  return fs
    .readdirSync(abs, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => `${relativeDir}/${entry.name}`)
    .sort();
}

export const codebaseMapChecks = {
  /**
   * The tracked codebase map must cover every server module and client
   * feature directory (forward), and every backticked module/feature path it
   * names must exist on disk (reverse). Deterministic, fast, no network/DB.
   */
  async "codebase-map-fresh"(repoRoot) {
    const mapAbs = path.join(repoRoot, MAP_PATH);
    assert.ok(
      fs.existsSync(mapAbs),
      `${MAP_PATH} is missing. Create it with one entry per directory under ${MAPPED_ROOTS.join(" and ")}.`,
    );
    const map = readText(repoRoot, MAP_PATH);
    assert.ok(
      map.split("\n").length >= MIN_MAP_LINES,
      `${MAP_PATH} looks too small to be a real map (expected one entry per module/feature, >= ${MIN_MAP_LINES} lines).`,
    );

    // Forward: every module/feature directory on disk is named in the map as
    // a backticked full path (e.g. `server/src/modules/auth`).
    const expected = MAPPED_ROOTS.flatMap((root) => listDirs(repoRoot, root));
    assert.ok(expected.length > 0, "no module/feature directories found to map");
    const missing = expected.filter((dir) => !map.includes("`" + dir + "`"));
    assert.equal(
      missing.length,
      0,
      `${MAP_PATH} is missing entries for: ${missing.join(", ")}. ` +
        "Add one row per directory with its full backticked path, responsibility, key files and tests.",
    );

    // Reverse: every backticked module/feature path in the map exists on disk.
    const referenced = [
      ...map.matchAll(
        /`(server\/src\/modules\/[^`/]+|client\/src\/features\/[^`/]+)`/g,
      ),
    ].map((match) => match[1]);
    const stale = [...new Set(referenced)].filter((dir) => {
      const abs = path.join(repoRoot, dir);
      return !fs.existsSync(abs) || !fs.statSync(abs).isDirectory();
    });
    assert.equal(
      stale.length,
      0,
      `${MAP_PATH} references paths that do not exist on disk: ${stale.join(", ")}. Remove or update them.`,
    );
  },
};
