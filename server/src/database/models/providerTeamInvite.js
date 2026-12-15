import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * An owner-issued invitation for staff to operate a company or school
 * provider account. Only the SHA-256 hash of the raw token is stored; the raw
 * token is returned once on create/resend and embedded in the invite email.
 */
class ProviderTeamInvite extends Model {}

ProviderTeamInvite.init(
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
    accessLevel: {
      type: DataTypes.ENUM("operations", "operations_finance"),
      allowNull: false,
      defaultValue: "operations",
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
    tableName: "provider_team_invites",
    paranoid: true,
    indexes: [
      { fields: ["service_provider_id"] },
      { fields: ["token_hash"], unique: true },
      { fields: ["email"] },
    ],
  },
);

export default ProviderTeamInvite;
