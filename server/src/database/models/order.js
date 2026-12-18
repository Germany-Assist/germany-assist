import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

export default class Order extends Model {}

Order.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    status: {
      type: DataTypes.ENUM(
        "refunded",
        "active",
        "pending_completion",
        "completed",
        "cancelled",
        "pending_acceptance",
      ),
      allowNull: false,
    },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    relatedId: { type: DataTypes.INTEGER, allowNull: false },
    relatedType: {
      type: DataTypes.ENUM("timeline", "oneTime"),
      allowNull: false,
    },
    serviceId: { type: DataTypes.INTEGER, allowNull: false },
    serviceProviderId: { type: DataTypes.INTEGER, allowNull: false },
    stripePaymentIntentId: { type: DataTypes.STRING, unique: true },
    currency: { type: DataTypes.STRING, defaultValue: "eur" },
    amount: { type: DataTypes.FLOAT, allowNull: false },
    // What the client actually paid at the card, when the presentment
    // currency differs from the EUR ledger currency: integer cents in the
    // presentment currency plus its ISO code. Null for orders that never
    // went through a card charge (free / fully credited).
    presentmentAmount: { type: DataTypes.INTEGER, allowNull: true },
    presentmentCurrency: { type: DataTypes.STRING(8), allowNull: true },
    // Provider acceptance window (3 days from purchase).
    acceptanceDeadline: { type: DataTypes.DATE, allowNull: true },
    acceptedAt: { type: DataTypes.DATE, allowNull: true },
    declinedAt: { type: DataTypes.DATE, allowNull: true },
    declineReason: { type: DataTypes.TEXT, allowNull: true },
    // Completion deadline derived from the purchased variant/timeline.
    dueAt: { type: DataTypes.DATE, allowNull: true },
    // Cron flags so each approaching-deadline reminder is sent once.
    acceptanceReminderSentAt: { type: DataTypes.DATE, allowNull: true },
    deadlineReminderSentAt: { type: DataTypes.DATE, allowNull: true },
    deliveredAt: { type: DataTypes.DATE, allowNull: true },
    // End of the client review window (deliveredAt + ESCROW_HOLD_DAYS).
    reviewEndsAt: { type: DataTypes.DATE, allowNull: true },
    cancelledAt: { type: DataTypes.DATE, allowNull: true },
    cancellationReason: { type: DataTypes.TEXT, allowNull: true },
    cancellationRequestedAt: { type: DataTypes.DATE, allowNull: true },
    cancellationRequestedBy: {
      type: DataTypes.ENUM("client", "provider"),
      allowNull: true,
    },
    // Who ended the order, so provider-initiated cancellations can be tracked
    // separately from client requests and automatic expiry.
    cancelledBy: {
      type: DataTypes.ENUM("client", "provider", "system", "admin"),
      allowNull: true,
    },
    // How a refund was actually returned: to the card, as account credit, both,
    // or nothing for free orders.
    refundMethod: {
      type: DataTypes.ENUM("card", "credit", "mixed", "none"),
      allowNull: true,
    },
    refundedAt: { type: DataTypes.DATE, allowNull: true },
    // Reminder flags for the client review window and overdue one-time work.
    reviewReminderSentAt: { type: DataTypes.DATE, allowNull: true },
    overdueReminderSentAt: { type: DataTypes.DATE, allowNull: true },
    // First provider reply in the order conversation; powers response-time
    // performance badges without scanning chat JSON on every request.
    firstResponseAt: { type: DataTypes.DATE, allowNull: true },
  },
  {
    sequelize,
    paranoid: true,
    modelName: "Order",
  },
);
