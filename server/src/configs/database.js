export const DB_USERNAME = process.env.DB_USERNAME;
export const DB_PASSWORD = String(process.env.DB_PASSWORD);
export const DB_NAME = process.env.DB_NAME;
export const DB_HOST = process.env.DB_HOST;
export const DB_DIALECT = process.env.DB_DIALECT || "postgres";
export const DB_PORT = process.env.DB_PORT;
import { Sequelize } from "sequelize";

const useSsl = String(process.env.DB_SSL || "").toLowerCase() === "true";
const rejectUnauthorized =
  String(process.env.DB_SSL_REJECT_UNAUTHORIZED || "true").toLowerCase() ===
  "true";

export const sequelize = new Sequelize({
  database: DB_NAME,
  username: DB_USERNAME,
  port: Number(DB_PORT),
  password: DB_PASSWORD,
  host: DB_HOST,
  dialect: DB_DIALECT || "postgres",
  logging: false, // or a custom logger
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },

  dialectOptions: useSsl
    ? {
        ssl: {
          require: true,
          rejectUnauthorized,
        },
      }
    : {},
  define: {
    underscored: true,
  },
  retry: {
    max: 3,
    // Explicit allowlist: only transient errors may be retried. The previous
    // bare `{ max: 3 }` dropped sequelize's default `match`, and
    // retry-as-promised retries EVERY error when the match list is empty —
    // so unique violations inside a transaction were retried against the
    // already-aborted transaction and surfaced as 500 "current transaction
    // is aborted" instead of the real constraint error (review fix).
    // Matches run against err.toString() ("<ErrorName>: <message>").
    match: [
      /SequelizeConnection(Error|RefusedError|TimedOutError|AcquireTimeoutError)/,
      /SequelizeHostNotFoundError/,
      /SequelizeInvalidConnectionError/,
      /deadlock detected/i,
      /could not serialize access/i,
    ],
  },
});
