import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { sequelize } from "../../configs/database.js";
import {
  CHECKSUM_MANIFEST_FILENAME,
  listMigrationHelperFiles,
  migrationChecksum,
  readChecksumManifest,
} from "./versionChecksums.js";

/**
 * Versioned, idempotent database migration runner.
 *
 * Migration files live in `./versions/` and are discovered in filename order.
 * Each file must default-export `{ id, name, up }`, where `up` receives
 * `{ sequelize, queryInterface }`. Applied ids and content checksums are
 * recorded in `schema_migrations`; re-running only executes pending migrations
 * and fails fast if an already-applied migration file was edited.
 *
 * Usage:
 *   node src/database/migrations/migrate.js             # apply pending
 *   node src/database/migrations/migrate.js --dry-run   # list would-apply
 *   node src/database/migrations/migrate.js --status    # show full status
 */

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const VERSIONS_DIR = path.join(__dirname, "versions");

const MIGRATIONS_TABLE = "schema_migrations";
const HELPERS_TABLE = "schema_migration_helpers";

export function parseArgs(argv) {
  const args = { dryRun: false, status: false, help: false };
  for (const arg of argv) {
    if (arg === "--dry-run") args.dryRun = true;
    else if (arg === "--status") args.status = true;
    else if (arg === "--help" || arg === "-h") args.help = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return args;
}

export function printHelp() {
  console.log(`Usage: migrate.js [--dry-run] [--status]

  (no flag)  Apply pending migrations and record them in schema_migrations.
  --dry-run  List migrations that would be applied without changing the DB.
  --status   Show every discovered migration as applied or pending.
  --help     Show this message.`);
}

async function migrationsTableExists() {
  const [rows] = await sequelize.query(
    `SELECT EXISTS (
       SELECT 1
         FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name = '${MIGRATIONS_TABLE}'
     ) AS "exists"`,
  );
  return Boolean(rows?.[0]?.exists);
}

async function migrationsTableHasChecksum() {
  const [rows] = await sequelize.query(
    `SELECT EXISTS (
       SELECT 1
         FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = '${MIGRATIONS_TABLE}'
          AND column_name = 'checksum'
     ) AS "exists"`,
  );
  return Boolean(rows?.[0]?.exists);
}

async function ensureMigrationsTable() {
  await sequelize.query(
    `CREATE TABLE IF NOT EXISTS ${MIGRATIONS_TABLE} (
       id VARCHAR(255) PRIMARY KEY,
       name VARCHAR(255) NOT NULL,
       applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
       checksum VARCHAR(64)
     )`,
  );
  await sequelize.query(
    `ALTER TABLE ${MIGRATIONS_TABLE}
       ADD COLUMN IF NOT EXISTS checksum VARCHAR(64)`,
  );
}

async function readAppliedMigrations() {
  if (!(await migrationsTableExists())) return new Map();
  const hasChecksum = await migrationsTableHasChecksum();
  const [rows] = await sequelize.query(
    `SELECT id, name, applied_at${hasChecksum ? ", checksum" : ", NULL::text AS checksum"}
       FROM ${MIGRATIONS_TABLE}
      ORDER BY applied_at ASC, id ASC`,
  );
  return new Map(rows.map((row) => [String(row.id), row]));
}

export async function loadMigrations(versionsDir = VERSIONS_DIR) {
  if (!fs.existsSync(versionsDir)) {
    throw new Error(`Migrations directory not found: ${versionsDir}`);
  }

  const files = fs
    .readdirSync(versionsDir)
    .filter((file) => file.endsWith(".js"))
    .sort();

  const migrations = [];
  const seenIds = new Set();

  for (const file of files) {
    const filePath = path.join(versionsDir, file);
    const url = pathToFileURL(filePath).href;
    const mod = await import(url);
    const migration = mod.default;

    if (!migration || typeof migration !== "object") {
      throw new Error(`${file} must default-export { id, name, up }`);
    }
    if (migration.id === undefined || migration.id === null || String(migration.id).trim() === "") {
      throw new Error(`${file} is missing a migration id`);
    }
    if (typeof migration.name !== "string" || !migration.name.trim()) {
      throw new Error(`${file} is missing a migration name`);
    }
    if (typeof migration.up !== "function") {
      throw new Error(`${file} must export an up({ sequelize, queryInterface }) function`);
    }

    const id = String(migration.id).trim();
    if (seenIds.has(id)) {
      throw new Error(`Duplicate migration id "${id}" (${file})`);
    }
    seenIds.add(id);

    migrations.push({
      ...migration,
      id,
      file,
      checksum: migrationChecksum(filePath),
    });
  }

  return migrations;
}

export function assertAppliedMigrationsUnchanged(migrations, appliedRows) {
  const byId = new Map(migrations.map((migration) => [migration.id, migration]));
  for (const [id, applied] of appliedRows) {
    const migration = byId.get(id);
    if (!migration) {
      throw new Error(
        `Recorded migration ${id} is missing from versions/; applied migrations must stay in place.`,
      );
    }
    if (applied.checksum && applied.checksum !== migration.checksum) {
      throw new Error(
        `Applied migration ${id} was modified after it ran (checksum mismatch). Applied migrations are immutable; add a new numbered migration instead.`,
      );
    }
  }
}

/**
 * Checksums of the schema helpers that versioned migrations import, keyed by
 * filename. Helpers live directly in the migrations directory (see
 * listMigrationHelperFiles); once the importing migration has been applied on
 * an environment, editing a helper only changes what fresh databases receive,
 * so helpers are guarded exactly like the versioned files.
 */
export function helperChecksums(migrationsDir) {
  const files = listMigrationHelperFiles(migrationsDir);
  const missing = files.filter(
    (file) => !fs.existsSync(path.join(migrationsDir, file)),
  );
  if (missing.length > 0) {
    throw new Error(
      `Migration helper(s) imported by versioned migrations are missing from disk: ${missing.join(", ")}. Restore the sealed files; applied migration helpers are immutable.`,
    );
  }
  return new Map(
    files.map((file) => [
      file,
      migrationChecksum(path.join(migrationsDir, file)),
    ]),
  );
}

/**
 * Pre-apply guard: every discovered helper must be sealed in
 * versions.checksums.json and every sealed helper must still match its
 * sealed hash. Fails fast before anything is applied.
 */
export function assertSealedHelpersUnchanged(migrationsDir, currentHelpers = helperChecksums(migrationsDir)) {
  const manifestPath = path.join(migrationsDir, CHECKSUM_MANIFEST_FILENAME);
  if (!fs.existsSync(manifestPath)) {
    throw new Error(
      `Migration checksum manifest missing: ${manifestPath}. Restore it from version control; applied migrations and their helpers are immutable.`,
    );
  }
  const sealed = readChecksumManifest(manifestPath).helpers ?? {};
  for (const file of currentHelpers.keys()) {
    if (!Object.hasOwn(sealed, file)) {
      throw new Error(
        `Migration helper ${file} is not sealed in ${CHECKSUM_MANIFEST_FILENAME}. Run npm run db:seal-migrations to seal new helpers; sealed helpers must not change.`,
      );
    }
  }
  for (const [file, checksum] of Object.entries(sealed)) {
    if (!currentHelpers.has(file)) {
      throw new Error(
        `Sealed migration helper ${file} is missing from disk; applied migration helpers are immutable.`,
      );
    }
    if (currentHelpers.get(file) !== checksum) {
      throw new Error(
        `Migration helper ${file} was modified after sealing (checksum mismatch). Applied migration helpers are immutable; add a new numbered migration instead.`,
      );
    }
  }
}

/**
 * Runtime guard against the database ledger: helpers recorded in
 * schema_migration_helpers must still be present and unchanged. The ledger is
 * written once per environment, so editing a helper together with the
 * manifest cannot silently re-baseline an already-migrated database.
 */
export function assertRecordedHelpersUnchanged(currentHelpers, recordedRows) {
  for (const [file, recorded] of recordedRows) {
    if (!currentHelpers.has(file)) {
      throw new Error(
        `Recorded migration helper ${file} is missing from disk; applied migration helpers must stay in place.`,
      );
    }
    if (recorded && recorded !== currentHelpers.get(file)) {
      throw new Error(
        `Applied migration helper ${file} was modified after it ran (checksum mismatch). Applied migration helpers are immutable; add a new numbered migration instead.`,
      );
    }
  }
}

async function helperLedgerExists() {
  const [rows] = await sequelize.query(
    `SELECT EXISTS (
       SELECT 1
         FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name = '${HELPERS_TABLE}'
     ) AS "exists"`,
  );
  return Boolean(rows?.[0]?.exists);
}

async function ensureHelperLedger() {
  await sequelize.query(
    `CREATE TABLE IF NOT EXISTS ${HELPERS_TABLE} (
       file VARCHAR(255) PRIMARY KEY,
       checksum VARCHAR(64),
       applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
     )`,
  );
}

async function readHelperLedger() {
  if (!(await helperLedgerExists())) return new Map();
  const [rows] = await sequelize.query(
    `SELECT file, checksum FROM ${HELPERS_TABLE} ORDER BY file ASC`,
  );
  return new Map(rows.map((row) => [String(row.file), row.checksum]));
}

function formatAppliedAt(value) {
  if (!value) return "-";
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

export async function runMigrations({
  dryRun = false,
  statusOnly = false,
  versionsDir = VERSIONS_DIR,
  log = console.log,
} = {}) {
  const migrations = await loadMigrations(versionsDir);
  const writesAllowed = !dryRun && !statusOnly;
  const appliedRows = await readAppliedMigrations();
  assertAppliedMigrationsUnchanged(migrations, appliedRows);

  const migrationsDir = path.dirname(versionsDir);
  const currentHelpers = helperChecksums(migrationsDir);
  assertSealedHelpersUnchanged(migrationsDir, currentHelpers);
  const recordedHelpers = await readHelperLedger();
  assertRecordedHelpersUnchanged(currentHelpers, recordedHelpers);

  if (writesAllowed) {
    await ensureMigrationsTable();
    await ensureHelperLedger();
    for (const [file, checksum] of currentHelpers) {
      const recorded = recordedHelpers.get(file);
      if (recorded === undefined) {
        await sequelize.query(
          `INSERT INTO ${HELPERS_TABLE} (file, checksum)
           VALUES ($1, $2)
           ON CONFLICT (file) DO NOTHING`,
          { bind: [file, checksum] },
        );
      } else if (!recorded) {
        await sequelize.query(
          `UPDATE ${HELPERS_TABLE}
              SET checksum = $1
            WHERE file = $2 AND checksum IS NULL`,
          { bind: [checksum, file] },
        );
      }
    }
    for (const migration of migrations) {
      const applied = appliedRows.get(migration.id);
      if (applied && !applied.checksum) {
        await sequelize.query(
          `UPDATE ${MIGRATIONS_TABLE}
              SET checksum = $1
            WHERE id = $2 AND checksum IS NULL`,
          { bind: [migration.checksum, migration.id] },
        );
        applied.checksum = migration.checksum;
      }
    }
  }

  const pending = migrations.filter((m) => !appliedRows.has(m.id));

  if (statusOnly) {
    log(`[migrate] Migration status (${migrations.length} discovered, ${appliedRows.size} recorded):`);
    for (const migration of migrations) {
      const applied = appliedRows.get(migration.id);
      if (applied) {
        log(`  [applied] ${migration.id} — ${migration.name} (${formatAppliedAt(applied.applied_at)})`);
      } else {
        log(`  [pending] ${migration.id} — ${migration.name}`);
      }
    }
    return { applied: [], pending: pending.map((m) => m.id), total: migrations.length };
  }

  if (dryRun) {
    if (pending.length === 0) {
      log(`[migrate] No pending migrations (dry run; ${migrations.length} already applied).`);
    } else {
      log(`[migrate] Dry run — would apply ${pending.length} migration(s):`);
      for (const migration of pending) {
        log(`  [would apply] ${migration.id} — ${migration.name}`);
      }
    }
    return { applied: [], pending: pending.map((m) => m.id), total: migrations.length };
  }

  if (pending.length === 0) {
    log(`[migrate] No pending migrations (${appliedRows.size} already applied).`);
    return { applied: [], pending: [], total: migrations.length };
  }

  const queryInterface = sequelize.getQueryInterface();
  const appliedNow = [];

  for (const migration of pending) {
    log(`[migrate] Applying ${migration.id} — ${migration.name}`);
    try {
      await migration.up({ sequelize, queryInterface });
      await sequelize.query(
        `INSERT INTO ${MIGRATIONS_TABLE} (id, name, applied_at, checksum)
         VALUES ($1, $2, NOW(), $3)
         ON CONFLICT (id) DO NOTHING`,
        { bind: [migration.id, migration.name, migration.checksum] },
      );
    } catch (error) {
      throw new Error(
        `Migration ${migration.id} (${migration.file}) failed: ${error?.message || error}`,
        { cause: error },
      );
    }
    appliedNow.push(migration.id);
  }

  log(
    `[migrate] Applied ${appliedNow.length} migration(s); ${appliedRows.size + appliedNow.length} total recorded.`,
  );
  return { applied: appliedNow, pending: [], total: migrations.length };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  try {
    await sequelize.authenticate();
    await runMigrations({ dryRun: args.dryRun, statusOnly: args.status });
  } finally {
    await sequelize.close();
  }
}

const invokedPath = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : "";
if (invokedPath === import.meta.url) {
  main().catch((error) => {
    console.error(`[migrate] FAILED: ${error?.message || error}`);
    process.exitCode = 1;
  });
}
