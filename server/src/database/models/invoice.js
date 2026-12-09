import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * Issued invoice record. The PDF itself is rendered on demand from the order
 * plus this row, so no binary needs to be stored. `number` is the legal
 * sequence and never changes once issued.
 */
class Invoice extends Model {}

Invoice.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    number: {
      type: DataTypes.STRING(32),
      allowNull: false,
      unique: true,
    },
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    serviceProviderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    amount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      defaultValue: "eur",
    },
    issuedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    billedTo: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
    },
    lineItems: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: [],
    },
  },
  {
    sequelize,
    tableName: "invoices",
    paranoid: false,
    indexes: [{ fields: ["user_id"] }, { fields: ["order_id"] }],
  },
);

export default Invoice;
