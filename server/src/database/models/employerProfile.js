import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * An invite-only employer account (ADR 0015). Replaces the legacy `Employer`
 * model. One-to-one with User via userId; the UserRole row carries role
 * "employer_root" / "employer_rep" with relatedType "EmployerProfile" and
 * relatedId pointing here.
 *
 * NOTE: the primary key is INTEGER (not UUID) so it can be referenced by
 * UserRole.relatedId, which is an INTEGER column — the same pattern as
 * AffiliateProfile (ADR 0014). `billingStatus` / `planType` are nullable
 * placeholders reserved for future pricing (ADR 0015 §9); no payment logic is
 * enforced in Phase 1.
 */
class EmployerProfile extends Model {}

EmployerProfile.init(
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
    companyName: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        notEmpty: { msg: "Company name cannot be empty" },
      },
    },
    about: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    website: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    logoUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    city: {
      type: DataTypes.STRING(120),
      allowNull: true,
    },
    industry: {
      type: DataTypes.STRING(120),
      allowNull: true,
    },
    isVerified: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    // Verification audit trail (ADR 0016 D1/§3.3.2, landed together with
    // ADR 0017): how the employer was verified, by whom and when.
    verifiedVia: {
      type: DataTypes.ENUM("admin_invite", "manual_review", "self_service"),
      allowNull: true,
    },
    verifiedByUserId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    verifiedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    // Reserved for future pricing (ADR 0015 §9) — not enforced in Phase 1.
    billingStatus: {
      type: DataTypes.ENUM("none", "active", "past_due", "suspended"),
      allowNull: false,
      defaultValue: "none",
    },
    planType: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: "employer_profiles",
    underscored: true,
    paranoid: true,
    indexes: [
      { fields: ["user_id"], unique: true },
      { fields: ["company_name"] },
    ],
  },
);

export default EmployerProfile;
