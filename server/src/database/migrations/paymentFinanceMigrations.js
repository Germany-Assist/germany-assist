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
}

export default applyPaymentFinanceMigrations;
