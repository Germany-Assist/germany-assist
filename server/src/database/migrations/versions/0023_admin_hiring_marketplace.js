import { sequelize as defaultSequelize } from "../../../configs/database.js";

/**
 * Admin hiring marketplace oversight metadata (ADR 0017):
 *
 * - job_posts: + moderated_status enum('none','flagged') default 'none'
 *   and + moderation_note TEXT — admin flag/pause/close moderation without
 *   destroying employer data (D1). Admins never delete job posts.
 * - employer_invites: + personalised_message TEXT (D3 invite-centre note
 *   rendered in the invite email) and + auto_verify BOOLEAN default TRUE
 *   (ADR 0016 D1 data model, landed together with this ADR because 0016 has
 *   not shipped; see ADR 0017 §3.2.3/§4.1).
 * - employer_profiles: + verified_via enum('admin_invite','manual_review',
 *   'self_service'), + verified_by_user_id INTEGER, + verified_at — the
 *   audit trail for auto-verification on invite accept (ADR 0016 §3.3.2).
 * - introductions: + admin_note TEXT — super_admin oversight note on a
 *   hire/introduction (ADR 0017 §3.2.6/§5). Employer notes stay private and
 *   are never returned by the admin endpoints.
 *
 * Every statement is idempotent so the migration runs both against a fresh
 * database and against existing installations.
 */

async function createEnumType(sequelize, name, labels) {
  await sequelize.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = '${name}') THEN
        CREATE TYPE "${name}" AS ENUM (${labels.map((l) => `'${l}'`).join(", ")});
      END IF;
    END $$;
  `);
}

export default {
  id: "0023_admin_hiring_marketplace",
  name: "admin hiring marketplace oversight metadata",
  async up({ sequelize = defaultSequelize } = {}) {
    // --- New enum types -----------------------------------------------------
    await createEnumType(sequelize, "enum_job_posts_moderated_status", ["none", "flagged"]);
    await createEnumType(sequelize, "enum_employer_profiles_verified_via", [
      "admin_invite",
      "manual_review",
      "self_service",
    ]);

    // --- Job post moderation (D1) -------------------------------------------
    await sequelize.query(`
      ALTER TABLE IF EXISTS job_posts
        ADD COLUMN IF NOT EXISTS moderated_status enum_job_posts_moderated_status NOT NULL DEFAULT 'none'
    `);
    await sequelize.query(`
      ALTER TABLE IF EXISTS job_posts
        ADD COLUMN IF NOT EXISTS moderation_note TEXT
    `);

    // --- Invite centre (D3) ---------------------------------------------------
    await sequelize.query(`
      ALTER TABLE IF EXISTS employer_invites
        ADD COLUMN IF NOT EXISTS personalised_message TEXT
    `);
    await sequelize.query(`
      ALTER TABLE IF EXISTS employer_invites
        ADD COLUMN IF NOT EXISTS auto_verify BOOLEAN NOT NULL DEFAULT TRUE
    `);

    // --- Employer verification audit trail (ADR 0016 D1, landed together) -----
    await sequelize.query(`
      ALTER TABLE IF EXISTS employer_profiles
        ADD COLUMN IF NOT EXISTS verified_via enum_employer_profiles_verified_via
    `);
    await sequelize.query(`
      ALTER TABLE IF EXISTS employer_profiles
        ADD COLUMN IF NOT EXISTS verified_by_user_id INTEGER
    `);
    await sequelize.query(`
      ALTER TABLE IF EXISTS employer_profiles
        ADD COLUMN IF NOT EXISTS verified_at TIMESTAMP WITH TIME ZONE
    `);

    // --- Admin oversight note on introductions (D5/D6) -------------------------
    await sequelize.query(`
      ALTER TABLE IF EXISTS introductions
        ADD COLUMN IF NOT EXISTS admin_note TEXT
    `);
  },
};
