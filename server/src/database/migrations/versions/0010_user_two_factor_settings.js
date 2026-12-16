import { sequelize as defaultSequelize } from "../../../configs/database.js";

/**
 * TOTP two-factor settings for admin/super_admin user accounts.
 *
 * Idempotent so it is safe both on a fresh database and on existing
 * installations. No hard FK is declared here so the migration can run on a
 * fresh database before/without the Users table; the application enforces the
 * one-setting-per-user invariant with the unique index below.
 */
export default {
  id: "0010_user_two_factor_settings",
  name: "create user two factor settings",
  async up({ sequelize = defaultSequelize } = {}) {
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS user_two_factor_settings (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        two_factor_enabled BOOLEAN NOT NULL DEFAULT FALSE,
        two_factor_method VARCHAR(32) NOT NULL DEFAULT 'none',
        two_factor_secret VARCHAR(255),
        two_factor_recovery_codes JSONB,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      )
    `);
    await sequelize.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS user_two_factor_settings_user_id_unique
        ON user_two_factor_settings (user_id)
    `);
  },
};
