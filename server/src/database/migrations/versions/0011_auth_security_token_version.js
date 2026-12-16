import { sequelize as defaultSequelize } from "../../../configs/database.js";

/**
 * Refresh-token revocation version. The column defaults to 0 so JWTs issued
 * before this migration (which have no `tv` claim) keep matching until a
 * password change, reset or logout increments the version.
 */
export default {
  id: "0011_auth_security_token_version",
  name: "add token version to users",
  async up({ sequelize = defaultSequelize } = {}) {
    await sequelize.query(
      `ALTER TABLE IF EXISTS users
         ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0`,
    );
  },
};
