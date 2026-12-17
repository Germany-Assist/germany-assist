import { sequelize as defaultSequelize } from "../../../configs/database.js";

/**
 * Account deletion requests, immediate deactivation flag, final-balance
 * withdrawal flag, audit-log ownership columns and account-deletion token
 * enum values.
 *
 * Every statement is idempotent so the migration can run against a fresh
 * database created by the model sync and against existing installations.
 */
export default {
  id: "0015_account_deletion_requests",
  name: "account deletion requests, deactivation and final-balance withdrawal",
  async up({ sequelize = defaultSequelize } = {}) {
    await sequelize.query(`
      ALTER TABLE IF EXISTS users
        ADD COLUMN IF NOT EXISTS is_deactivated BOOLEAN NOT NULL DEFAULT false
    `);

    await sequelize.query(`
      ALTER TABLE IF EXISTS withdrawals
        ADD COLUMN IF NOT EXISTS is_final_balance BOOLEAN NOT NULL DEFAULT false
    `);

    await sequelize.query(`
      ALTER TABLE IF EXISTS service_providers
        ADD COLUMN IF NOT EXISTS is_anonymized BOOLEAN NOT NULL DEFAULT false
    `);

    await sequelize.query(`
      ALTER TABLE IF EXISTS provider_settings
        ADD COLUMN IF NOT EXISTS two_factor_updated_at TIMESTAMP WITH TIME ZONE
    `);

    await sequelize.query(`
      ALTER TABLE IF EXISTS audit_logs
        ALTER COLUMN order_id DROP NOT NULL
    `);
    await sequelize.query(`
      ALTER TABLE IF EXISTS audit_logs
        ADD COLUMN IF NOT EXISTS entity_type VARCHAR(64),
        ADD COLUMN IF NOT EXISTS entity_id INTEGER
    `);
    await sequelize.query(`
      DO $$
      BEGIN
        IF to_regclass('public.audit_logs') IS NOT NULL THEN
          CREATE INDEX IF NOT EXISTS audit_logs_entity_type_entity_id
            ON audit_logs (entity_type, entity_id);
        END IF;
      END $$;
    `);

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
            'accountDeletionOtp'
          );
          EXECUTE format(
            'ALTER TYPE %I ADD VALUE IF NOT EXISTS %L',
            token_enum,
            'accountDeletionCancel'
          );
        END IF;
      END $$;
    `);

    await sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_type
           WHERE typname = 'enum_account_deletion_requests_status'
        ) THEN
          CREATE TYPE enum_account_deletion_requests_status AS ENUM (
            'scheduled',
            'blocked',
            'cancelled',
            'completed'
          );
        END IF;
      END $$;
    `);

    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS account_deletion_requests (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        status enum_account_deletion_requests_status NOT NULL DEFAULT 'scheduled',
        reason_category VARCHAR(32) NOT NULL,
        reason_text VARCHAR(500),
        requested_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        scheduled_for TIMESTAMP WITH TIME ZONE NOT NULL,
        blocked_at TIMESTAMP WITH TIME ZONE,
        blocked_reason TEXT,
        cancelled_at TIMESTAMP WITH TIME ZONE,
        cancelled_by VARCHAR(32),
        cancelled_by_admin_id INTEGER,
        completed_at TIMESTAMP WITH TIME ZONE,
        admin_note TEXT,
        reminder_sent_at TIMESTAMP WITH TIME ZONE,
        metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS account_deletion_requests_user_id_idx
        ON account_deletion_requests (user_id)
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS account_deletion_requests_status_idx
        ON account_deletion_requests (status)
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS account_deletion_requests_scheduled_for_idx
        ON account_deletion_requests (scheduled_for)
    `);
    await sequelize.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS account_deletion_requests_active_user_unique
        ON account_deletion_requests (user_id)
        WHERE status IN ('scheduled', 'blocked')
    `);
  },
};
