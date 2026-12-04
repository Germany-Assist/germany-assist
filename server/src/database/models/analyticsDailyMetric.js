import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * Pre-aggregated daily metrics. One row per (day, metric, dimension pair).
 * Dashboards read this first; raw events are only used for recent hours and
 * ad-hoc queries.
 */
export default class AnalyticsDailyMetric extends Model {}

AnalyticsDailyMetric.init(
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    day: { type: DataTypes.DATEONLY, allowNull: false },
    metric: { type: DataTypes.STRING(80), allowNull: false },
    dimensionKey: {
      type: DataTypes.STRING(60),
      allowNull: false,
      defaultValue: "all",
      field: "dimension_key",
    },
    dimensionValue: {
      type: DataTypes.STRING(160),
      allowNull: false,
      defaultValue: "all",
      field: "dimension_value",
    },
    value: { type: DataTypes.DECIMAL(18, 4), allowNull: false, defaultValue: 0 },
  },
  {
    sequelize,
    tableName: "analytics_daily_metrics",
    timestamps: false,
    indexes: [
      {
        unique: true,
        fields: ["day", "metric", "dimension_key", "dimension_value"],
        name: "analytics_daily_metrics_unique",
      },
      { fields: ["metric", "day"] },
    ],
  },
);
