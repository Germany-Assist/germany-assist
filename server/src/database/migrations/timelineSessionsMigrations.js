import { sequelize } from "../../configs/database.js";

/**
 * Exact cohort timetable for courses.
 *
 * `sequelize.sync({ alter: true })` normally adds the column, but existing
 * installations and fresh Docker containers need it applied deterministically
 * before the service routes read `timelines.sessions`.
 *
 * Entries are stored as plain wall-clock strings:
 *   [{ date: "2027-03-04", start: "09:00", end: "16:00" }, ...]
 */
export async function applyTimelineSessionsMigrations() {
  await sequelize.query(
    `ALTER TABLE IF EXISTS timelines
       ADD COLUMN IF NOT EXISTS sessions JSONB NOT NULL DEFAULT '[]'::jsonb`,
  );
}

export default applyTimelineSessionsMigrations;
