import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * Cached aggregate risk score per user/provider (ADR 0013 Layer 2
 * `computeRiskScores`, refreshed every 6 hours). The admin risk dashboard
 * reads these rows instead of re-aggregating signals per request.
 */
class SafetyRiskScore extends Model {}

SafetyRiskScore.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    entityType: {
      type: DataTypes.STRING(32),
      allowNull: false,
      field: "entity_type",
      validate: { isIn: [["user", "service_provider"]] },
    },
    entityId: {
      type: DataTypes.STRING(64),
      allowNull: false,
      field: "entity_id",
    },
    score: {
      type: DataTypes.DOUBLE,
      allowNull: false,
      defaultValue: 0,
      validate: { min: 0, max: 1 },
    },
    signalCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      field: "signal_count",
    },
    breakdown: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
    },
    computedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "computed_at",
    },
  },
  {
    sequelize,
    tableName: "safety_risk_scores",
    timestamps: false,
    indexes: [
      { unique: true, fields: ["entity_type", "entity_id"] },
      { fields: ["entity_type", "score"] },
    ],
  },
);

export default SafetyRiskScore;
