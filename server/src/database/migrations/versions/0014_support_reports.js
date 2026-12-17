import { sequelize as defaultSequelize } from "../../../configs/database.js";

/**
 * Persisted support tickets. Reports are created before notification emails
 * are sent and are never deleted, so delivery failures never lose a report.
 * Idempotent for fresh and existing databases.
 */
export default {
  id: "0014_support_reports",
  name: "create support reports table",
  async up({ sequelize = defaultSequelize } = {}) {
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS support_reports (
        id SERIAL PRIMARY KEY,
        reference VARCHAR(32) NOT NULL UNIQUE,
        reporter_user_id INTEGER NOT NULL,
        reporter_role VARCHAR(64) NOT NULL,
        provider_id INTEGER,
        category VARCHAR(32) NOT NULL,
        subject VARCHAR(200) NOT NULL,
        message TEXT NOT NULL,
        source_path VARCHAR(300),
        order_id VARCHAR(64),
        service_id VARCHAR(64),
        context JSONB,
        status VARCHAR(20) NOT NULL DEFAULT 'received'
          CHECK (status IN ('received', 'in_review', 'resolved')),
        internal_note TEXT,
        resolved_at TIMESTAMP WITH TIME ZONE,
        notification_failed_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );
    `);
    await sequelize.query(
      `CREATE INDEX IF NOT EXISTS support_reports_reporter_user_id_idx
         ON support_reports (reporter_user_id)`,
    );
    await sequelize.query(
      `CREATE INDEX IF NOT EXISTS support_reports_status_idx
         ON support_reports (status)`,
    );
    await sequelize.query(
      `CREATE INDEX IF NOT EXISTS support_reports_created_at_idx
         ON support_reports (created_at)`,
    );
  },
};
