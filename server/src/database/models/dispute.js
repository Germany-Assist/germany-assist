import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

class Dispute extends Model {}

Dispute.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    serviceProviderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
    },
    reason: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM("open", "in_review", "resolved"),
      allowNull: false,
      defaultValue: "open",
    },
    providerResponse: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    providerResponseAttachments: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
    // Evidence uploaded by the client when opening, and their latest reply.
    clientAttachments: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
    clientResponse: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    clientResponseAttachments: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
    // Append-only timeline of every submission, status change and resolution
    // so reopening a dispute preserves the previous case instead of wiping it.
    history: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: [],
    },
    responseDeadline: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    reopenCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    resolution: {
      type: DataTypes.ENUM(
        "buyer_won",
        "provider_won",
        "cancelled",
        "partial_refund",
      ),
      allowNull: true,
    },
    resolutionAmount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
    },
    resolvedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    resolutionNote: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    resolvedBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    refundId: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    refundStatus: {
      type: DataTypes.STRING(32),
      allowNull: true,
    },
  },
  {
    tableName: "disputes",
    paranoid: true,
    timestamps: true,
    indexes: [{ fields: ["order_id"] }, { fields: ["status"] }],
    sequelize,
  },
);

export default Dispute;
