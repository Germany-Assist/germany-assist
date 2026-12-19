import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const CHECKSUM_MANIFEST_FILENAME = "versions.checksums.json";

export function migrationChecksum(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function isPlainMap(value) {
  return value && typeof value === "object" && !Array.isArray(value);
}

export function readChecksumManifest(manifestPath) {
  const parsed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  if (
    parsed?.schemaVersion !== 1 ||
    !isPlainMap(parsed.migrations) ||
    (parsed.helpers !== undefined && !isPlainMap(parsed.helpers))
  ) {
    throw new Error(`Invalid migration checksum manifest: ${manifestPath}`);
  }
  return parsed;
}

/**
 * Schema helpers consumed by versioned migrations.
 *
 * Versioned migrations import apply-time DDL helpers that live directly in
 * server/src/database/migrations/ (for example specMigrations.js, imported by
 * 0002_spec_enums and 0008_spec_schema). Once the importing migration has been
 * applied on an environment, editing such a helper only changes what FRESH
 * databases receive — already-migrated environments never re-run it, so the
 * two drift apart silently. Helpers are therefore sealed in the checksum
 * manifest exactly like the versioned files, and schema changes must ship as
 * new numbered migrations instead.
 *
 * Only direct imports that resolve to files inside the migrations directory
 * itself are helpers. Imports that resolve elsewhere (configs/database.js,
 * services, the model registry) are runtime code and stay mutable.
 */
export function listMigrationHelperFiles(migrationsDir) {
  const versionsDir = path.join(migrationsDir, "versions");
  if (!fs.existsSync(versionsDir)) return [];
  const migrationsRoot = path.resolve(migrationsDir);
  const helpers = new Set();
  const files = fs
    .readdirSync(versionsDir)
    .filter((file) => file.endsWith(".js"))
    .sort();
  for (const file of files) {
    const source = fs.readFileSync(path.join(versionsDir, file), "utf8");
    const importPattern = /(?:from\s*|import\s*)"([^"]+)"/g;
    for (const match of source.matchAll(importPattern)) {
      const specifier = match[1];
      if (!specifier.startsWith(".")) continue;
      const resolved = path.resolve(versionsDir, specifier);
      if (path.dirname(resolved) !== migrationsRoot) continue;
      if (!resolved.endsWith(".js")) continue;
      helpers.add(path.basename(resolved));
    }
  }
  return [...helpers].sort();
}
