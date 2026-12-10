import { sequelize } from "../../configs/database.js";

/**
 * Service-linked chat threads.
 *
 * `sequelize.sync({ alter: true })` normally adds the column, but existing
 * installations need it applied deterministically (and the index created)
 * before the chat routes start reading `service_id`.
 *
 * Gating rules documented on chat.services.js:
 *   - general + service_id  -> pre-sale enquiry about that service
 *   - order                 -> purchase-gated, buyer + provider reps only
 *   - timeline              -> purchase/enrolment-gated, cohort members only
 */
export async function applyChatServiceMigrations() {
  await sequelize.query(
    `ALTER TABLE IF EXISTS "Chats"
       ADD COLUMN IF NOT EXISTS service_id INTEGER`,
  );
  await sequelize.query(
    `CREATE INDEX IF NOT EXISTS chats_service_id
       ON "Chats" (service_id)`,
  );
}

export default applyChatServiceMigrations;
