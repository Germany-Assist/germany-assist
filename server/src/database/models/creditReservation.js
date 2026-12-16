import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * Server-side hold on a client's account credit while a card checkout is in
 * flight. Available credit is the ledger sum minus active reservations, so the
 * same credit can never be promised to two PaymentIntents at once. A
 * reservation is either consumed into a `credit_applied` ledger entry (order
 * created) or released (payment failed/cancelled/expired/invalid).
 */
class CreditReservation extends Model {}

CreditReservation.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    paymentIntentId: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    reference: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    idempotencyKey: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    // Positive amount of account credit held, in EUR.
    amountEuros: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
    },
    currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      defaultValue: "eur",
    },
    status: {
      type: DataTypes.ENUM("reserved", "consumed", "released"),
      allowNull: false,
      defaultValue: "reserved",
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    consumedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    releasedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    releaseReason: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    metadata: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
    },
  },
  {
    sequelize,
    tableName: "credit_reservations",
    modelName: "CreditReservation",
    paranoid: false,
    indexes: [
      {
        name: "credit_reservations_reference_key",
        unique: true,
        fields: ["reference"],
      },
      {
        name: "credit_reservations_user_idempotency_key",
        unique: true,
        fields: ["user_id", "idempotency_key"],
      },
      {
        name: "credit_reservations_user_status_idx",
        fields: ["user_id", "status"],
      },
      {
        name: "credit_reservations_payment_intent_idx",
        fields: ["payment_intent_id"],
      },
    ],
  },
);

export default CreditReservation;
