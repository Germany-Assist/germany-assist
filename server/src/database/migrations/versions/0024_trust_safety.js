import { sequelize as defaultSequelize } from "../../../configs/database.js";

/**
 * Trust & Safety foundation (ADR 0013): suspicious-activity signals, the
 * configurable alert rules that tune detection thresholds, and the computed
 * per-entity risk scores the admin panel reads.
 *
 * Privacy-by-design: signals store entity references and computed metadata
 * only — never raw message content. Open/dismissed signals are purged after a
 * 90-day rolling window by the safety cron; confirmed/escalated cases are
 * retained indefinitely for enforcement records.
 *
 * Idempotent for fresh and existing databases.
 */
export default {
  id: "0024_trust_safety",
  name: "create trust and safety tables",
  async up({ sequelize = defaultSequelize } = {}) {
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS safety_signals (
        id UUID PRIMARY KEY,
        signal_type VARCHAR(32) NOT NULL CHECK (signal_type IN (
          'contact_share', 'payment_steering', 'cancellation_after_chat',
          'review_burst', 'velocity_anomaly', 'multi_account',
          'chargeback_spike', 'self_dealing'
        )),
        severity VARCHAR(16) NOT NULL CHECK (severity IN (
          'low', 'medium', 'high', 'critical'
        )),
        entity_type VARCHAR(32) NOT NULL CHECK (entity_type IN (
          'user', 'order', 'chat', 'review', 'service_provider'
        )),
        entity_id VARCHAR(64) NOT NULL,
        actor_user_id INTEGER,
        subject_user_id INTEGER,
        metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
        score DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK (score >= 0 AND score <= 1),
        status VARCHAR(16) NOT NULL DEFAULT 'open' CHECK (status IN (
          'open', 'reviewing', 'dismissed', 'confirmed', 'escalated'
        )),
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );
    `);
    await sequelize.query(
      `CREATE INDEX IF NOT EXISTS safety_signals_type_status_idx
         ON safety_signals (signal_type, status)`,
    );
    await sequelize.query(
      `CREATE INDEX IF NOT EXISTS safety_signals_entity_idx
         ON safety_signals (entity_type, entity_id)`,
    );
    await sequelize.query(
      `CREATE INDEX IF NOT EXISTS safety_signals_actor_idx
         ON safety_signals (actor_user_id)`,
    );
    await sequelize.query(
      `CREATE INDEX IF NOT EXISTS safety_signals_subject_idx
         ON safety_signals (subject_user_id)`,
    );
    await sequelize.query(
      `CREATE INDEX IF NOT EXISTS safety_signals_created_at_idx
         ON safety_signals (created_at)`,
    );

    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS safety_alert_rules (
        id SERIAL PRIMARY KEY,
        rule_key VARCHAR(64) NOT NULL UNIQUE,
        label VARCHAR(200) NOT NULL,
        enabled BOOLEAN NOT NULL DEFAULT TRUE,
        threshold_value DOUBLE PRECISION NOT NULL DEFAULT 0,
        window_hours INTEGER NOT NULL DEFAULT 24,
        channels JSONB NOT NULL DEFAULT '["in_app"]'::jsonb,
        admin_roles JSONB NOT NULL DEFAULT '["admin","super_admin"]'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );
    `);

    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS safety_risk_scores (
        id SERIAL PRIMARY KEY,
        entity_type VARCHAR(32) NOT NULL CHECK (entity_type IN (
          'user', 'service_provider'
        )),
        entity_id VARCHAR(64) NOT NULL,
        score DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK (score >= 0 AND score <= 1),
        signal_count INTEGER NOT NULL DEFAULT 0,
        breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
        computed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        UNIQUE (entity_type, entity_id)
      );
    `);
    await sequelize.query(
      `CREATE INDEX IF NOT EXISTS safety_risk_scores_score_idx
         ON safety_risk_scores (entity_type, score DESC)`,
    );

    // Default alert rules (ADR 0013 Tab 4). Detection jobs read these rows at
    // run time so admins can tune sensitivity without a code change; the
    // constants in safety.constants.js are only a fallback when a row is
    // missing. ON CONFLICT keeps the migration idempotent and never overwrites
    // admin-tuned values on re-run.
    //
    // created_at/updated_at are inserted explicitly: on fresh databases the
    // 0001 baseline creates these tables via sequelize.sync() from the models,
    // where timestamp columns carry no database-side default (Sequelize sets
    // them app-side), so relying on DEFAULT NOW() would violate not-null.
    await sequelize.query(
      `INSERT INTO safety_alert_rules
         (rule_key, label, enabled, threshold_value, window_hours, channels, admin_roles, created_at, updated_at)
       VALUES
         ('cancellation_rate', 'Provider cancellation rate (% of orders)', TRUE, 30, 720, '["in_app"]', '["admin","super_admin"]', NOW(), NOW()),
         ('post_chat_cancellation_window', 'Post-chat cancellation window (hours)', TRUE, 24, 24, '["in_app"]', '["admin","super_admin"]', NOW(), NOW()),
         ('review_burst', 'Review burst (reviews per provider in window)', TRUE, 5, 24, '["in_app"]', '["admin","super_admin"]', NOW(), NOW()),
         ('signup_to_purchase_velocity', 'Signup-to-purchase velocity (hours)', TRUE, 1, 1, '["in_app"]', '["admin","super_admin"]', NOW(), NOW()),
         ('signup_to_review_velocity', 'Signup-to-review velocity (hours)', TRUE, 24, 24, '["in_app"]', '["admin","super_admin"]', NOW(), NOW()),
         ('chargeback_threshold', 'Chargebacks per provider in window', TRUE, 3, 168, '["in_app","email"]', '["admin","super_admin"]', NOW(), NOW())
       ON CONFLICT (rule_key) DO NOTHING`,
    );
  },
};
