import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * A provider's personal signup link / email invitation.
 * `email` is null for the reusable personal link, set for targeted invites.
 */
class ClientInvite extends Model {}

ClientInvite.init(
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
    invitedUserId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM("pending", "accepted", "revoked"),
      allowNull: false,
      defaultValue: "pending",
    },
    acceptedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: "client_invites",
    paranoid: true,
    indexes: [
      { fields: ["service_provider_id"] },
      { fields: ["code"], unique: true },
      { fields: ["email"] },
    ],
  },
);

export default ClientInvite;
