import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";
export default class AuditLog extends Model {}

AuditLog.init(
  {
    id: {
      type: DataTypes.BIGINT,
      autoIncrement: true,
      primaryKey: true,
    },
    orderId: {
      type: DataTypes.BIGINT,
      allowNull: true,
    },
    // Non-order entities (for example account_deletion_request) are attached
    // through these columns so their audit trail stays queryable.
    entityType: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    entityId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    action: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    reason: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    actorSnapshot: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
    oldValue: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
    newValue: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
    actorType: {
      type: DataTypes.ENUM("system", "admin", "client", "provider"),
      allowNull: false,
      defaultValue: "system",
    },
    actorId: {
      type: DataTypes.BIGINT,
      allowNull: true,
    },
  },
  {
    indexes: [
      {
        fields: ["order_id", "action"],
      },
      {
        name: "audit_logs_entity_type_entity_id",
        fields: ["entity_type", "entity_id"],
      },
    ],
    timestamps: true,
    updatedAt: false,
    tableName: "audit_logs",
    sequelize,
  },
);
