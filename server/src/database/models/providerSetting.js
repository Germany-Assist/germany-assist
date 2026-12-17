import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * Per-provider portal preferences (Settings page).
 * Notification preferences are stored as a JSON object of booleans.
 */
class ProviderSetting extends Model {}

ProviderSetting.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    serviceProviderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
    },
    language: {
      type: DataTypes.STRING(8),
      allowNull: false,
      defaultValue: "en",
    },
    timezone: {
      type: DataTypes.STRING(64),
      allowNull: false,
      defaultValue: "Europe/Berlin",
    },
    notificationPreferences: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {
        disputeAlerts: true,
        orderUpdates: true,
        payoutNotifications: true,
        verificationReminders: true,
        clientMessages: true,
        performanceReports: false,
      },
    },
    twoFactorEnabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    twoFactorMethod: {
      type: DataTypes.ENUM("none", "authenticator", "sms"),
      allowNull: false,
      defaultValue: "none",
    },
    twoFactorSecret: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    // Only updated when a real 2FA change happens (setup/enable/disable or a
    // recovery-code use). Ordinary setting changes must not trigger the
    // 24-hour account-deletion auth lock.
    twoFactorUpdatedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    twoFactorRecoveryCodes: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
    payoutMethod: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
    },
  },
  {
    sequelize,
    tableName: "provider_settings",
    paranoid: true,
  },
);

export default ProviderSetting;
