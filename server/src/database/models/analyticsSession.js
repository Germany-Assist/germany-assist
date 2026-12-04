import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * A browsing session. One row per `sessionId`, updated as pageviews arrive.
 * Used for visitor/session/geography traffic metrics.
 */
export default class AnalyticsSession extends Model {}

AnalyticsSession.init(
  {
    id: { type: DataTypes.UUID, primaryKey: true },
    anonymousId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "anonymous_id",
    },
    userId: { type: DataTypes.INTEGER, allowNull: true, field: "user_id" },
    startedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: "started_at",
    },
    endedAt: { type: DataTypes.DATE, allowNull: true, field: "ended_at" },
    entryPath: { type: DataTypes.TEXT, allowNull: true, field: "entry_path" },
    exitPath: { type: DataTypes.TEXT, allowNull: true, field: "exit_path" },
    country: { type: DataTypes.STRING(2), allowNull: true },
    referrer: { type: DataTypes.TEXT, allowNull: true },
    utm: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
    device: { type: DataTypes.STRING(24), allowNull: true },
    pageviews: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
  },
  {
    sequelize,
    tableName: "analytics_sessions",
    timestamps: false,
    indexes: [
      { fields: ["started_at"] },
      { fields: ["anonymous_id", "started_at"] },
      { fields: ["country", "started_at"] },
    ],
  },
);
