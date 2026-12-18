import { sequelize as defaultSequelize } from "../../../configs/database.js";

/**
 * Employer portal Phase 1 schema (ADR 0015):
 *
 * - user_roles.related_type enum: adds 'EmployerProfile' and removes the
 *   legacy 'Employer' value (the legacy Employer model is deleted).
 * - events.actor_type enum: removes the legacy 'employer' value.
 * - asset_types.owner_type enum: removes the legacy 'employer' value.
 * - creates employer_profiles, employer_invites, job_posts and introductions;
 * - adds user_profiles.open_to_work / open_to_work_since (candidate-search
 *   opt-in, default off);
 * - drops the legacy employers table.
 *
 * Every statement is idempotent so the migration runs both against a fresh
 * database (where 0001_baseline_schema has already created the current models
 * via sequelize.sync, so most steps are no-ops) and against existing
 * installations (where the legacy enum values and the employers table are
 * still present). Enum types are located through information_schema (the column
 * that uses them) rather than hard-coded names, and value lists are rebuilt
 * from the labels actually present so no other value is lost.
 *
 * Enum-value removal requires recreating the Postgres type (ALTER TYPE has no
 * DROP VALUE). Each of the three affected types is used by exactly one column
 * with no default, so the column is bridged to text, the type recreated, and
 * the column converted back. Referencing rows are cleaned first: related_type
 * is nullable so a lingering 'Employer' maps to NULL; actor_type/owner_type are
 * NOT NULL so legacy 'employer' rows (test-seed artifacts only) are deleted.
 */

