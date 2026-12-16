import { applySpecEnums } from "../specMigrations.js";

/**
 * Enum values must exist before any later migration touches dependent schema
 * (and before Sequelize rebuilds enum-backed columns on fresh databases).
 */
export default {
  id: "0002_spec_enums",
  name: "add marketplace-integrity enum values",
  async up() {
    await applySpecEnums();
  },
};
