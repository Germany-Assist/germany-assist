#!/usr/bin/env node
/**
 * Seal migration files in server/src/database/migrations/versions.checksums.json.
 *
 * New migration files are appended; changes to sealed files or removals are
 * rejected because applied migrations are immutable. Add schema changes with a
 * new numbered migration instead.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CHECKSUM_MANIFEST_FILENAME,
  migrationChecksum,
  readChecksumManifest,
} from "../../server/src/database/migrations/versionChecksums.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const versionsDir = path.join(
  repoRoot,
  "server/src/database/migrations/versions",
);
const manifestPath = path.join(
  repoRoot,
  "server/src/database/migrations",
  CHECKSUM_MANIFEST_FILENAME,
);

const CHECKSUM_PATTERN = /^[0-9a-f]{64}$/;

if (!fs.existsSync(manifestPath)) {
  console.error(
    `Missing migration checksum manifest: ${path.relative(repoRoot, manifestPath)}`,
  );
  console.error(
    "Restore the sealed manifest from version control instead of recreating it; applied migrations are immutable.",
  );
  process.exit(1);
}

let previous;
try {
  previous = readChecksumManifest(manifestPath).migrations;
} catch (error) {
  console.error(
    `Unable to read migration checksum manifest: ${error instanceof Error ? error.message : String(error)}`,
  );
  console.error(
    "Restore a valid sealed manifest from version control; applied migrations are immutable.",
  );
  process.exit(1);
}

const files = fs
  .readdirSync(versionsDir, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith(".js"))
  .map((entry) => entry.name)
  .sort();

const malformed = Object.entries(previous)
  .filter(
    ([, checksum]) =>
      typeof checksum !== "string" || !CHECKSUM_PATTERN.test(checksum),
  )
  .map(([file]) => file)
  .sort();
if (malformed.length > 0) {
  console.error(
    "Refusing to use malformed migration checksum manifest entries: " +
      malformed.join(", "),
  );
  console.error(
    "Restore the sealed manifest from version control; applied migrations are immutable.",
  );
  process.exit(1);
}

const changed = [];
const removed = Object.keys(previous)
  .filter((file) => !files.includes(file))
  .sort();
const added = [];
const migrations = {};
for (const file of files) {
  const checksum = migrationChecksum(path.join(versionsDir, file));
  if (Object.hasOwn(previous, file)) {
    if (previous[file] !== checksum) changed.push(file);
    migrations[file] = previous[file];
  } else {
    added.push(file);
    migrations[file] = checksum;
  }
}

if (changed.length > 0 || removed.length > 0) {
  if (changed.length > 0) {
    console.error(
      "Refusing to reseal modified migration(s): " + changed.join(", "),
    );
  }
  if (removed.length > 0) {
    console.error("Refusing to drop sealed migration(s): " + removed.join(", "));
  }
  console.error(
    "Applied migrations are immutable. Restore the sealed files and add a new numbered migration instead.",
  );
  process.exit(1);
}

if (added.length > 0) {
  const next = {
    schemaVersion: 1,
    migrations,
  };
  fs.writeFileSync(manifestPath, `${JSON.stringify(next, null, 2)}\n`, "utf8");
}
console.log(
  `Migration checksum manifest is sealed (${files.length} migrations, ${added.length} added).`,
);
