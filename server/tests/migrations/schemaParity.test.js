import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_ROOT = path.resolve(__dirname, "../..");
const MIGRATE_SCRIPT = path.join(
  SERVER_ROOT,
  "src/database/migrations/migrate.js",
);
const MIGRATIONS_DIR = path.join(SERVER_ROOT, "src/database/migrations");
const TEST_ENV_FILE = path.join(SERVER_ROOT, "test.env");

function parseEnvFile(file) {
  if (!fs.existsSync(file)) return {};
  const env = {};
  for (const rawLine of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!match) continue;
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[match[1]] = value;
  }
  return env;
}

const fileEnv = parseEnvFile(TEST_ENV_FILE);
for (const [key, value] of Object.entries(fileEnv)) {
  if (process.env[key] === undefined) process.env[key] = value;
}
const runtimeEnv = { ...fileEnv, ...process.env };

function dbConfig(database) {
  return {
    host: runtimeEnv.DB_HOST || "localhost",
    port: Number(runtimeEnv.DB_PORT || 5432),
    user: runtimeEnv.DB_USERNAME,
    password: runtimeEnv.DB_PASSWORD,
    database,
  };
}

function runMigrate(database, args = []) {
  const result = spawnSync(process.execPath, [MIGRATE_SCRIPT, ...args], {
    cwd: SERVER_ROOT,
    env: {
      ...runtimeEnv,
      DB_NAME: database,
      NODE_ENV: runtimeEnv.NODE_ENV || "test",
    },
    encoding: "utf8",
  });
  if (result.error) throw result.error;
  return result;
}

function assertMigrationOk(result, label) {
  assert.equal(
    result.status,
    0,
    `${label} failed (exit ${result.status}): ${(result.stderr || "").trim()}`,
  );
}

async function withTempDatabase(fn) {
  const tempDb = `ga_parity_test_${process.pid}_${Date.now()}`;
  assert.match(tempDb, /^[a-z0-9_]+$/);
  const admin = new Client({
    ...dbConfig("postgres"),
    connectionTimeoutMillis: 5000,
  });
  let dbClient = null;
  try {
    await admin.connect();
    await admin.query(`CREATE DATABASE "${tempDb}"`);
    dbClient = new Client(dbConfig(tempDb));
    await dbClient.connect();
    await fn({ tempDb, dbClient });
  } finally {
    if (dbClient) await dbClient.end().catch(() => {});
    await admin
      .query(
        `SELECT pg_terminate_backend(pid)
           FROM pg_stat_activity
          WHERE datname = $1 AND pid <> pg_backend_pid()`,
        [tempDb],
      )
      .catch(() => {});
    await admin.query(`DROP DATABASE IF EXISTS "${tempDb}"`).catch(() => {});
    await admin.end().catch(() => {});
  }
}

async function tableColumns(dbClient) {
  const { rows } = await dbClient.query(
    `SELECT table_name, column_name
       FROM information_schema.columns
      WHERE table_schema = 'public'`,
  );
  const columns = new Map();
  for (const row of rows) {
    if (!columns.has(row.table_name)) columns.set(row.table_name, new Set());
    columns.get(row.table_name).add(row.column_name);
  }
  return columns;
}

/**
 * Model-to-schema parity: every persisted model attribute must map to a real
 * column on a database built purely from the versioned migrations. This is
 * the guard that catches "model field added without a migration" before it
 * reaches an environment as a 500 on every query that selects the model.
 */
async function modelSchemaDrift(dbClient) {
  const { sequelize } = await import("../../src/configs/database.js");
  await import("../../src/database/index.js");
  const columns = await tableColumns(dbClient);
  const issues = [];
  for (const [name, model] of Object.entries(sequelize.models)) {
    const tableName =
      typeof model.getTableName() === "string"
        ? model.getTableName()
        : model.getTableName().tableName;
    const tableColumnsSet = columns.get(tableName);
    if (!tableColumnsSet) {
      issues.push(`${name}: table ${tableName} missing`);
      continue;
    }
    for (const [attribute, definition] of Object.entries(
      model.rawAttributes,
    )) {
      if (definition.type && definition.type.key === "VIRTUAL") continue;
      const field = definition.field || attribute;
      if (!tableColumnsSet.has(field)) {
        issues.push(`${name}.${attribute} -> column ${tableName}.${field} missing`);
      }
    }
  }
  return issues;
}

test(
  "fresh migrated database matches every model attribute and records the helper ledger",
  { timeout: 180000 },
  async () => {
    await withTempDatabase(async ({ tempDb, dbClient }) => {
      const first = runMigrate(tempDb);
      assertMigrationOk(first, "first migrate");

      const issues = await modelSchemaDrift(dbClient);
      assert.deepEqual(
        issues,
        [],
        "model attributes must all exist as columns after running the versioned migrations",
      );

      // Incident regression: the recording lifecycle columns that broke the
      // public /events page on staging when they only existed in an edited
      // helper of an already-applied migration.
      const columns = await tableColumns(dbClient);
      for (const column of [
        "recording_reminder_sent_at",
        "recording_reminder_count",
        "recording_escalated_at",
      ]) {
        assert.ok(
          columns.get("provider_events")?.has(column),
          `provider_events.${column} must exist after migrations`,
        );
      }
      const select = await dbClient.query(
        `SELECT recording_reminder_sent_at, recording_reminder_count, recording_escalated_at
           FROM provider_events LIMIT 1`,
      );
      assert.equal(select.rowCount, 0);

      const ledger = await dbClient.query(
        `SELECT file, checksum FROM schema_migration_helpers ORDER BY file`,
      );
      assert.ok(ledger.rowCount >= 9, "helper ledger must record every schema helper");
      for (const row of ledger.rows) {
        assert.match(row.checksum, /^[0-9a-f]{64}$/);
      }
      assert.ok(
        ledger.rows.some((row) => row.file === "specMigrations.js"),
        "specMigrations.js must be ledger-recorded",
      );

      const second = runMigrate(tempDb);
      assertMigrationOk(second, "second migrate");
      assert.match(second.stdout, /No pending migrations/);
    });
  },
);

