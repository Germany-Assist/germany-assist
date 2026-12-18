import { sequelize as defaultSequelize } from "../../../configs/database.js";

/**
 * Affiliate program foundation (ADR 0014):
 *
 * - adds the `affiliate` role to the user_roles role enum and `Affiliate` to
 *   the related_type enum;
 * - adds `affiliate_commission` / `affiliate_payout` to the ledger kind enum;
 * - creates affiliate_profiles, affiliate_commissions, affiliate_payout_batches
 *   and affiliate_invites;
 * - adds users.referred_by_affiliate_id for first-touch referral attribution;
 * - drops the retired client_invites table (owner-confirmed cleanup; the
 *   /join/:code flow has returned 410/"retired" since before this change and
 *   the active /join/team/:token provider team flow uses provider_team_invites,
 *   which is untouched).
 *
 * Every statement is idempotent so the migration can run against a fresh
 * database created by the model sync and against existing installations.
 * Enum values are located by an existing label instead of a hard-coded type
 * name so the migration does not depend on Sequelize's naming details.
 */
export default {
  id: "0021_affiliate_program",
  name: "affiliate program schema and retired client_invites cleanup",
  async up({ sequelize = defaultSequelize } = {}) {
    // --- Enum values -------------------------------------------------------
    // user_roles.role += 'affiliate' (located via the 'client' label, which
    // only exists on the role enum).
    await sequelize.query(`
      DO $$
      DECLARE enum_name text;
      BEGIN
        SELECT t.typname INTO enum_name
          FROM pg_type t
          JOIN pg_enum e ON e.enumtypid = t.oid
         WHERE e.enumlabel = 'service_provider_root'
         LIMIT 1;
        IF enum_name IS NOT NULL THEN
          EXECUTE format('ALTER TYPE %I ADD VALUE IF NOT EXISTS %L', enum_name, 'affiliate');
        END IF;
      END $$;
    `);

    // user_roles.related_type += 'Affiliate' (located via the 'Employer'
    // label, which only exists on the related_type enum).
    await sequelize.query(`
      DO $$
      DECLARE enum_name text;
      BEGIN
        SELECT t.typname INTO enum_name
          FROM pg_type t
          JOIN pg_enum e ON e.enumtypid = t.oid
         WHERE e.enumlabel = 'Employer'
         LIMIT 1;
        IF enum_name IS NOT NULL THEN
          EXECUTE format('ALTER TYPE %I ADD VALUE IF NOT EXISTS %L', enum_name, 'Affiliate');
        END IF;
      END $$;
    `);

    // ledger_entries.kind += 'affiliate_commission', 'affiliate_payout'
    // (located via the 'provider_earning' label).
    await sequelize.query(`
      DO $$
      DECLARE enum_name text;
      BEGIN
        SELECT t.typname INTO enum_name
          FROM pg_type t
          JOIN pg_enum e ON e.enumtypid = t.oid
         WHERE e.enumlabel = 'provider_earning'
         LIMIT 1;
        IF enum_name IS NOT NULL THEN
          EXECUTE format('ALTER TYPE %I ADD VALUE IF NOT EXISTS %L', enum_name, 'affiliate_commission');
          EXECUTE format('ALTER TYPE %I ADD VALUE IF NOT EXISTS %L', enum_name, 'affiliate_payout');
        END IF;
      END $$;
    `);

    // --- New enum types ----------------------------------------------------
    await sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_type WHERE typname = 'enum_affiliate_profiles_status'
        ) THEN
          CREATE TYPE enum_affiliate_profiles_status AS ENUM (
            'active', 'suspended', 'terminated'
          );
        END IF;
      END $$;
    `);
    await sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_type WHERE typname = 'enum_affiliate_commissions_status'
        ) THEN
          CREATE TYPE enum_affiliate_commissions_status AS ENUM (
            'pending', 'payable', 'paid', 'clawed_back'
          );
        END IF;
      END $$;
    `);
    await sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_type WHERE typname = 'enum_affiliate_payout_batches_status'
        ) THEN
          CREATE TYPE enum_affiliate_payout_batches_status AS ENUM (
            'pending', 'processing', 'paid', 'failed', 'skipped'
          );
        END IF;
      END $$;
    `);
    await sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_type WHERE typname = 'enum_affiliate_invites_status'
        ) THEN
          CREATE TYPE enum_affiliate_invites_status AS ENUM (
            'pending', 'accepted', 'revoked'
          );
        END IF;
      END $$;
    `);

    // --- Tables --------------------------------------------------------------
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS affiliate_profiles (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        referral_code VARCHAR(32) NOT NULL,
        commission_rate NUMERIC(5, 4) NOT NULL DEFAULT 0.01,
        status enum_affiliate_profiles_status NOT NULL DEFAULT 'active',
        payout_method JSONB,
        cookie_days INTEGER NOT NULL DEFAULT 30,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );
    `);
    await sequelize.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS affiliate_profiles_user_id_unique
        ON affiliate_profiles (user_id)
    `);
    await sequelize.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS affiliate_profiles_referral_code_unique
        ON affiliate_profiles (referral_code)
    `);

    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS affiliate_payout_batches (
        id SERIAL PRIMARY KEY,
        affiliate_profile_id INTEGER NOT NULL,
        period_month VARCHAR(7) NOT NULL,
        amount_cents INTEGER NOT NULL,
        currency VARCHAR(3) NOT NULL DEFAULT 'eur',
        status enum_affiliate_payout_batches_status NOT NULL DEFAULT 'pending',
        reference VARCHAR(64),
        admin_note TEXT,
        paid_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS affiliate_payout_batches_profile_idx
        ON affiliate_payout_batches (affiliate_profile_id)
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS affiliate_payout_batches_status_idx
        ON affiliate_payout_batches (status)
    `);
    await sequelize.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS affiliate_payout_batches_reference_unique
        ON affiliate_payout_batches (reference)
        WHERE reference IS NOT NULL
    `);
    // One batch per affiliate per period month keeps the monthly cron
    // idempotent.
    await sequelize.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS affiliate_payout_batches_period_unique
        ON affiliate_payout_batches (affiliate_profile_id, period_month)
    `);

    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS affiliate_commissions (
        id SERIAL PRIMARY KEY,
        affiliate_profile_id INTEGER NOT NULL,
        order_id INTEGER NOT NULL,
        client_user_id INTEGER NOT NULL,
        order_gross_cents INTEGER NOT NULL,
        commission_rate NUMERIC(5, 4) NOT NULL,
        amount_cents INTEGER NOT NULL,
        currency VARCHAR(3) NOT NULL DEFAULT 'eur',
        status enum_affiliate_commissions_status NOT NULL DEFAULT 'pending',
        paid_at TIMESTAMP WITH TIME ZONE,
        payout_batch_id INTEGER,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );
    `);
    // One commission per order: the idempotency guarantee for commission
    // creation inside releaseOrderToPayout.
    await sequelize.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS affiliate_commissions_order_id_unique
        ON affiliate_commissions (order_id)
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS affiliate_commissions_profile_idx
        ON affiliate_commissions (affiliate_profile_id)
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS affiliate_commissions_status_idx
        ON affiliate_commissions (status)
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS affiliate_commissions_batch_idx
        ON affiliate_commissions (payout_batch_id)
    `);

    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS affiliate_invites (
        id SERIAL PRIMARY KEY,
        code VARCHAR(32) NOT NULL,
        email VARCHAR(255),
        commission_rate NUMERIC(5, 4),
        status enum_affiliate_invites_status NOT NULL DEFAULT 'pending',
        created_by_admin_id INTEGER,
        accepted_at TIMESTAMP WITH TIME ZONE,
        affiliate_profile_id INTEGER,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );
    `);
    await sequelize.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS affiliate_invites_code_unique
        ON affiliate_invites (code)
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS affiliate_invites_status_idx
        ON affiliate_invites (status)
    `);

    // --- Attribution column on users ----------------------------------------
    await sequelize.query(`
      ALTER TABLE IF EXISTS users
        ADD COLUMN IF NOT EXISTS referred_by_affiliate_id INTEGER
    `);
    await sequelize.query(`
      DO $$
      BEGIN
        IF to_regclass('public.users') IS NOT NULL THEN
          CREATE INDEX IF NOT EXISTS users_referred_by_affiliate_id_idx
            ON users (referred_by_affiliate_id);
        END IF;
      END $$;
    `);

    // --- Retired client_invites cleanup (owner-confirmed 2026-12-18) --------
    await sequelize.query(`DROP TABLE IF EXISTS client_invites`);
  },
};
