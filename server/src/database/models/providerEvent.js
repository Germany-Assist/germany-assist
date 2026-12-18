import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";
import { MAX_EVENT_ATTENDEES } from "../../modules/events/event.constants.js";

/**
 * Platform events (free webinars / live sessions) published by admins.
 * Events are always free, always recorded, have a capacity and a registration
 * deadline, and are linked through an external event URL. Providers and clients
 * can view them but only admins can create or manage them.
 */
class ProviderEvent extends Model {}

ProviderEvent.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    serviceProviderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    createdByUserId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    title: {
      type: DataTypes.STRING(80),
      allowNull: false,
      validate: {
        notEmpty: { msg: "Event title is required" },
        len: { args: [3, 80], msg: "Event title must be 3-80 characters" },
      },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        len: {
          args: [100, 2000],
          msg: "Event description must be 100-2000 characters",
        },
      },
    },
    thumbnail: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    eventDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    startTime: {
      type: DataTypes.STRING(5),
      allowNull: false,
      validate: { is: { args: /^([01]\d|2[0-3]):[0-5]\d$/, msg: "Invalid time" } },
    },
    // Local end time in the event timezone. Legacy rows without an end time
    // are serialized with a 60-minute default until they are edited.
    endTime: {
      type: DataTypes.STRING(5),
      allowNull: true,
      validate: { is: { args: /^([01]\d|2[0-3]):[0-5]\d$/, msg: "Invalid time" } },
    },
    timezone: {
      type: DataTypes.STRING(64),
      allowNull: false,
      defaultValue: "Europe/Berlin",
    },
    registrationDeadline: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    eventLink: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: { isUrl: { msg: "Event link must be a valid URL" } },
    },
    capacity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: { args: [1], msg: "Capacity must be at least 1" },
        max: {
          args: [MAX_EVENT_ATTENDEES],
          msg: `Capacity cannot exceed ${MAX_EVENT_ATTENDEES}`,
        },
      },
    },
    registeredCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    notes: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    price: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
      validate: { isIn: { args: [[0]], msg: "Events are always free" } },
    },
    isRecorded: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    // Published recording of the session. Events are mandatory-recorded, so a
    // completed event without this is flagged in the admin/provider UI.
    recordingUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    recordingPublishedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    // Recording lifecycle tracking (ADR-ENG-EVENTS-RECORDING-01 D1/D2).
    // reminderSentAt/reminderCount drive the automated creator nudge cadence;
    // escalatedAt tracks when admins were last notified about a missing recording.
    recordingReminderSentAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "recording_reminder_sent_at",
    },
    recordingReminderCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      field: "recording_reminder_count",
    },
    recordingEscalatedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "recording_escalated_at",
    },
    status: {
      type: DataTypes.ENUM("active", "completed", "cancelled", "archived"),
      allowNull: false,
      defaultValue: "active",
    },
  },
  {
    sequelize,
    tableName: "provider_events",
    paranoid: true,
    indexes: [
      { fields: ["service_provider_id"] },
      { fields: ["created_by_user_id"] },
      { fields: ["status"] },
      { fields: ["event_date"] },
    ],
  },
);

export default ProviderEvent;
