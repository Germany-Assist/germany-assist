import { sequelize } from "../../configs/database.js";

/**
 * Lightweight, idempotent schema fixes for tables that predate the current
 * Sequelize model definitions. `sequelize.sync({ alter: true })` adds new
 * columns but does not reliably drop NOT NULL constraints, so this migration
 * makes platform events (created by admins, not providers) nullable.
 */
export async function applyProviderEventMigrations() {
  await sequelize.query(
    `ALTER TABLE IF EXISTS provider_events
       ALTER COLUMN service_provider_id DROP NOT NULL`,
  );
  await sequelize.query(
    `ALTER TABLE IF EXISTS provider_events
       ADD COLUMN IF NOT EXISTS created_by_user_id INTEGER`,
  );
  await sequelize.query(
    `CREATE INDEX IF NOT EXISTS provider_events_created_by_user_id
       ON provider_events (created_by_user_id)`,
  );
  await sequelize.query(
    `ALTER TABLE IF EXISTS provider_events
       ADD COLUMN IF NOT EXISTS end_time VARCHAR(5)`,
  );
  await sequelize.query(
    `ALTER TABLE IF EXISTS event_registrations
       ADD COLUMN IF NOT EXISTS reminder_24_sent_at TIMESTAMPTZ,
       ADD COLUMN IF NOT EXISTS reminder_1_sent_at TIMESTAMPTZ`,
  );
}

export default applyProviderEventMigrations;
