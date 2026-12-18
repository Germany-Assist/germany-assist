import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * An invite-only affiliate account (ADR 0014 D1). One-to-one with User via
 * userId; the UserRole row carries role "affiliate" with relatedType
 * "Affiliate" and relatedId pointing here. Affiliates are neither clients nor
 * providers and earn a per-order commission on referred clients' completed
 * orders, paid out through monthly admin-approved batches.
 */
class AffiliateProfile extends Model {}

AffiliateProfile.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
    },
    referralCode: {
      type: DataTypes.STRING(32),
      allowNull: false,
      unique: true,
    },
    commissionRate: {
      type: DataTypes.DECIMAL(5, 4),
      allowNull: false,
      defaultValue: 0.01,
    },
    status: {
      type: DataTypes.ENUM("active", "suspended", "terminated"),
      allowNull: false,
      defaultValue: "active",
    },
    // Same shape as ProviderSetting.payoutMethod: { bank, iban, holder }.
    payoutMethod: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
    cookieDays: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 30,
    },
  },
  {
    sequelize,
    tableName: "affiliate_profiles",
    underscored: true,
    indexes: [
      { fields: ["user_id"], unique: true },
      { fields: ["referral_code"], unique: true },
      { fields: ["status"] },
    ],
  },
);

export default AffiliateProfile;
