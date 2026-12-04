import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * Append-only behavioural event stream.
 *
 * Never store PII here: no names, emails, phone numbers, documents or raw IPs.
 * `anonymousId` / `sessionId` are random UUIDs; `userId` links a consented
 * visitor to an account only after authentication.
 */
export default class AnalyticsEvent extends Model {}

AnalyticsEvent.init(
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(80), allowNull: false },
    occurredAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "occurred_at",
    },
    receivedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "received_at",
    },
    anonymousId: { type: DataTypes.UUID, allowNull: true, field: "anonymous_id" },
    sessionId: { type: DataTypes.UUID, allowNull: true, field: "session_id" },
    userId: { type: DataTypes.INTEGER, allowNull: true, field: "user_id" },
    country: { type: DataTypes.STRING(2), allowNull: true },
    region: { type: DataTypes.STRING(80), allowNull: true },
    locale: { type: DataTypes.STRING(12), allowNull: true },
    path: { type: DataTypes.TEXT, allowNull: true },
    referrer: { type: DataTypes.TEXT, allowNull: true },
    utmSource: { type: DataTypes.STRING(120), allowNull: true, field: "utm_source" },
    utmMedium: { type: DataTypes.STRING(120), allowNull: true, field: "utm_medium" },
    utmCampaign: {
      type: DataTypes.STRING(160),
      allowNull: true,
      field: "utm_campaign",
    },
    device: { type: DataTypes.STRING(24), allowNull: true },
    props: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
    schemaVersion: {
      type: DataTypes.SMALLINT,
      allowNull: false,
      defaultValue: 1,
      field: "schema_version",
    },
  },
  {
    sequelize,
    tableName: "analytics_events",
    timestamps: false,
    indexes: [
      { fields: ["occurred_at"] },
      { fields: ["name", "occurred_at"] },
      { fields: ["user_id", "occurred_at"] },
      { fields: ["country", "occurred_at"] },
      { fields: ["anonymous_id", "occurred_at"] },
    ],
  },
);
