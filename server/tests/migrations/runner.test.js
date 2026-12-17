import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_ROOT = path.resolve(__dirname, "../..");
const MIGRATE_SCRIPT = path.join(
  SERVER_ROOT,
  "src/database/migrations/migrate.js",
);
const VERSIONS_DIR = path.join(
  SERVER_ROOT,
  "src/database/migrations/versions",
);
const STARTUP_FILE = path.join(SERVER_ROOT, "src/bootstrap/startup.js");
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

test(
  "fresh empty database migrates once, is idempotent, and records schema_migrations",
  { timeout: 180000 },
  async () => {
    const tempDb = `ga_migrate_test_${process.pid}_${Date.now()}`;
    assert.match(tempDb, /^[a-z0-9_]+$/);

    const admin = new Client({
      ...dbConfig("postgres"),
      connectionTimeoutMillis: 5000,
    });
    let dbClient = null;

    try {
      await admin.connect();
      await admin.query(`CREATE DATABASE "${tempDb}"`);

      const dryRun = runMigrate(tempDb, ["--dry-run"]);
      assertMigrationOk(dryRun, "dry-run");
      assert.match(dryRun.stdout, /0001_baseline_schema/);
      assert.match(dryRun.stdout, /would apply/i);

      dbClient = new Client(dbConfig(tempDb));
      await dbClient.connect();
      const dryRunTable = await dbClient.query(
        `SELECT to_regclass('public.schema_migrations') AS table_name`,
      );
      assert.equal(
        dryRunTable.rows[0].table_name,
        null,
        "dry-run must not create schema_migrations",
      );
      await dbClient.end();
      dbClient = null;

      const first = runMigrate(tempDb);
      assertMigrationOk(first, "first migrate");
      assert.match(first.stdout, /Applying 0001_baseline_schema/);

      const migrationFiles = fs
        .readdirSync(VERSIONS_DIR)
        .filter((file) => file.endsWith(".js"))
        .sort();
      assert.ok(migrationFiles.length >= 9);

      dbClient = new Client(dbConfig(tempDb));
      await dbClient.connect();

      const columns = await dbClient.query(
        `SELECT column_name
           FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = 'schema_migrations'`,
      );
      assert.deepEqual(
        columns.rows.map((row) => row.column_name).sort(),
        ["applied_at", "checksum", "id", "name"],
      );

      const firstRows = await dbClient.query(
        `SELECT id, name, applied_at::text AS applied_at, checksum
           FROM schema_migrations
          ORDER BY id`,
      );
      assert.equal(firstRows.rowCount, migrationFiles.length);
      assert.ok(
        firstRows.rows.some((row) => row.id === "0001_baseline_schema"),
      );
      for (const row of firstRows.rows) {
        assert.ok(row.id);
        assert.ok(row.name);
        assert.ok(row.applied_at);
        assert.match(row.checksum, /^[0-9a-f]{64}$/);
      }

      const usersTable = await dbClient.query(
        `SELECT to_regclass('public.users') AS table_name`,
      );
      assert.ok(usersTable.rows[0].table_name);
      const badges = await dbClient.query(
        `SELECT COUNT(*)::int AS count FROM badges`,
      );
      assert.ok(badges.rows[0].count > 0);

      const second = runMigrate(tempDb);
      assertMigrationOk(second, "second migrate");
      assert.match(second.stdout, /No pending migrations/);

      const secondRows = await dbClient.query(
        `SELECT id, name, applied_at::text AS applied_at, checksum
           FROM schema_migrations
          ORDER BY id`,
      );
      assert.deepEqual(secondRows.rows, firstRows.rows);

      const status = runMigrate(tempDb, ["--status"]);
      assertMigrationOk(status, "status");
      assert.match(status.stdout, /\[applied\] 0001_baseline_schema/);
      assert.doesNotMatch(status.stdout, /\[pending\]/);

      const originalChecksum = firstRows.rows.find(
        (row) => row.id === "0001_baseline_schema",
      ).checksum;
      await dbClient.query(
        `UPDATE schema_migrations SET checksum = NULL WHERE id = '0001_baseline_schema'`,
      );

      const legacyStatus = runMigrate(tempDb, ["--status"]);
      assertMigrationOk(legacyStatus, "legacy status");
      assert.match(legacyStatus.stdout, /\[applied\] 0001_baseline_schema/);
      const legacyDryRun = runMigrate(tempDb, ["--dry-run"]);
      assertMigrationOk(legacyDryRun, "legacy dry-run");
      assert.match(legacyDryRun.stdout, /No pending migrations/);

      const afterReadOnly = await dbClient.query(
        `SELECT checksum FROM schema_migrations WHERE id = '0001_baseline_schema'`,
      );
      assert.equal(
        afterReadOnly.rows[0].checksum,
        null,
        "status and dry-run must not backfill checksums",
      );

      const backfillRun = runMigrate(tempDb);
      assertMigrationOk(backfillRun, "legacy backfill run");
      assert.match(backfillRun.stdout, /No pending migrations/);

      const backfilledRows = await dbClient.query(
        `SELECT id, name, applied_at::text AS applied_at, checksum
           FROM schema_migrations
          ORDER BY id`,
      );
      assert.deepEqual(backfilledRows.rows, firstRows.rows);
      assert.equal(
        backfilledRows.rows.find((row) => row.id === "0001_baseline_schema")
          .checksum,
        originalChecksum,
      );

      await dbClient.end();
      dbClient = null;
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
      await admin
        .query(`DROP DATABASE IF EXISTS "${tempDb}"`)
        .catch(() => {});
      await admin.end().catch(() => {});
    }
  },
);

