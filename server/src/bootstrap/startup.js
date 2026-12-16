import { sequelize, DB_NAME } from "../configs/database.js";
import { connectRedis } from "../configs/redis.js";
import { infoLogger } from "../utils/loggers.js";
import { validateRuntimeEnv } from "../configs/envValidation.js";

/**
 * Schema changes are managed by versioned migrations
 * (`server/src/database/migrations/migrate.js`, run by the `migrate` service).
 * `sequelize.sync({ alter: true })` is only available in dev/test when
 * explicitly opted into with DB_SYNC_ALTER=true; it is never enabled in
 * staging or production.
 */
export function shouldAlterSchema(env = process.env) {
  const nodeEnv = env.NODE_ENV;
  if (nodeEnv !== "dev" && nodeEnv !== "test") return false;
  return String(env.DB_SYNC_ALTER || "").toLowerCase() === "true";
}

export async function startup() {
  infoLogger("🚀 Starting application...");
  validateRuntimeEnv();

  // DB
  await sequelize.authenticate();
  await import("../database/index.js");

  if (shouldAlterSchema()) {
    infoLogger(
      "⚠️ DB_SYNC_ALTER=true: running sequelize.sync({ alter: true }) (dev/test only).",
    );
    await sequelize.sync({ alter: true });
  } else if (String(process.env.DB_SYNC_ALTER || "").toLowerCase() === "true") {
    infoLogger(
      "⚠️ DB_SYNC_ALTER=true is ignored outside dev/test; schema changes run through versioned migrations.",
    );
  }

  infoLogger(`✅ Database connected (${DB_NAME})`);

  // Redis
  await connectRedis();
  infoLogger("✅ Redis connected");
}
