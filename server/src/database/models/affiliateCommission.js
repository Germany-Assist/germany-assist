import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * One commission row per completed order of a referred client (ADR 0014 D3).
 * `orderId` is unique: together with the releaseOrderToPayout idempotency
 * check this makes duplicate commission creation impossible. Rate and gross
 * are snapshotted at completion so later rate changes never apply
 * retroactively. Status flow: pending -> payable (included in a batch) ->
 * paid, or clawed_back when the order is refunded.
 */
class AffiliateCommission extends Model {}

AffiliateCommission.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    affiliateProfileId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
    },
    clientUserId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    orderGrossCents: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    commissionRate: {
      type: DataTypes.DECIMAL(5, 4),
      allowNull: false,
    },
    amountCents: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      defaultValue: "eur",
    },
    status: {
      type: DataTypes.ENUM("pending", "payable", "paid", "clawed_back"),
      allowNull: false,
      defaultValue: "pending",
    },
    paidAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    payoutBatchId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: "affiliate_commissions",
    underscored: true,
    indexes: [
      { fields: ["order_id"], unique: true },
      { fields: ["affiliate_profile_id"] },
      { fields: ["status"] },
      { fields: ["payout_batch_id"] },
    ],
  },
);

export default AffiliateCommission;
