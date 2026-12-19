import { sequelize as defaultSequelize } from "../../../configs/database.js";

/**
 * Event recording lifecycle tracking (ADR-ENG-EVENTS-RECORDING-01 D1/D2):
 * the reminder cadence and admin-escalation state for missing recordings.
 *
 * Repair migration. The columns were first added to the ProviderEvent model
 * and to specMigrations.js, but specMigrations.js only executes inside the
 * already-applied 0008_spec_schema migration, so environments that applied
 * 0008 earlier never received the columns and every ProviderEvent query
 * failed with "column ProviderEvent.recording_reminder_sent_at does not
 * exist" (the public /events page returned 500 on staging). Schema changes
 * must ship as new numbered migrations, never as edits to helpers of
 * applied migrations; migration helpers are now seal-guarded like the
 * versioned files themselves (ADR-0009).
 *
 * Idempotent for fresh and existing databases.
 */
export default {
  id: "0025_event_recording_lifecycle",
  name: "add event recording reminder and escalation columns",
  async up({ sequelize = defaultSequelize } = {}) {
    await sequelize.query(`
      ALTER TABLE IF EXISTS provider_events
        ADD COLUMN IF NOT EXISTS recording_reminder_sent_at TIMESTAMPTZ,
        ADD COLUMN IF NOT EXISTS recording_reminder_count INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS recording_escalated_at TIMESTAMPTZ;
    `);
  },
};
