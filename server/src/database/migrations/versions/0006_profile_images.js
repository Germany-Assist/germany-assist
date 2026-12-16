import { applyProfileImageMigrations } from "../profileImageMigrations.js";

export default {
  id: "0006_profile_images",
  name: "profile image upload limits and avatar repair",
  async up() {
    await applyProfileImageMigrations();
  },
};