// Recreate the enum type backing `table.column` without `removeLabel`,
// optionally adding `addLabel`. Preserves every other existing label in order.
async function recreateEnumValue(sequelize, { table, column, removeLabel, addLabel = null, nullOnRemove = false }) {
  const [colRows] = await sequelize.query(
    `SELECT udt_name FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = $1 AND column_name = $2`,
    { bind: [table, column] },
  );
  const enumName = colRows?.[0]?.udt_name;
  if (!enumName || !String(enumName).startsWith("enum_")) return; // not an enum column / table missing

  const [labelRows] = await sequelize.query(
    `SELECT e.enumlabel FROM pg_enum e
       JOIN pg_type t ON e.enumtypid = t.oid
      WHERE t.typname = $1 ORDER BY e.enumsortorder`,
    { bind: [enumName] },
  );
  const labels = labelRows.map((r) => r.enumlabel);
  const hasRemove = labels.includes(removeLabel);
  const hasAdd = addLabel ? labels.includes(addLabel) : true;
  if (!hasRemove && hasAdd) return; // already in the desired state

  const nextLabels = labels.filter((l) => l !== removeLabel);
  if (addLabel && !nextLabels.includes(addLabel)) nextLabels.push(addLabel);
  const valuesSql = nextLabels.map((l) => `'${String(l).replace(/'/g, "''")}'`).join(", ");

  // Clean referencing rows before the type no longer accepts the old label.
  if (hasRemove) {
    if (nullOnRemove) {
      await sequelize.query(
        `UPDATE "${table}" SET "${column}" = NULL WHERE "${column}"::text = $1`,
        { bind: [removeLabel] },
      );
    } else {
      await sequelize.query(
        `DELETE FROM "${table}" WHERE "${column}"::text = $1`,
        { bind: [removeLabel] },
      );
    }
  }

  // Bridge the column to text so the type can be dropped and recreated.
  await sequelize.query(
    `ALTER TABLE "${table}" ALTER COLUMN "${column}" TYPE text USING "${column}"::text`,
  );
  await sequelize.query(`DROP TYPE "${enumName}"`);
  await sequelize.query(`CREATE TYPE "${enumName}" AS ENUM (${valuesSql})`);
  const using = nullOnRemove
    ? `(CASE WHEN "${column}" = '${String(removeLabel).replace(/'/g, "''")}' THEN NULL ELSE "${column}" END)`
    : `"${column}"`;
  await sequelize.query(
    `ALTER TABLE "${table}" ALTER COLUMN "${column}" TYPE "${enumName}" USING ${using}::"${enumName}"`,
  );
}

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
  id: "0022_employer_portal",
  name: "employer portal phase 1 schema and legacy employer cleanup",
  async up({ sequelize = defaultSequelize } = {}) {
    // --- Enum value changes on existing columns ---------------------------
    // related_type: add 'EmployerProfile', remove legacy 'Employer' (nullable).
    await recreateEnumValue(sequelize, {
      table: "user_roles",
      column: "related_type",
      removeLabel: "Employer",
      addLabel: "EmployerProfile",
      nullOnRemove: true,
    });
    // events.actor_type: remove legacy 'employer' (NOT NULL -> delete rows).
    await recreateEnumValue(sequelize, {
      table: "events",
      column: "actor_type",
      removeLabel: "employer",
    });
    // asset_types.owner_type: remove legacy 'employer' (NOT NULL -> delete rows).
    await recreateEnumValue(sequelize, {
      table: "asset_types",
      column: "owner_type",
      removeLabel: "employer",
    });

    // --- New enum types for the new tables ---------------------------------
    await createEnumType(sequelize, "enum_employer_profiles_billing_status", ["none", "active", "past_due", "suspended"]);
    await createEnumType(sequelize, "enum_employer_invites_status", ["pending", "accepted", "revoked", "expired"]);
    await createEnumType(sequelize, "enum_job_posts_employment_type", ["full_time", "part_time", "contract", "internship", "ausbildung"]);
    await createEnumType(sequelize, "enum_job_posts_german_level_required", ["none", "a1", "a2", "b1", "b2", "c1", "c2"]);
    await createEnumType(sequelize, "enum_job_posts_english_level_required", ["none", "a1", "a2", "b1", "b2", "c1", "c2"]);
    await createEnumType(sequelize, "enum_job_posts_status", ["draft", "active", "paused", "closed"]);
    await createEnumType(sequelize, "enum_introductions_source", ["contact_request", "direct_message"]);
    await createEnumType(sequelize, "enum_introductions_status", ["sent", "accepted", "declined", "in_conversation", "hired", "closed"]);
    await createEnumType(sequelize, "enum_introductions_fee_status", ["none", "pending", "invoiced", "paid", "waived"]);

    // --- New tables ---------------------------------------------------------
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS employer_profiles (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        company_name VARCHAR(200) NOT NULL,
        about TEXT,
        website VARCHAR(255),
        logo_url TEXT,
        city VARCHAR(120),
        industry VARCHAR(120),
        is_verified BOOLEAN NOT NULL DEFAULT FALSE,
        billing_status enum_employer_profiles_billing_status NOT NULL DEFAULT 'none',
        plan_type VARCHAR(50),
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        deleted_at TIMESTAMP WITH TIME ZONE
      );
    `);
    await sequelize.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS employer_profiles_user_id_unique
        ON employer_profiles (user_id)
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS employer_profiles_company_name_idx
        ON employer_profiles (company_name)
    `);

    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS employer_invites (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) NOT NULL,
        token_hash VARCHAR(64) NOT NULL,
        company_name VARCHAR(200) NOT NULL,
        status enum_employer_invites_status NOT NULL DEFAULT 'pending',
        invited_by_user_id INTEGER NOT NULL,
        accepted_by_user_id INTEGER,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        last_sent_at TIMESTAMP WITH TIME ZONE,
        accepted_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        deleted_at TIMESTAMP WITH TIME ZONE
      );
    `);
    await sequelize.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS employer_invites_token_hash_unique
        ON employer_invites (token_hash)
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS employer_invites_email_idx
        ON employer_invites (email)
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS employer_invites_status_idx
        ON employer_invites (status)
    `);

    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS job_posts (
        id UUID PRIMARY KEY,
        employer_profile_id INTEGER NOT NULL,
        title VARCHAR(200) NOT NULL,
        description TEXT NOT NULL,
        profession_category VARCHAR(120),
        employment_type enum_job_posts_employment_type,
        location VARCHAR(120),
        salary_min INTEGER,
        salary_max INTEGER,
        german_level_required enum_job_posts_german_level_required NOT NULL DEFAULT 'none',
        english_level_required enum_job_posts_english_level_required NOT NULL DEFAULT 'none',
        status enum_job_posts_status NOT NULL DEFAULT 'draft',
        views_count INTEGER NOT NULL DEFAULT 0,
        created_by_user_id INTEGER,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        deleted_at TIMESTAMP WITH TIME ZONE
      );
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS job_posts_employer_profile_id_idx
        ON job_posts (employer_profile_id)
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS job_posts_status_idx
        ON job_posts (status)
    `);

    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS introductions (
        id UUID PRIMARY KEY,
        employer_profile_id INTEGER NOT NULL,
        candidate_user_id INTEGER NOT NULL,
        job_post_id UUID,
        source enum_introductions_source NOT NULL,
        status enum_introductions_status NOT NULL DEFAULT 'sent',
        message TEXT,
        employer_notes TEXT,
        fee_amount NUMERIC(10, 2),
        fee_status enum_introductions_fee_status NOT NULL DEFAULT 'none',
        fee_description VARCHAR(255),
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS introductions_employer_profile_id_idx
        ON introductions (employer_profile_id)
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS introductions_candidate_user_id_idx
        ON introductions (candidate_user_id)
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS introductions_status_idx
        ON introductions (status)
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS introductions_job_post_id_idx
        ON introductions (job_post_id)
    `);

    // --- Candidate-search opt-in on user_profiles ---------------------------
    await sequelize.query(`
      ALTER TABLE IF EXISTS user_profiles
        ADD COLUMN IF NOT EXISTS open_to_work BOOLEAN NOT NULL DEFAULT FALSE
    `);
    await sequelize.query(`
      ALTER TABLE IF EXISTS user_profiles
        ADD COLUMN IF NOT EXISTS open_to_work_since TIMESTAMP WITH TIME ZONE
    `);

    // --- Legacy employers table cleanup -------------------------------------
    await sequelize.query(`DROP TABLE IF EXISTS employers`);
  },
};
