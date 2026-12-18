import { Model, DataTypes } from "sequelize";
import { sequelize } from "../../configs/database.js";

export default class UserRole extends Model {}

UserRole.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    relatedId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    relatedType: {
      type: DataTypes.ENUM(
        "EmployerProfile",
        "ServiceProvider",
        "client",
        "admin",
        "super_admin",
        "Affiliate",
      ),
      allowNull: true,
    },
    role: {
      type: DataTypes.ENUM(
        "service_provider_root",
        "service_provider_rep",
        "employer_root",
        "employer_rep",
        "client",
        "admin",
        "super_admin",
        "affiliate",
      ),
      allowNull: false,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    deactivatedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: "UserRole",
  },
);
