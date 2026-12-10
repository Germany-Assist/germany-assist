import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";
import { v4 as uuidv4 } from "uuid";
import { AppError } from "../../utils/error.class.js";

class Chat extends Model {}

Chat.init(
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
    conversation: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: sequelize.literal("'[]'::jsonb"),
      validate: {
        isArray(value) {
          if (!Array.isArray(value)) {
            throw new AppError(422, "Conversation must be an array", false);
          }
        },
      },
    },
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    // Pre-sale enquiries can be linked to the service the client asked about.
    // Order and timeline threads derive their service from orderId/timelineId
    // instead, so this stays null for them.
    serviceId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    // Chat routing: general 1:1 enquiries, order-scoped threads, and shared
    // timeline cohort threads. Enforced server-side, never trusted from input.
    context: {
      type: DataTypes.ENUM("general", "order", "timeline"),
      allowNull: false,
      defaultValue: "general",
    },
    timelineId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    participants: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: sequelize.literal("'{}'::jsonb"),
      validate: {
        isObject(value) {
          if (
            typeof value !== "object" ||
            Array.isArray(value) ||
            value === null
          ) {
            throw new AppError(422, "Participants must be an object", false);
          }
        },
        hasAtLeastTwoParticipants(value) {
          if (Object.keys(value).length < 2) {
            throw new AppError(
              422,
              "There must be at least two participants",
              false
            );
          }
        },
      },
    },
  },
  {
    sequelize,
    paranoid: true,
    indexes: [
      { fields: ["order_id"] },
      { fields: ["service_id"] },
    ],
  }
);

export default Chat;
