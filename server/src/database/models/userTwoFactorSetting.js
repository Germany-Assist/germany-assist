import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * Per-user TOTP two-factor settings for platform staff (admin/super_admin).
 * A secret is stored as pending until the account proves possession by
 * enabling with a valid TOTP code. Recovery codes are stored as bcrypt hashes.
 */
class UserTwoFactorSetting extends Model {}

UserTwoFactorSetting.init(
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
    twoFactorEnabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    twoFactorMethod: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: "none",
      validate: {
        isIn: [["none", "authenticator", "sms"]],
      },
    },
    twoFactorSecret: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    twoFactorRecoveryCodes: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: "user_two_factor_settings",
    modelName: "UserTwoFactorSetting",
  },
);

export default UserTwoFactorSetting;
