import { sequelize } from "../configs/database.js";
import { connectRedis } from "../configs/redis.js";
import { infoLogger } from "../utils/loggers.js";
import { DB_NAME } from "../configs/database.js";
import { applyProviderEventMigrations } from "../database/migrations/providerEventMigrations.js";
import { applyProviderSettingMigrations } from "../database/migrations/providerSettingMigrations.js";
import { applyPaymentFinanceMigrations } from "../database/migrations/paymentFinanceMigrations.js";
import { applyTimelineMediaMigrations } from "../database/migrations/timelineMediaMigrations.js";
import { applyNotificationTypeMigrations } from "../database/migrations/notificationTypeMigrations.js";
import { applyProfileImageMigrations } from "../database/migrations/profileImageMigrations.js";
import { applySpecMigrations, applySpecEnums } from "../database/migrations/specMigrations.js";
import { applyChatServiceMigrations } from "../database/migrations/chatServiceMigrations.js";
import { applyTimelineSessionsMigrations } from "../database/migrations/timelineSessionsMigrations.js";
import badgeService from "../services/badge.service.js";
import { validateRuntimeEnv } from "../configs/envValidation.js";

export async function startup() {
  infoLogger("🚀 Starting application...");
  validateRuntimeEnv();

  // DB
  await sequelize.authenticate();
  await import("../database/index.js");
  // Enum values must exist before sync({ alter }) rebuilds enum columns.
  await applySpecEnums();
  await sequelize.sync({ alter: true });
  await applyProviderEventMigrations();
  await applyProviderSettingMigrations();
  await applyPaymentFinanceMigrations();
  await applyTimelineMediaMigrations();
  await applyNotificationTypeMigrations();
  await applyProfileImageMigrations();
  await applySpecMigrations();
  await applyChatServiceMigrations();
  await applyTimelineSessionsMigrations();
  await badgeService.ensureBadgeCatalog();
  // Award qualification badges for credentials approved before the badge
  // catalogue existed (or while the server was down). No provider action needed.
  await badgeService.backfillQualificationBadges();
  infoLogger(`✅ Database connected (${DB_NAME})`);

  // Redis
  await connectRedis();
  infoLogger("✅ Redis connected");
}
