import { sequelize as defaultSequelize } from "../../../configs/database.js";

/**
 * Per-user credit reservations serialise credit spending across concurrent
 * checkout attempts and Stripe webhooks. Idempotent for fresh and existing
 * databases.
 */
export default {
  id: "0012_credit_reservations",
  name: "create credit reservations table",
  async up({ sequelize = defaultSequelize } = {}) {
    await sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_type WHERE typname = 'enum_credit_reservations_status'
        ) THEN
          CREATE TYPE enum_credit_reservations_status AS ENUM (
            'reserved',
            'consumed',
            'released'
          );
        END IF;
      END $$;
    `);
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS credit_reservations (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        order_id INTEGER,
        payment_intent_id VARCHAR(255),
        reference VARCHAR(255) NOT NULL,
        idempotency_key VARCHAR(255),
        amount_euros NUMERIC(12, 2) NOT NULL DEFAULT 0,
        currency VARCHAR(3) NOT NULL DEFAULT 'eur',
        status enum_credit_reservations_status NOT NULL DEFAULT 'reserved',
        expires_at TIMESTAMP WITH TIME ZONE,
        consumed_at TIMESTAMP WITH TIME ZONE,
        released_at TIMESTAMP WITH TIME ZONE,
        release_reason VARCHAR(255),
        metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );
    `);
    await sequelize.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS credit_reservations_reference_key
         ON credit_reservations (reference)`,
    );
    await sequelize.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS credit_reservations_user_idempotency_key
         ON credit_reservations (user_id, idempotency_key)`,
    );
    await sequelize.query(
      `CREATE INDEX IF NOT EXISTS credit_reservations_user_status_idx
         ON credit_reservations (user_id, status)`,
    );
    await sequelize.query(
      `CREATE INDEX IF NOT EXISTS credit_reservations_payment_intent_idx
         ON credit_reservations (payment_intent_id)`,
    );
  },
};
