import { applyProviderEventMigrations } from "../providerEventMigrations.js";
import { applyProviderSettingMigrations } from "../providerSettingMigrations.js";

export default {
  id: "0003_provider_events_and_settings",
  name: "provider events and provider settings schema additions",
  async up() {
    await applyProviderEventMigrations();
    await applyProviderSettingMigrations();
  },
};
