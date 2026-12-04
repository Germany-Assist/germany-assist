import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";
import { v4 as uuidv4 } from "uuid";
import { AppError } from "../../utils/error.class.js";

/**
 * A 1:1 voice call placed from a conversation.
 *
 * The row is created when the caller rings the other participant and is kept
 * as the permanent call history entry for the chat. Recordings are stored in
 * `CallRecording` rows so a call can keep one audio file per participant.
 */
class Call extends Model {}

Call.init(
  {
    id: {
      type: DataTypes.UUID,
      allowNull: false,
      defaultValue: uuidv4,
      unique: true,
      primaryKey: true,
      validate: {
        isUUID: { args: 4, msg: "ID must be a valid UUIDv4" },
      },
    },
    chatId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    initiatedBy: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    participants: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: sequelize.literal("'[]'::jsonb"),
      validate: {
        isArray(value) {
          if (!Array.isArray(value)) {
            throw new AppError(422, "Participants must be an array", false);
          }
        },
        hasAtLeastTwoParticipants(value) {
          if (Array.isArray(value) && value.length < 2) {
            throw new AppError(
              422,
              "There must be at least two participants",
              false,
            );
          }
        },
      },
    },
    answeredBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    status: {
      type: DataTypes.STRING(24),
      allowNull: false,
      defaultValue: "ringing",
    },
    startedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    answeredAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    endedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    durationSeconds: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    endedBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    endReason: {
      type: DataTypes.STRING(40),
      allowNull: true,
    },
    consent: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: sequelize.literal("'{}'::jsonb"),
    },
    metadata: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
  },
  {
    sequelize,
    timestamps: true,
    indexes: [
      { fields: ["chat_id"] },
      { fields: ["started_at"] },
      { fields: ["status"] },
    ],
  },
);

export default Call;