test("applied migration checksum changes are rejected", async () => {
  const { assertAppliedMigrationsUnchanged } = await import(
    "../../src/database/migrations/migrate.js"
  );
  const migrations = [
    { id: "0017_example", file: "0017_example.js", checksum: "a".repeat(64) },
  ];
  assert.doesNotThrow(() =>
    assertAppliedMigrationsUnchanged(
      migrations,
      new Map([["0017_example", { id: "0017_example", checksum: null }]]),
    ),
  );
  assert.doesNotThrow(() =>
    assertAppliedMigrationsUnchanged(
      migrations,
      new Map([
        ["0017_example", { id: "0017_example", checksum: "a".repeat(64) }],
      ]),
    ),
  );
  assert.throws(
    () =>
      assertAppliedMigrationsUnchanged(
        migrations,
        new Map([
          ["0017_example", { id: "0017_example", checksum: "b".repeat(64) }],
        ]),
      ),
    /checksum mismatch/i,
  );
  assert.throws(
    () =>
      assertAppliedMigrationsUnchanged(
        migrations,
        new Map([["0099_missing", { id: "0099_missing", checksum: null }]]),
      ),
    /missing from versions/i,
  );
});

test("startup only opts into sync({ alter: true }) for dev/test with DB_SYNC_ALTER=true", async () => {
  const { shouldAlterSchema } = await import(
    "../../src/bootstrap/startup.js"
  );

  assert.equal(
    shouldAlterSchema({ NODE_ENV: "production", DB_SYNC_ALTER: "true" }),
    false,
  );
  assert.equal(
    shouldAlterSchema({ NODE_ENV: "staging", DB_SYNC_ALTER: "true" }),
    false,
  );
  assert.equal(shouldAlterSchema({ NODE_ENV: "dev" }), false);
  assert.equal(shouldAlterSchema({ NODE_ENV: "test" }), false);
  assert.equal(
    shouldAlterSchema({ NODE_ENV: "dev", DB_SYNC_ALTER: "false" }),
    false,
  );
  assert.equal(
    shouldAlterSchema({ NODE_ENV: "dev", DB_SYNC_ALTER: "true" }),
    true,
  );
  assert.equal(
    shouldAlterSchema({ NODE_ENV: "test", DB_SYNC_ALTER: "TRUE" }),
    true,
  );

  const source = fs.readFileSync(STARTUP_FILE, "utf8");
  const alterCalls =
    source.match(/await\s+sequelize\.sync\(\{\s*alter:\s*true\s*\}\)/g) || [];
  assert.equal(alterCalls.length, 1, "only one guarded sync alter call expected");
  assert.match(
    source,
    /if\s*\(shouldAlterSchema\(\)\)\s*\{[\s\S]*?await\s+sequelize\.sync\(\{\s*alter:\s*true\s*\}\)[\s\S]*?\}/,
  );
  assert.match(source, /DB_SYNC_ALTER/);
  assert.doesNotMatch(
    source,
    /applySpecMigrations|applySpecEnums|applyProviderEventMigrations|badgeService/,
  );
});
