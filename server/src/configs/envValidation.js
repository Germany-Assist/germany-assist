const REQUIRED_KEYS = [
  "ACCESS_TOKEN_SECRET",
  "REFRESH_TOKEN_SECRET",
  "HASH_ID_SALT",
  "APP_DOMAIN",
  "FRONTEND_URL",
  "DB_USERNAME",
  "DB_PASSWORD",
  "DB_NAME",
  "DB_HOST",
  "DB_PORT",
  "REDIS_PASSWORD",
  "AWS_REGION",
  "AWS_ACCESS_KEY_ID",
  "AWS_SECRET_ACCESS_KEY",
  "S3_BUCKET_NAME",
];

const SECRET_KEYS = [
  "ACCESS_TOKEN_SECRET",
  "REFRESH_TOKEN_SECRET",
  "HASH_ID_SALT",
  "DB_PASSWORD",
  "REDIS_PASSWORD",
];

const WEAK_VALUES = new Set([
  "fallback",
  "stagingAccessTokenSecret",
  "stagingRefreshTokenSecret",
  "stagingHashIdSalt",
  "123456789",
  "redis123",
  "password",
  "changeme",
  "secret",
]);

/**
 * Refuse to boot a staging/production process with missing or committed
 * placeholder credentials. Development and test environments are left alone.
 */
export function validateRuntimeEnv() {
  const nodeEnv = process.env.NODE_ENV;
  if (nodeEnv !== "staging" && nodeEnv !== "production") return;

  const problems = [];

  for (const key of REQUIRED_KEYS) {
    if (!String(process.env[key] || "").trim()) {
      problems.push(`${key} is missing`);
    }
  }

  for (const key of SECRET_KEYS) {
    const value = String(process.env[key] || "");
    if (!value) continue;
    if (WEAK_VALUES.has(value)) {
      problems.push(`${key} uses a weak/default value`);
    } else if (value.length < 16) {
      problems.push(`${key} must be at least 16 characters`);
    }
  }

  const isLocalHttp =
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(
      String(process.env.APP_DOMAIN || ""),
    ) &&
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(
      String(process.env.FRONTEND_URL || ""),
    );

  for (const key of ["APP_DOMAIN", "FRONTEND_URL"]) {
    const value = String(process.env[key] || "");
    if (value && !value.startsWith("https://") && !isLocalHttp) {
      problems.push(`${key} must be an https:// URL in ${nodeEnv}`);
    }
  }

  if (problems.length > 0) {
    throw new Error(
      `Invalid ${nodeEnv} configuration:\n- ${problems.join("\n- ")}`,
    );
  }
}
