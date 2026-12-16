import { applyTimelineMediaMigrations } from "../timelineMediaMigrations.js";
import { applyTimelineSessionsMigrations } from "../timelineSessionsMigrations.js";
import { applyChatServiceMigrations } from "../chatServiceMigrations.js";

export default {
  id: "0007_timeline_media_sessions_and_chat",
  name: "timeline media asset types, cohort sessions and service-linked chats",
  async up() {
    await applyTimelineMediaMigrations();
    await applyTimelineSessionsMigrations();
    await applyChatServiceMigrations();
  },
};
