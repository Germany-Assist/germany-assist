import { sequelize as defaultSequelize } from "../../../configs/database.js";

/**
 * Server-side signup legal acceptance evidence on users.
 *
 * Columns:
 * - terms_accepted_at: when the user accepted the Terms of Service
 * - terms_version: version identifier of the accepted Terms of Service
 * - privacy_accepted_at: when the user accepted the Privacy Policy
 * - privacy_version: version identifier of the accepted Privacy Policy
 * - age_confirmed_at: when the user attested to being 18 or older
 *
 * Idempotent so it runs against both fresh and existing databases. Legacy
 * rows keep NULL values because no acceptance evidence existed before this
 * migration.
 */
export default {
  id: "0016_signup_legal_acceptance",
  name: "persist signup terms, privacy and age acceptance evidence",
  async up({ sequelize = defaultSequelize } = {}) {
    await sequelize.query(`
      ALTER TABLE IF EXISTS users
        ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMP WITH TIME ZONE,
        ADD COLUMN IF NOT EXISTS terms_version VARCHAR(32),
        ADD COLUMN IF NOT EXISTS privacy_accepted_at TIMESTAMP WITH TIME ZONE,
        ADD COLUMN IF NOT EXISTS privacy_version VARCHAR(32),
        ADD COLUMN IF NOT EXISTS age_confirmed_at TIMESTAMP WITH TIME ZONE
    `);
  },
};
