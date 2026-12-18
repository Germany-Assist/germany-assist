import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

export const SAFETY_SIGNAL_TYPES = [
  "contact_share",
  "payment_steering",
  "cancellation_after_chat",
  "review_burst",
  "velocity_anomaly",
  "multi_account",
  "chargeback_spike",
  "self_dealing",
];

export const SAFETY_SEVERITIES = ["low", "medium", "high", "critical"];

export const SAFETY_ENTITY_TYPES = [
  "user",
  "order",
  "chat",
  "review",
  "service_provider",
];

export const SAFETY_SIGNAL_STATUSES = [
  "open",
  "reviewing",
  "dismissed",
  "confirmed",
  "escalated",
];

/**
 * A single detectable trust & safety signal (ADR 0013). Stores entity
 * references and computed metadata only — never raw message content — so the
 * table stays derived data over orders/chats/reviews the platform already
 * collects.
 */
class SafetySignal extends Model {}

SafetySignal.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    signalType: {
      type: DataTypes.STRING(32),
      allowNull: false,
      field: "signal_type",
      validate: { isIn: [SAFETY_SIGNAL_TYPES] },
    },
    severity: {
      type: DataTypes.STRING(16),
      allowNull: false,
      validate: { isIn: [SAFETY_SEVERITIES] },
    },
    entityType: {
      type: DataTypes.STRING(32),
      allowNull: false,
      field: "entity_type",
      validate: { isIn: [SAFETY_ENTITY_TYPES] },
    },
    entityId: {
      type: DataTypes.STRING(64),
      allowNull: false,
      field: "entity_id",
    },
    actorUserId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "actor_user_id",
    },
    subjectUserId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "subject_user_id",
    },
    metadata: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
    },
    score: {
      type: DataTypes.DOUBLE,
      allowNull: false,
      defaultValue: 0,
      validate: { min: 0, max: 1 },
    },
    status: {
      type: DataTypes.STRING(16),
      allowNull: false,
      defaultValue: "open",
      validate: { isIn: [SAFETY_SIGNAL_STATUSES] },
    },
  },
  {
    sequelize,
    tableName: "safety_signals",
    timestamps: true,
    indexes: [
      { fields: ["signal_type", "status"] },
      { fields: ["entity_type", "entity_id"] },
      { fields: ["actor_user_id"] },
      { fields: ["subject_user_id"] },
      { fields: ["created_at"] },
    ],
  },
);

export default SafetySignal;
