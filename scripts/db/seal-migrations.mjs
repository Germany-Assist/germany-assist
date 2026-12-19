#!/usr/bin/env node
/**
 * Seal migration files and their schema helpers in
 * server/src/database/migrations/versions.checksums.json.
 *
 * New migration files and newly-imported helpers are appended; changes to
 * sealed files or removals are rejected because applied migrations are
 * immutable. Add schema changes with a new numbered migration instead.
 *
 * Helpers are the apply-time DDL files inside server/src/database/migrations/
 * that versioned migrations import (for example specMigrations.js). Once the
 * importing migration has run on an environment, editing a helper only
 * changes what fresh databases receive, so helpers are sealed exactly like
 * the versioned files.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CHECKSUM_MANIFEST_FILENAME,
  listMigrationHelperFiles,
  migrationChecksum,
  readChecksumManifest,
} from "../../server/src/database/migrations/versionChecksums.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const migrationsDir = path.join(repoRoot, "server/src/database/migrations");
const versionsDir = path.join(migrationsDir, "versions");
const manifestPath = path.join(migrationsDir, CHECKSUM_MANIFEST_FILENAME);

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

let manifest;
try {
  manifest = readChecksumManifest(manifestPath);
} catch (error) {
  console.error(
    `Unable to read migration checksum manifest: ${error instanceof Error ? error.message : String(error)}`,
  );
  console.error(
    "Restore a valid sealed manifest from version control; applied migrations are immutable.",
  );
  process.exit(1);
}
const previous = manifest.migrations;
const previousHelpers = manifest.helpers ?? {};

const files = fs
  .readdirSync(versionsDir, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith(".js"))
  .map((entry) => entry.name)
  .sort();

const helperFiles = listMigrationHelperFiles(migrationsDir);

const malformed = [...Object.entries(previous), ...Object.entries(previousHelpers)]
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

const helpersChanged = [];
const helpersRemoved = Object.keys(previousHelpers)
  .filter((file) => !helperFiles.includes(file))
  .sort();
const helpersMissing = helperFiles
  .filter((file) => !fs.existsSync(path.join(migrationsDir, file)))
  .sort();
const helpersAdded = [];
const helpers = {};
for (const file of helperFiles) {
  const filePath = path.join(migrationsDir, file);
  if (!fs.existsSync(filePath)) continue; // reported via helpersMissing
  const checksum = migrationChecksum(filePath);
  if (Object.hasOwn(previousHelpers, file)) {
    if (previousHelpers[file] !== checksum) helpersChanged.push(file);
    helpers[file] = previousHelpers[file];
  } else {
    helpersAdded.push(file);
    helpers[file] = checksum;
  }
}

if (
  changed.length > 0 ||
  removed.length > 0 ||
  helpersChanged.length > 0 ||
  helpersRemoved.length > 0 ||
  helpersMissing.length > 0
) {
  if (changed.length > 0) {
    console.error(
      "Refusing to reseal modified migration(s): " + changed.join(", "),
    );
  }
  if (removed.length > 0) {
    console.error("Refusing to drop sealed migration(s): " + removed.join(", "));
  }
  if (helpersChanged.length > 0) {
    console.error(
      "Refusing to reseal modified migration helper(s): " +
        helpersChanged.join(", "),
    );
  }
  if (helpersRemoved.length > 0) {
    console.error(
      "Refusing to drop sealed migration helper(s): " +
        helpersRemoved.join(", "),
    );
  }
  if (helpersMissing.length > 0) {
    console.error(
      "Refusing to seal missing migration helper(s) imported by a versioned migration but absent on disk: " +
        helpersMissing.join(", "),
    );
  }
  console.error(
    "Applied migrations are immutable. Restore the sealed files and add a new numbered migration instead.",
  );
  process.exit(1);
}

if (added.length > 0 || helpersAdded.length > 0) {
  const next = {
    schemaVersion: 1,
    migrations,
    helpers,
  };
  fs.writeFileSync(manifestPath, `${JSON.stringify(next, null, 2)}\n`, "utf8");
}
console.log(
  `Migration checksum manifest is sealed (${files.length} migrations, ${added.length} added; ${helperFiles.length} helpers, ${helpersAdded.length} added).`,
);
