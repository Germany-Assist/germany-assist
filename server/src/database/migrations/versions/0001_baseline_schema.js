/**
 * Baseline schema for a completely empty database.
 *
 * Uses `sequelize.sync()` without `alter` to create tables and enum types from
 * current models. Existing databases (production/staging) already have the
 * core `users` table; they are left untouched and rely on the idempotent
 * follow-up migrations to add columns/enum values.
 */
export default {
  id: "0001_baseline_schema",
  name: "baseline schema for a fresh database",
  async up({ sequelize }) {
    await import("../../index.js");

    const [rows] = await sequelize.query(
      `SELECT EXISTS (
         SELECT 1
           FROM information_schema.tables
          WHERE table_schema = 'public'
            AND table_name IN ('users', 'Users')
       ) AS "exists"`,
    );
    if (rows?.[0]?.exists) return;

    await sequelize.sync();
  },
};
