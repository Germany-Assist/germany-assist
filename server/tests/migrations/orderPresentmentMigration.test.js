import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "pg";
import { Sequelize } from "sequelize";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_ROOT = path.resolve(__dirname, "../..");
const MIGRATE_SCRIPT = path.join(
  SERVER_ROOT,
  "src/database/migrations/migrate.js",
);
const TEST_ENV_FILE = path.join(SERVER_ROOT, "test.env");
const MIGRATION_MODULE = path.join(
  SERVER_ROOT,
  "src/database/migrations/versions/0019_order_presentment_columns.js",
);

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

function runMigrate(database) {
  const result = spawnSync(process.execPath, [MIGRATE_SCRIPT], {
    cwd: SERVER_ROOT,
    env: { ...runtimeEnv, DB_NAME: database, NODE_ENV: "test" },
    encoding: "utf8",
  });
  if (result.error) throw result.error;
  assert.equal(
    result.status,
    0,
    `migrate failed: ${(result.stderr || "").trim()}`,
  );
  return result;
}

test(
  "0019 backfills presentment columns for existing card-paid orders only",
  { timeout: 180000 },
  async () => {
    const tempDb = `ga_presentment_test_${process.pid}_${Date.now()}`;
    assert.match(tempDb, /^[a-z0-9_]+$/);

    const admin = new Client({
      ...dbConfig("postgres"),
      connectionTimeoutMillis: 5000,
    });
    let dbClient = null;
    let tempSequelize = null;

    try {
      await admin.connect();
      await admin.query(`CREATE DATABASE "${tempDb}"`);
      runMigrate(tempDb);

      dbClient = new Client(dbConfig(tempDb));
      await dbClient.connect();

      // Minimal parent rows so the orders foreign keys are satisfied.
      await dbClient.query(
        `INSERT INTO users (email, created_at, updated_at)
         VALUES ('presentment@migration.test', now(), now())`,
      );
      await dbClient.query(
        `INSERT INTO service_providers (name, email, type, created_at, updated_at)
         VALUES ('Migration Provider', 'mig-provider@presentment.test', 'company', now(), now())`,
      );
      await dbClient.query(
        `INSERT INTO categories (title, label, created_at, updated_at)
         VALUES ('Migration Category', 'migration-category', now(), now())`,
      );
      await dbClient.query(
        `INSERT INTO subcategories (category_id, title, label, created_at, updated_at)
         VALUES (1, 'Migration Subcategory', 'migration-subcategory', now(), now())`,
      );
      await dbClient.query(
        `INSERT INTO services (title, description, user_id, service_provider_id, type, subcategory_id, created_at, updated_at)
         VALUES ('Migration Service', 'Migration service description', 1, 1, 'oneTime', 1, now(), now())`,
      );

      // Simulate rows that existed before the presentment columns existed.
      await dbClient.query(
        `INSERT INTO orders
           (status, user_id, related_id, related_type, service_id,
            service_provider_id, amount, currency, stripe_payment_intent_id,
            created_at, updated_at)
         VALUES
           ('active', 1, 1, 'oneTime', 1, 1, 2500, 'eur', 'pi_3RealCharge', now(), now()),
           ('active', 1, 1, 'oneTime', 1, 1, 25, 'eur', 'pi_dev_fixture', now(), now()),
           ('active', 1, 1, 'oneTime', 1, 1, 10, 'eur', 'pi_test_xyz', now(), now()),
           ('active', 1, 1, 'oneTime', 1, 1, 3000, 'eur', 'credit_abc123', now(), now())`,
      );

      tempSequelize = new Sequelize({
        ...dbConfig(tempDb),
        dialect: "postgres",
        logging: false,
      });
      const migration = (await import(MIGRATION_MODULE)).default;
      await migration.up({ sequelize: tempSequelize });

      const { rows } = await dbClient.query(
        `SELECT stripe_payment_intent_id, presentment_amount, presentment_currency
           FROM orders ORDER BY id`,
      );
      const byIntent = Object.fromEntries(
        rows.map((row) => [row.stripe_payment_intent_id, row]),
      );

      assert.equal(byIntent["pi_3RealCharge"].presentment_amount, 2500);
      assert.equal(byIntent["pi_3RealCharge"].presentment_currency, "eur");
      // Legacy pi_dev_/pi_test_ fixtures stored euros, not cents.
      assert.equal(byIntent["pi_dev_fixture"].presentment_amount, 2500);
      assert.equal(byIntent["pi_test_xyz"].presentment_amount, 1000);
      // Orders without a card charge keep NULL presentment columns.
      assert.equal(byIntent["credit_abc123"].presentment_amount, null);
      assert.equal(byIntent["credit_abc123"].presentment_currency, null);

      // Re-running the migration is a no-op and must not error.
      await migration.up({ sequelize: tempSequelize });
      const after = await dbClient.query(
        `SELECT COUNT(*)::int AS count FROM orders
          WHERE presentment_amount IS NOT NULL`,
      );
      assert.equal(after.rows[0].count, 3);
    } finally {
      if (tempSequelize) await tempSequelize.close().catch(() => {});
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
