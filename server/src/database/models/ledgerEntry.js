import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * Append-only money ledger.
 *
 * The platform does not hold spendable stored value: client entries represent
 * refunds/credit that can be applied to future orders, provider entries mirror
 * released earnings. Every row is signed (positive = credit, negative = debit)
 * and immutable, so balances are always `SUM(amount)` per party.
 */
class LedgerEntry extends Model {}

LedgerEntry.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    // Exactly one of userId / serviceProviderId is set.
    userId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    serviceProviderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    kind: {
      type: DataTypes.ENUM(
        "order_payment",
        "refund",
        "refund_card",
        "credit",
        "credit_applied",
        "provider_earning",
        "platform_fee",
        "withdrawal",
        "adjustment",
        "affiliate_commission",
        "affiliate_payout",
      ),
      allowNull: false,
    },
    // Signed amount in EUR (positive credit, negative debit).
    amount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      defaultValue: "eur",
    },
    description: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    metadata: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
    },
    // Idempotency key for webhook/retry safety, e.g. "order:12:refund".
    reference: {
      type: DataTypes.STRING(120),
      allowNull: true,
      unique: true,
    },
    actorType: {
      type: DataTypes.ENUM("system", "client", "provider", "admin"),
      allowNull: false,
      defaultValue: "system",
    },
    actorId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: "ledger_entries",
    paranoid: false,
    updatedAt: false,
    indexes: [
      { fields: ["user_id"] },
      { fields: ["service_provider_id"] },
      { fields: ["order_id"] },
      { fields: ["kind"] },
    ],
  },
);

export default LedgerEntry;
