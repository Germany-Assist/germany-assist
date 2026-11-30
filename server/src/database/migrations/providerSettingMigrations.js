import { sequelize } from "../../configs/database.js";

/**
 * Idempotent schema additions for real TOTP two-factor authentication on the
 * provider settings table. `sequelize.sync({ alter: true })` also creates these
 * columns, but production deployments that only run migrations need this.
 */
export async function applyProviderSettingMigrations() {
  await sequelize.query(
    `ALTER TABLE IF EXISTS provider_settings
       ADD COLUMN IF NOT EXISTS two_factor_secret VARCHAR(255)`,
  );
  await sequelize.query(
    `ALTER TABLE IF EXISTS provider_settings
       ADD COLUMN IF NOT EXISTS two_factor_recovery_codes JSONB`,
  );
}

export default applyProviderSettingMigrations;