test(
  "0025_event_recording_lifecycle repairs a drifted provider_events table",
  { timeout: 180000 },
  async () => {
    await withTempDatabase(async ({ tempDb, dbClient }) => {
      assertMigrationOk(runMigrate(tempDb), "first migrate");

      // Reproduce the staging incident state: migrations up to 0024 applied,
      // the recording lifecycle columns missing.
      await dbClient.query(
        `ALTER TABLE provider_events
           DROP COLUMN IF EXISTS recording_reminder_sent_at,
           DROP COLUMN IF EXISTS recording_reminder_count,
           DROP COLUMN IF EXISTS recording_escalated_at`,
      );
      await dbClient.query(
        `DELETE FROM schema_migrations WHERE id = '0025_event_recording_lifecycle'`,
      );
      const drifted = await modelSchemaDrift(dbClient);
      assert.ok(
        drifted.some((issue) => issue.includes("recording_reminder_sent_at")),
        "drift simulation must actually remove the columns",
      );

      const repair = runMigrate(tempDb);
      assertMigrationOk(repair, "repair migrate");
      assert.match(repair.stdout, /Applying 0025_event_recording_lifecycle/);

      const issues = await modelSchemaDrift(dbClient);
      assert.deepEqual(issues, [], "repair migration must restore parity");

      // Retry-safe: running again is a no-op.
      const again = runMigrate(tempDb);
      assertMigrationOk(again, "repeat migrate");
      assert.match(again.stdout, /No pending migrations/);
    });
  },
);

test("sealed migration helpers are verified against the manifest", async () => {
  const { assertSealedHelpersUnchanged } = await import(
    "../../src/database/migrations/migrate.js"
  );
  const { migrationChecksum } = await import(
    "../../src/database/migrations/versionChecksums.js"
  );

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ga-helper-seal-"));
  try {
    fs.mkdirSync(path.join(dir, "versions"));
    fs.writeFileSync(
      path.join(dir, "versions", "0001_example.js"),
      'import "../helperA.js";\n// migration\n',
    );
    fs.writeFileSync(path.join(dir, "helperA.js"), "// helper v1\n");
    const manifestPath = path.join(dir, "versions.checksums.json");
    const writeManifest = (helpers) =>
      fs.writeFileSync(
        manifestPath,
        JSON.stringify({ schemaVersion: 1, migrations: {}, helpers }),
      );

    // Unsealed discovered helper is rejected.
    writeManifest({});
    assert.throws(
      () => assertSealedHelpersUnchanged(dir),
      /not sealed/,
    );

    // Sealed and unchanged passes.
    const checksumV1 = migrationChecksum(path.join(dir, "helperA.js"));
    writeManifest({ "helperA.js": checksumV1 });
    assert.doesNotThrow(() => assertSealedHelpersUnchanged(dir));

    // Editing a sealed helper is rejected.
    fs.writeFileSync(path.join(dir, "helperA.js"), "// helper v2\n");
    assert.throws(
      () => assertSealedHelpersUnchanged(dir),
      /modified after sealing/,
    );

    // Removing a sealed helper is rejected.
    fs.writeFileSync(path.join(dir, "helperA.js"), "// helper v1\n");
    writeManifest({ "helperA.js": checksumV1, "helperGone.js": "a".repeat(64) });
    assert.throws(
      () => assertSealedHelpersUnchanged(dir),
      /missing from disk/,
    );

    // A missing manifest fails fast.
    fs.rmSync(manifestPath);
    assert.throws(() => assertSealedHelpersUnchanged(dir), /manifest missing/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("recorded helper checksum changes are rejected", async () => {
  const { assertRecordedHelpersUnchanged } = await import(
    "../../src/database/migrations/migrate.js"
  );
  const current = new Map([["specMigrations.js", "a".repeat(64)]]);
  assert.doesNotThrow(() =>
    assertRecordedHelpersUnchanged(current, new Map()),
  );
  assert.doesNotThrow(() =>
    assertRecordedHelpersUnchanged(
      current,
      new Map([["specMigrations.js", "a".repeat(64)]]),
    ),
  );
  // Legacy rows without a checksum are backfilled, not rejected.
  assert.doesNotThrow(() =>
    assertRecordedHelpersUnchanged(
      current,
      new Map([["specMigrations.js", null]]),
    ),
  );
  assert.throws(
    () =>
      assertRecordedHelpersUnchanged(
        current,
        new Map([["specMigrations.js", "b".repeat(64)]]),
      ),
    /modified after it ran/,
  );
  assert.throws(
    () =>
      assertRecordedHelpersUnchanged(
        new Map(),
        new Map([["specMigrations.js", "a".repeat(64)]]),
      ),
    /missing from disk/,
  );
});
