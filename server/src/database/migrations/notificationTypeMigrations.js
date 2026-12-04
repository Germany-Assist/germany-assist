import { sequelize } from "../../configs/database.js";

/**
 * Idempotent schema additions for typed notifications.
 *
 * The notification centre groups rows by `category` (orders, finance,
 * verification, system), shows a short `tag` chip, an optional headline and
 * an urgency flag. `sequelize.sync({ alter: true })` creates the columns too;
 * this migration backfills existing rows so the new filters and counts are
 * correct on production databases.
 */
export async function applyNotificationTypeMigrations() {
  await sequelize.query(
    `ALTER TABLE IF EXISTS notifications
       ADD COLUMN IF NOT EXISTS title VARCHAR(300)`,
  );
  await sequelize.query(
    `ALTER TABLE IF EXISTS notifications
       ADD COLUMN IF NOT EXISTS category VARCHAR(32)`,
  );
  await sequelize.query(
    `ALTER TABLE IF EXISTS notifications
       ADD COLUMN IF NOT EXISTS tag VARCHAR(64)`,
  );
  await sequelize.query(
    `ALTER TABLE IF EXISTS notifications
       ADD COLUMN IF NOT EXISTS is_urgent BOOLEAN`,
  );

  // Backfill the product category for rows created before categories existed.
  await sequelize.query(
    `UPDATE notifications
        SET category = CASE
          WHEN COALESCE(message, '') ILIKE '%verif%'
            OR COALESCE(message, '') ILIKE '%identity%'
            OR COALESCE(message, '') ILIKE '%document%'
            OR COALESCE(url, '') ILIKE '%verification%'
            THEN 'verification'
          WHEN COALESCE(message, '') ILIKE '%dispute%'
            OR COALESCE(message, '') ILIKE '%order%'
            OR COALESCE(message, '') ILIKE '%service%'
            OR COALESCE(message, '') ILIKE '%delivery%'
            OR COALESCE(message, '') ILIKE '%deadline%'
            OR COALESCE(url, '') ILIKE '%order%'
            OR (metadata->>'orderId') IS NOT NULL
            OR (metadata->>'serviceId') IS NOT NULL
            THEN 'orders'
          WHEN COALESCE(message, '') ILIKE '%payout%'
            OR COALESCE(message, '') ILIKE '%withdraw%'
            OR COALESCE(message, '') ILIKE '%refund%'
            OR COALESCE(message, '') ILIKE '%wallet%'
            OR COALESCE(message, '') ILIKE '%funds%'
            OR COALESCE(message, '') ILIKE '%earning%'
            OR COALESCE(url, '') ILIKE '%finance%'
            THEN 'finance'
          ELSE 'system'
        END
      WHERE category IS NULL OR category = ''`,
  );

  // Backfill a useful chip label for existing rows.
  await sequelize.query(
    `UPDATE notifications
        SET tag = CASE
          WHEN COALESCE(message, '') ILIKE '%dispute%'
            AND COALESCE(message, '') ILIKE '%deadline%'
            THEN 'dispute_deadline'
          WHEN COALESCE(message, '') ILIKE '%dispute%' THEN 'dispute'
          WHEN COALESCE(message, '') ILIKE '%login%'
            OR COALESCE(message, '') ILIKE '%security%' THEN 'security'
          WHEN COALESCE(message, '') ILIKE '%payout%'
            OR COALESCE(message, '') ILIKE '%withdraw%' THEN 'payout'
          WHEN COALESCE(message, '') ILIKE '%refund%' THEN 'refund'
          WHEN COALESCE(message, '') ILIKE '%verif%'
            OR COALESCE(message, '') ILIKE '%identity%' THEN 'verification'
          WHEN COALESCE(message, '') ILIKE '%review%' THEN 'review'
          WHEN COALESCE(message, '') ILIKE '%message%' THEN 'message'
          WHEN COALESCE(message, '') ILIKE '%approved%' THEN 'service_approved'
          WHEN COALESCE(message, '') ILIKE '%rejected%'
            OR COALESCE(message, '') ILIKE '%adjustment%' THEN 'service_rejected'
          WHEN COALESCE(message, '') ILIKE '%cancel%' THEN 'order_cancelled'
          WHEN COALESCE(message, '') ILIKE '%complet%' THEN 'order_completed'
          WHEN COALESCE(message, '') ILIKE '%deliver%' THEN 'delivered'
          WHEN COALESCE(message, '') ILIKE '%accept%' THEN 'order_accepted'
          WHEN COALESCE(message, '') ILIKE '%payment%'
            OR COALESCE(message, '') ILIKE '%paid%' THEN 'payment'
          ELSE category
        END
      WHERE tag IS NULL OR tag = ''`,
  );

  await sequelize.query(
    `UPDATE notifications
        SET is_urgent = (
          type = 'alert'
          OR COALESCE(message, '') ILIKE '%dispute%'
          OR COALESCE(message, '') ILIKE '%urgent%'
          OR COALESCE(message, '') ILIKE '%overdue%'
          OR COALESCE(message, '') ILIKE '%security%'
          OR COALESCE(message, '') ILIKE '%new login%'
        )
      WHERE is_urgent IS NULL`,
  );

  // New rows get sane defaults even if a raw insert bypasses the model hook.
  await sequelize.query(
    `ALTER TABLE IF EXISTS notifications
       ALTER COLUMN category SET DEFAULT 'system'`,
  );
  await sequelize.query(
    `ALTER TABLE IF EXISTS notifications
       ALTER COLUMN is_urgent SET DEFAULT false`,
  );
}

export default applyNotificationTypeMigrations;
