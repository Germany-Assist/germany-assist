import { sequelize } from "../../configs/database.js";

/**
 * Idempotent schema additions for the marketplace-integrity work: order
 * lifecycle fields, client verification, typed provider credentials, event
 * recordings/comments, chat routing, ledger and badges.
 *
 * `sequelize.sync({ alter: true })` creates most of these, but enum expansion
 * and unique indexes are safer to state explicitly.
 */
async function ensureEnumValue(typeHint, value) {
  const [rows] = await sequelize.query(
    `SELECT t.typname AS name
       FROM pg_type t
       JOIN pg_enum e ON e.enumtypid = t.oid
      WHERE e.enumlabel = $1
      LIMIT 1`,
    { bind: [typeHint] },
  );
  if (!rows.length) return;
  const name = rows[0].name;
  await sequelize.query(`ALTER TYPE "${name}" ADD VALUE IF NOT EXISTS '${value}'`);
}

export async function applySpecEnums() {
  try {
    await ensureEnumValue("freelancer", "school");
  } catch {
    // Enum already contains the value or the type is managed differently.
  }
  try {
    await ensureEnumValue("refund", "refund_card");
  } catch {
    // Enum already contains the value or the type is managed differently.
  }
  try {
    await ensureEnumValue("buyer_won", "partial_refund");
  } catch {
    // Enum already contains the value or the type is managed differently.
  }
}

export async function applySpecMigrations() {
  // Order lifecycle
  await sequelize.query(
    `ALTER TABLE IF EXISTS orders
       ADD COLUMN IF NOT EXISTS acceptance_deadline TIMESTAMPTZ,
       ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ,
       ADD COLUMN IF NOT EXISTS declined_at TIMESTAMPTZ,
       ADD COLUMN IF NOT EXISTS decline_reason TEXT,
       ADD COLUMN IF NOT EXISTS due_at TIMESTAMPTZ,
       ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ,
       ADD COLUMN IF NOT EXISTS review_ends_at TIMESTAMPTZ,
       ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
       ADD COLUMN IF NOT EXISTS cancellation_reason TEXT,
       ADD COLUMN IF NOT EXISTS cancellation_requested_at TIMESTAMPTZ,
       ADD COLUMN IF NOT EXISTS cancellation_requested_by VARCHAR(16),
       ADD COLUMN IF NOT EXISTS first_response_at TIMESTAMPTZ`,
  );

  // Users / profiles
  await sequelize.query(
    `ALTER TABLE IF EXISTS users
       ADD COLUMN IF NOT EXISTS identity_verified BOOLEAN NOT NULL DEFAULT false,
       ADD COLUMN IF NOT EXISTS identity_verified_at TIMESTAMPTZ,
       ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMPTZ`,
  );
  await sequelize.query(
    `ALTER TABLE IF EXISTS user_profiles
       ADD COLUMN IF NOT EXISTS background VARCHAR(24),
       ADD COLUMN IF NOT EXISTS objective VARCHAR(24),
       ADD COLUMN IF NOT EXISTS readiness VARCHAR(24),
       ADD COLUMN IF NOT EXISTS german_level VARCHAR(8),
       ADD COLUMN IF NOT EXISTS english_level VARCHAR(8),
       ADD COLUMN IF NOT EXISTS city VARCHAR(120)`,
  );

  // Providers
  await sequelize.query(
    `ALTER TABLE IF EXISTS service_providers
       ADD COLUMN IF NOT EXISTS legal_name VARCHAR(200),
       ADD COLUMN IF NOT EXISTS registration_number VARCHAR(80),
       ADD COLUMN IF NOT EXISTS vat_id VARCHAR(40),
       ADD COLUMN IF NOT EXISTS legal_address VARCHAR(255),
       ADD COLUMN IF NOT EXISTS city VARCHAR(120),
       ADD COLUMN IF NOT EXISTS country VARCHAR(80),
       ADD COLUMN IF NOT EXISTS timezone VARCHAR(64)`,
  );

  // Chat routing
  await sequelize.query(
    `ALTER TABLE IF EXISTS chats
       ADD COLUMN IF NOT EXISTS context VARCHAR(16) NOT NULL DEFAULT 'general',
       ADD COLUMN IF NOT EXISTS timeline_id INTEGER`,
  );

  // Verification credentials
  await sequelize.query(
    `ALTER TABLE IF EXISTS verification_requests
       ADD COLUMN IF NOT EXISTS credential_key VARCHAR(64),
       ADD COLUMN IF NOT EXISTS is_primary BOOLEAN NOT NULL DEFAULT true`,
  );
  // Every category request is a main category now. The former primary/secondary
  // split is retired, so normalise legacy rows that were stored as secondary.
  await sequelize.query(
    `UPDATE verification_requests SET is_primary = true WHERE is_primary = false`,
  );

  // Events
  await sequelize.query(
    `ALTER TABLE IF EXISTS provider_events
       ADD COLUMN IF NOT EXISTS recording_url TEXT,
       ADD COLUMN IF NOT EXISTS recording_published_at TIMESTAMPTZ`,
  );
  // Event recording lifecycle tracking (ADR-ENG-EVENTS-RECORDING-01 D1/D2)
  await sequelize.query(
    `ALTER TABLE IF EXISTS provider_events
       ADD COLUMN IF NOT EXISTS recording_reminder_sent_at TIMESTAMPTZ,
       ADD COLUMN IF NOT EXISTS recording_reminder_count INTEGER NOT NULL DEFAULT 0,
       ADD COLUMN IF NOT EXISTS recording_escalated_at TIMESTAMPTZ`,
  );

  // Event comments
  await sequelize.query(
    `ALTER TABLE IF EXISTS comments
       ALTER COLUMN post_id DROP NOT NULL`,
  );
  await sequelize.query(
    `ALTER TABLE IF EXISTS comments
       ADD COLUMN IF NOT EXISTS event_id INTEGER`,
  );

  // Unique ledger reference for retry-safe posting.
  await sequelize.query(
    `CREATE UNIQUE INDEX IF NOT EXISTS ledger_entries_reference_key
       ON ledger_entries (reference)
       WHERE reference IS NOT NULL`,
  );

  // Provider team membership state and invitation hashing.
  await sequelize.query(
    `ALTER TABLE IF EXISTS user_roles
       ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true,
       ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMPTZ`,
  );
  await sequelize.query(
    `ALTER TABLE IF EXISTS provider_team_invites
       ADD COLUMN IF NOT EXISTS token_hash VARCHAR(64),
       ADD COLUMN IF NOT EXISTS access_level VARCHAR(32) NOT NULL DEFAULT 'operations',
       ADD COLUMN IF NOT EXISTS status VARCHAR(32) NOT NULL DEFAULT 'pending',
       ADD COLUMN IF NOT EXISTS invited_by_user_id INTEGER,
       ADD COLUMN IF NOT EXISTS accepted_by_user_id INTEGER,
       ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ,
       ADD COLUMN IF NOT EXISTS last_sent_at TIMESTAMPTZ,
       ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ`,
  );
  await sequelize.query(`
    DO $$
    BEGIN
      IF to_regclass('public.provider_team_invites') IS NOT NULL THEN
        CREATE UNIQUE INDEX IF NOT EXISTS provider_team_invites_pending_email_unique
          ON provider_team_invites (service_provider_id, lower(email))
          WHERE status = 'pending' AND deleted_at IS NULL;
      END IF;
    END $$;
  `);
}

export default applySpecMigrations;
