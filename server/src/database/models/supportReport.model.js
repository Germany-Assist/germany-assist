import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

export const SUPPORT_REPORT_STATUSES = ["received", "in_review", "resolved"];

class SupportReport extends Model {}

SupportReport.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    reference: {
      type: DataTypes.STRING(32),
      allowNull: false,
      field: "reference",
    },
    reporterUserId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "reporter_user_id",
    },
    reporterRole: {
      type: DataTypes.STRING(64),
      allowNull: false,
      field: "reporter_role",
    },
    providerId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "provider_id",
    },
    category: {
      type: DataTypes.STRING(32),
      allowNull: false,
      field: "category",
    },
    subject: {
      type: DataTypes.STRING(200),
      allowNull: false,
      field: "subject",
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
      field: "message",
    },
    sourcePath: {
      type: DataTypes.STRING(300),
      allowNull: true,
      field: "source_path",
    },
    orderId: {
      type: DataTypes.STRING(64),
      allowNull: true,
      field: "order_id",
    },
    serviceId: {
      type: DataTypes.STRING(64),
      allowNull: true,
      field: "service_id",
    },
    context: {
      type: DataTypes.JSONB,
      allowNull: true,
      field: "context",
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "received",
      field: "status",
      validate: {
        isIn: {
          args: [SUPPORT_REPORT_STATUSES],
          msg: "Invalid support report status",
        },
      },
    },
    internalNote: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "internal_note",
    },
    resolvedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "resolved_at",
    },
    notificationFailedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "notification_failed_at",
    },
  },
  {
    sequelize,
    tableName: "support_reports",
    modelName: "SupportReport",
    timestamps: true,
    paranoid: false,
    indexes: [
      {
        name: "support_reports_reference_key",
        unique: true,
        fields: ["reference"],
      },
      {
        name: "support_reports_reporter_user_id_idx",
        fields: ["reporter_user_id"],
      },
      {
        name: "support_reports_status_idx",
        fields: ["status"],
      },
      {
        name: "support_reports_created_at_idx",
        fields: ["created_at"],
      },
    ],
  },
);

export default SupportReport;
