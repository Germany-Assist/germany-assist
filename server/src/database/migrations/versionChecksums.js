import crypto from "node:crypto";
import fs from "node:fs";

export const CHECKSUM_MANIFEST_FILENAME = "versions.checksums.json";

export function migrationChecksum(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

export function readChecksumManifest(manifestPath) {
  const parsed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  if (
    parsed?.schemaVersion !== 1 ||
    !parsed.migrations ||
    typeof parsed.migrations !== "object" ||
    Array.isArray(parsed.migrations)
  ) {
    throw new Error(`Invalid migration checksum manifest: ${manifestPath}`);
  }
  return parsed;
}
