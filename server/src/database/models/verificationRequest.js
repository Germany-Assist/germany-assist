import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

class VerificationRequest extends Model {}

VerificationRequest.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        isInt: { msg: "User must be an integer" },
      },
    },
    serviceProviderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        isInt: { msg: "ServiceProviderId must be an integer" },
        min: { args: [1], msg: "ServiceProviderId must be greater than 0" },
      },
    },
    type: {
      type: DataTypes.ENUM("identity", "category", "badge"),
      allowNull: false,
      validate: {
        isIn: {
          args: [["identity", "category", "badge"]],
          msg: "Type must be one of 'identity', 'category', 'badge'",
        },
      },
    },
    // Which typed credential this request satisfies (see qualityGates config).
    credentialKey: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    // Legacy column: every category request is a main category, so it is always
    // true. Kept so `sync({ alter: true })` does not drop the column; the API
    // and UI no longer expose or accept a secondary category.
    isPrimary: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    status: {
      type: DataTypes.ENUM("pending", "approved", "rejected", "adminRequest"),
      allowNull: false,
      defaultValue: "pending",
      validate: {
        isIn: {
          args: [["pending", "approved", "rejected", "adminRequest"]],
          msg: "Status must be 'adminRequest', 'pending', 'approved', or 'rejected'",
        },
      },
    },
    adminNote: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    relatedId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        isInt: { msg: "RelatedId must be an integer" },
        min: { args: [1], msg: "RelatedId must be greater than 0" },
      },
    },
  },
  {
    sequelize,
    tableName: "verification_requests",
    paranoid: true,
  },
);

export default VerificationRequest;
