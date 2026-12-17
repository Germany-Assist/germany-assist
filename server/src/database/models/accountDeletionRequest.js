import { DataTypes, Model, Op } from "sequelize";
import { sequelize } from "../../configs/database.js";

class AccountDeletionRequest extends Model {}

AccountDeletionRequest.init(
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
    status: {
      type: DataTypes.ENUM("scheduled", "blocked", "cancelled", "completed"),
      allowNull: false,
      defaultValue: "scheduled",
    },
    reasonCategory: {
      type: DataTypes.STRING(32),
      allowNull: false,
    },
    reasonText: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    requestedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    scheduledFor: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    blockedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    blockedReason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    cancelledAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    cancelledBy: {
      type: DataTypes.STRING(32),
      allowNull: true,
    },
    cancelledByAdminId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    completedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    adminNote: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    reminderSentAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    metadata: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
    },
  },
  {
    sequelize,
    tableName: "account_deletion_requests",
    underscored: true,
    indexes: [
      { fields: ["user_id"] },
      { fields: ["status"] },
      { fields: ["scheduled_for"] },
      {
        name: "account_deletion_requests_active_user_unique",
        unique: true,
        fields: ["user_id"],
        where: { status: { [Op.in]: ["scheduled", "blocked"] } },
      },
    ],
  },
);

export default AccountDeletionRequest;
