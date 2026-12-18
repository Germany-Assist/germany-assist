import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * An invite-only affiliate signup invitation (ADR 0014 D6/D7). Super admins
 * generate invite links; a pending invite is exchanged at
 * /affiliate-signup/<code> for a User + UserRole (affiliate) +
 * AffiliateProfile. `commissionRate` overrides the default 1% when set.
 * Affiliates never appear in the public signup role chooser.
 */
class AffiliateInvite extends Model {}

AffiliateInvite.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    code: {
      type: DataTypes.STRING(32),
      allowNull: false,
      unique: true,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: true,
      validate: { isEmail: { msg: "Invalid email" } },
    },
    commissionRate: {
      type: DataTypes.DECIMAL(5, 4),
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM("pending", "accepted", "revoked"),
      allowNull: false,
      defaultValue: "pending",
    },
    createdByAdminId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    acceptedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    affiliateProfileId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: "affiliate_invites",
    underscored: true,
    indexes: [
      { fields: ["code"], unique: true },
      { fields: ["status"] },
    ],
  },
);

export default AffiliateInvite;
