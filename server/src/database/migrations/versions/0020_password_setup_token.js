import { sequelize as defaultSequelize } from "../../../configs/database.js";

/**
 * First-time password setup for Google-only accounts: adds the purpose-bound
 * `passwordSetup` value to the token type enum. Setup codes are stored only as
 * SHA-256 hashes with a 10-minute expiry and are never reusable for login,
 * reset, deletion or another user.
 *
 * Every statement is idempotent so the migration can run against a fresh
 * database created by the model sync and against existing installations.
 * Applied migrations remain immutable; later fixes need a new numbered file.
 */
export default {
  id: "0020_password_setup_token",
  name: "add passwordSetup token type",
  async up({ sequelize = defaultSequelize } = {}) {
    await sequelize.query(`
      DO $$
      DECLARE token_enum text;
      BEGIN
        SELECT t.typname INTO token_enum
          FROM pg_type t
          JOIN pg_enum e ON e.enumtypid = t.oid
         WHERE e.enumlabel = 'emailVerification'
         LIMIT 1;
        IF token_enum IS NOT NULL THEN
          EXECUTE format(
            'ALTER TYPE %I ADD VALUE IF NOT EXISTS %L',
            token_enum,
            'passwordSetup'
          );
        END IF;
      END $$;
    `);
  },
};
