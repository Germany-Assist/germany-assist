import { sequelize } from "../configs/database.js";
import { connectRedis } from "../configs/redis.js";
import { infoLogger } from "../utils/loggers.js";
import { DB_NAME } from "../configs/database.js";
import { applyProviderEventMigrations } from "../database/migrations/providerEventMigrations.js";
import { applyProviderSettingMigrations } from "../database/migrations/providerSettingMigrations.js";
import { applyPaymentFinanceMigrations } from "../database/migrations/paymentFinanceMigrations.js";
import { applyTimelineMediaMigrations } from "../database/migrations/timelineMediaMigrations.js";
import { applyNotificationTypeMigrations } from "../database/migrations/notificationTypeMigrations.js";

export async function startup() {
  infoLogger("🚀 Starting application...");

  // DB
  await sequelize.authenticate();
  await sequelize.sync({ alter: true });
  await import("../database/index.js");
  await applyProviderEventMigrations();
  await applyProviderSettingMigrations();
  await applyPaymentFinanceMigrations();
  await applyTimelineMediaMigrations();
  await applyNotificationTypeMigrations();
  infoLogger(`✅ Database connected (${DB_NAME})`);

  // Redis
  await connectRedis();
  infoLogger("✅ Redis connected");
}
