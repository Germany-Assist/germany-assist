import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * A confirmed registration for a platform event. Signed-in users are linked
 * through userId; anonymous visitors supply name, profession and email.
 */
class EventRegistration extends Model {}

EventRegistration.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    eventId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    name: {
      type: DataTypes.STRING(120),
      allowNull: false,
      validate: {
        notEmpty: { msg: "Name is required" },
        len: { args: [2, 120], msg: "Name must be 2-120 characters" },
      },
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: { isEmail: { msg: "Invalid email" } },
    },
    profession: {
      type: DataTypes.STRING(120),
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM("confirmed", "cancelled"),
      allowNull: false,
      defaultValue: "confirmed",
    },
    confirmationSentAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    reminder24SentAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    reminder1SentAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: "event_registrations",
    paranoid: true,
    indexes: [
      { fields: ["event_id"] },
      { fields: ["user_id"] },
      { fields: ["email"] },
      { unique: true, fields: ["event_id", "email"] },
    ],
  },
);

export default EventRegistration;
