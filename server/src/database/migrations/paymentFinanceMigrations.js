import { sequelize } from "../../configs/database.js";

/**
 * Idempotent schema additions for the dispute and withdrawal finance flow.
 * `sequelize.sync({ alter: true })` usually creates these columns, but the
 * unique constraint on disputes.order_id must be dropped explicitly so a
 * client can reopen a dispute after cancelling one.
 */
export async function applyPaymentFinanceMigrations() {
  await sequelize.query(
    `ALTER TABLE IF EXISTS disputes
       ADD COLUMN IF NOT EXISTS resolution_note TEXT`,
  );
  await sequelize.query(
    `ALTER TABLE IF EXISTS disputes
       ADD COLUMN IF NOT EXISTS resolved_by INTEGER`,
  );
  await sequelize.query(
    `ALTER TABLE IF EXISTS disputes
       ADD COLUMN IF NOT EXISTS refund_id VARCHAR(255)`,
  );
  await sequelize.query(
    `ALTER TABLE IF EXISTS disputes
       ADD COLUMN IF NOT EXISTS refund_status VARCHAR(32)`,
  );
  await sequelize.query(
    `ALTER TABLE IF EXISTS disputes
       ADD COLUMN IF NOT EXISTS provider_response_attachments JSONB`,
  );
  await sequelize.query(
    `ALTER TABLE IF EXISTS withdrawals
       ADD COLUMN IF NOT EXISTS payout_reference VARCHAR(64)`,
  );
  await sequelize.query(
    `ALTER TABLE IF EXISTS disputes
       DROP CONSTRAINT IF EXISTS disputes_order_id_key`,
  );
  await sequelize.query(
    `CREATE UNIQUE INDEX IF NOT EXISTS disputes_order_id_key ON disputes (order_id)`,
  );
  await sequelize.query(
    `ALTER TABLE IF EXISTS orders
       ADD COLUMN IF NOT EXISTS acceptance_reminder_sent_at TIMESTAMP WITH TIME ZONE`,
  );
  await sequelize.query(
    `ALTER TABLE IF EXISTS orders
       ADD COLUMN IF NOT EXISTS deadline_reminder_sent_at TIMESTAMP WITH TIME ZONE`,
  );
  await sequelize.query(
    `ALTER TABLE IF EXISTS orders
       ADD COLUMN IF NOT EXISTS cancelled_by VARCHAR(16),
       ADD COLUMN IF NOT EXISTS refund_method VARCHAR(16),
       ADD COLUMN IF NOT EXISTS refunded_at TIMESTAMP WITH TIME ZONE,
       ADD COLUMN IF NOT EXISTS review_reminder_sent_at TIMESTAMP WITH TIME ZONE,
       ADD COLUMN IF NOT EXISTS overdue_reminder_sent_at TIMESTAMP WITH TIME ZONE`,
  );
  await sequelize.query(
    `ALTER TABLE IF EXISTS disputes
       ADD COLUMN IF NOT EXISTS client_attachments JSONB,
       ADD COLUMN IF NOT EXISTS client_response TEXT,
       ADD COLUMN IF NOT EXISTS client_response_attachments JSONB,
       ADD COLUMN IF NOT EXISTS history JSONB NOT NULL DEFAULT '[]'::jsonb,
       ADD COLUMN IF NOT EXISTS response_deadline TIMESTAMP WITH TIME ZONE,
       ADD COLUMN IF NOT EXISTS reopen_count INTEGER NOT NULL DEFAULT 0,
       ADD COLUMN IF NOT EXISTS resolution_amount NUMERIC(12, 2)`,
  );
  await sequelize.query(`
    DO $$
    DECLARE enum_name text;
    BEGIN
      SELECT t.typname INTO enum_name
        FROM pg_type t
        JOIN pg_enum e ON e.enumtypid = t.oid
       WHERE e.enumlabel = 'buyer_won'
       LIMIT 1;
      IF enum_name IS NOT NULL THEN
        EXECUTE format('ALTER TYPE %I ADD VALUE IF NOT EXISTS %L', enum_name, 'partial_refund');
      END IF;
    END $$;
  `);
}

export default applyPaymentFinanceMigrations;
