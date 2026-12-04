import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * Consent record for non-essential tracking (GDPR / TDDDG §25).
 * One row per consent decision; the latest row wins. Keep for 3 years.
 */
export default class AnalyticsConsent extends Model {}

AnalyticsConsent.init(
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    anonymousId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "anonymous_id",
    },
    userId: { type: DataTypes.INTEGER, allowNull: true, field: "user_id" },
    necessary: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    analytics: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    marketing: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    version: { type: DataTypes.STRING(24), allowNull: false, defaultValue: "1" },
    userAgentHash: {
      type: DataTypes.STRING(64),
      allowNull: true,
      field: "user_agent_hash",
    },
    country: { type: DataTypes.STRING(2), allowNull: true },
  },
  {
    sequelize,
    tableName: "analytics_consents",
    timestamps: true,
    updatedAt: false,
    indexes: [
      { fields: ["anonymous_id"] },
      { fields: ["user_id"] },
      { fields: ["created_at"] },
    ],
  },
);
