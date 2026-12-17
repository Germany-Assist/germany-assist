// models/Notification.js
import { Model, DataTypes, QueryTypes } from "sequelize";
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
      // Outgoing notifications stop for accounts deactivated/completed by
      // account deletion and for closing or deleted provider organisations.
      // Only admin notifications are exempt. Suppressed rows are detached from
      // every recipient scope so they never surface anywhere.
      async beforeCreate(notification) {
        if (notification.isAdmin) return;
        let suppressed = false;
        if (notification.userId) {
          const rows = await sequelize.query(
            `SELECT id, is_deactivated, deleted_at FROM users
              WHERE id = :id LIMIT 1`,
            {
              replacements: { id: notification.userId },
              type: QueryTypes.SELECT,
            },
          );
          const user = rows?.[0];
          // Fail closed: a missing or soft-deleted/completed user, or a
          // grace-period deactivated user, must not receive notifications.
          suppressed = Boolean(
            !user ||
              user.is_deactivated === true ||
              (user.deleted_at !== null && user.deleted_at !== undefined),
          );
        }
        if (!suppressed && notification.serviceProviderId) {
          const providerRows = await sequelize.query(
            `SELECT id, is_anonymized, deleted_at FROM service_providers
              WHERE id = :providerId LIMIT 1`,
            {
              replacements: { providerId: notification.serviceProviderId },
              type: QueryTypes.SELECT,
            },
          );
          const provider = providerRows?.[0];
          if (
            !provider ||
            provider.is_anonymized === true ||
            (provider.deleted_at !== null && provider.deleted_at !== undefined)
          ) {
            suppressed = true;
          } else {
            const memberRows = await sequelize.query(
              `SELECT ur.role, u.is_deactivated, u.deleted_at
                 FROM user_roles ur
                 JOIN users u ON u.id = ur.user_id
                WHERE ur.related_type = 'ServiceProvider'
                  AND ur.related_id = :providerId
                  AND ur.role IN ('service_provider_root', 'service_provider_rep')
                  AND ur.is_active = true`,
              {
                replacements: { providerId: notification.serviceProviderId },
                type: QueryTypes.SELECT,
              },
            );
            const activeMembers = (memberRows || []).filter(
              (row) =>
                row.deleted_at === null || row.deleted_at === undefined,
            );
            if (activeMembers.length === 0) {
              suppressed = true;
            } else if (
              activeMembers.some(
                (row) =>
                  row.role === "service_provider_root" &&
                  row.is_deactivated === true,
              )
            ) {
              suppressed = true;
            } else if (
              activeMembers.every((row) => row.is_deactivated === true)
            ) {
              suppressed = true;
            }
          }
        }
        if (suppressed) {
          notification.userId = null;
          notification.serviceProviderId = null;
          notification.isRead = true;
          notification.title = null;
          notification.message = null;
          notification.url = null;
          notification.metadata = null;
        }
      },
    },
  },
);
