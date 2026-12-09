import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * A badge awarded to a provider. Qualification awards stay active until
 * revoked; performance awards carry an expiry (30 days for Top Rated,
 * one quarter for the others) and are re-evaluated by cron.
 */
class ProviderBadge extends Model {}

ProviderBadge.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    serviceProviderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    badgeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("active", "expired", "revoked"),
      allowNull: false,
      defaultValue: "active",
    },
    awardedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    // Snapshot of the metrics that justified the award.
    metrics: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
    },
  },
  {
    sequelize,
    tableName: "provider_badges",
    paranoid: false,
    indexes: [
      { fields: ["service_provider_id"] },
      { fields: ["badge_id"] },
      { fields: ["status"] },
    ],
  },
);

export default ProviderBadge;
