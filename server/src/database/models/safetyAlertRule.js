import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * A configurable detection threshold (ADR 0013 Tab 4). Detection jobs read
 * these rows at run time so admins tune sensitivity without a code change.
 * `thresholdValue` semantics depend on `ruleKey` (percent, count or hours —
 * see safety.constants.js RULE_DEFAULTS).
 */
class SafetyAlertRule extends Model {}

SafetyAlertRule.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    ruleKey: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
      field: "rule_key",
    },
    label: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    enabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    thresholdValue: {
      type: DataTypes.DOUBLE,
      allowNull: false,
      defaultValue: 0,
      field: "threshold_value",
    },
    windowHours: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 24,
      field: "window_hours",
    },
    channels: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: ["in_app"],
    },
    adminRoles: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: ["admin", "super_admin"],
      field: "admin_roles",
    },
  },
  {
    sequelize,
    tableName: "safety_alert_rules",
    timestamps: true,
  },
);

export default SafetyAlertRule;
