import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";
import { v4 as uuidv4 } from "uuid";

/**
 * An audio file uploaded by one side of a call.
 *
 * Each participant records the mixed call locally (their microphone plus the
 * remote track) and uploads it when the call ends. Keeping one file per side
 * means an interrupted upload never removes the other side's copy.
 */
class CallRecording extends Model {}

CallRecording.init(
  {
    id: {
      type: DataTypes.UUID,
      allowNull: false,
      defaultValue: uuidv4,
      unique: true,
      primaryKey: true,
    },
    callId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    chatId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    key: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    mimeType: {
      type: DataTypes.STRING(120),
      allowNull: false,
      defaultValue: "audio/webm",
    },
    size: {
      type: DataTypes.BIGINT,
      allowNull: false,
      defaultValue: 0,
    },
    durationMs: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    status: {
      type: DataTypes.STRING(24),
      allowNull: false,
      defaultValue: "stored",
    },
  },
  {
    sequelize,
    timestamps: true,
    indexes: [
      { fields: ["call_id"] },
      { fields: ["chat_id"] },
      { fields: ["user_id"] },
    ],
  },
);

export default CallRecording;
