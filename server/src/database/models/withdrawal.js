import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * A provider withdrawal request against their GA Wallet balance.
 * Statuses mirror the finance specification:
 * requested -> processing -> paid | failed, with cancellation allowed
 * while the request has not been processed yet.
 */
class Withdrawal extends Model {}

Withdrawal.init(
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
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      // The €50 minimum is enforced for normal withdrawals in the service
      // layer; final-balance withdrawals from a closing account may be below
      // €50 and are marked with isFinalBalance.
    },
    isFinalBalance: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      defaultValue: "eur",
    },
    destination: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("requested", "processing", "paid", "failed", "cancelled"),
      allowNull: false,
      defaultValue: "requested",
    },
    reference: {
      type: DataTypes.STRING(64),
      allowNull: true,
      unique: true,
    },
    payoutReference: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    adminNote: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: "withdrawals",
    paranoid: true,
    indexes: [
      { fields: ["service_provider_id"] },
      { fields: ["status"] },
    ],
  },
);

export default Withdrawal;
