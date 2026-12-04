// models/Notification.js
import { Model, DataTypes } from "sequelize";
import { sequelize } from "../../configs/database.js";
import {
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_TYPES,
  inferNotificationFields,
} from "../../utils/notification.util.js";

export default class Notification extends Model {}

Notification.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    serviceProviderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    isAdmin: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    title: {
      type: DataTypes.STRING(300),
      allowNull: true,
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    url: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    // Severity / tone used for the icon and left accent.
    type: {
      type: DataTypes.ENUM(...NOTIFICATION_TYPES),
      allowNull: false,
      defaultValue: "info",
    },
    // Product category used by the notification centre filter tabs.
    category: {
      type: DataTypes.STRING(32),
      allowNull: true,
      validate: { isIn: [NOTIFICATION_CATEGORIES] },
    },
    // Short label shown on the card, e.g. "Dispute" or "Payout".
    tag: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    isUrgent: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
    },
    isRead: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: "notification",
    hooks: {
      beforeValidate(notification) {
        const inferred = inferNotificationFields(notification);
        if (!notification.category) notification.category = inferred.category;
        if (!notification.tag) notification.tag = inferred.tag;
        if (notification.isUrgent === null || notification.isUrgent === undefined)
          notification.isUrgent = inferred.isUrgent;
      },
    },
  },
);
