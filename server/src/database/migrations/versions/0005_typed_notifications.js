import { applyNotificationTypeMigrations } from "../notificationTypeMigrations.js";

export default {
  id: "0005_typed_notifications",
  name: "typed notification columns and backfills",
  async up() {
    await applyNotificationTypeMigrations();
  },
};
