import { applySpecMigrations } from "../specMigrations.js";

export default {
  id: "0008_spec_schema",
  name: "marketplace-integrity schema additions",
  async up() {
    await applySpecMigrations();
  },
};
