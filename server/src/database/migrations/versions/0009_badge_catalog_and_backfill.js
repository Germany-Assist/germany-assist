import badgeService from "../../../services/badge.service.js";

/**
 * Badge catalogue + qualification award backfill were previously run during
 * every application boot. They are data seeding/backfill and now run once as a
 * tracked migration (idempotent on rerun).
 */
export default {
  id: "0009_badge_catalog_and_backfill",
  name: "seed badge catalogue and backfill qualification badges",
  async up() {
    await badgeService.ensureBadgeCatalog();
    await badgeService.backfillQualificationBadges();
  },
};
