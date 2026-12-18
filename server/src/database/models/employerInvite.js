import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * An admin-issued, invitation-only employer signup invitation (ADR 0015 §1/§5).
 * Mirrors the ProviderTeamInvite pattern: only the SHA-256 hash of the raw
 * token is stored; the raw token is returned once on create/resend and embedded
 * in the invite email linking to /join/employer/:token. Employers never appear
 * in the public signup role chooser.
 */
class EmployerInvite extends Model {}

EmployerInvite.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        isEmail: { msg: "Invalid email format" },
      },
    },
    tokenHash: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
    },
    companyName: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("pending", "accepted", "revoked", "expired"),
      allowNull: false,
      defaultValue: "pending",
    },
    invitedByUserId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    acceptedByUserId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    lastSentAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    acceptedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: "employer_invites",
    underscored: true,
    paranoid: true,
    indexes: [
      { fields: ["token_hash"], unique: true },
      { fields: ["email"] },
      { fields: ["status"] },
    ],
  },
);

export default EmployerInvite;
