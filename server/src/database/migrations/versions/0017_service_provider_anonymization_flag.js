/**
 * Forward repair for existing databases where 0015 was recorded before its
 * `is_anonymized` column was added. Applied migrations are immutable, so the
 * missing column ships as its own idempotent migration.
 */
export default {
  id: "0017_service_provider_anonymization_flag",
  name: "restore service provider anonymization flag on existing databases",
  async up({ sequelize }) {
    await sequelize.query(`
      ALTER TABLE IF EXISTS service_providers
        ADD COLUMN IF NOT EXISTS is_anonymized BOOLEAN NOT NULL DEFAULT false
    `);
  },
};
