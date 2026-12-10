import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

class Service extends Model {}

Service.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    title: {
      type: DataTypes.STRING(50),
      allowNull: false,
      validate: {
        notEmpty: { msg: "Title cannot be empty" },
        len: {
          args: [3, 80],
          msg: "Title must be between 3 and 80 characters",
        },
      },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: { msg: "Description cannot be empty" },
        len: {
          args: [10, 5000],
          msg: "Description must be between 10 and 5000 characters",
        },
      },
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        isInt: { msg: "UserId must be an integer" },
        min: { args: [1], msg: "UserId must be greater than 0" },
      },
    },
    serviceProviderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        isInt: { msg: "ServiceProviderId must be an integer" },
        min: { args: [1], msg: "ServiceProviderId must be greater than 0" },
      },
    },
    views: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      validate: {
        isInt: { msg: "Views must be an integer" },
        min: { args: [0], msg: "Views cannot be negative" },
      },
    },
    type: {
      type: DataTypes.ENUM("timeline", "oneTime"),
      allowNull: false,
      validate: {
        notEmpty: { msg: "Type cannot be empty" },
        isIn: {
          args: [["oneTime", "timeline"]],
          msg: "Type must be one of: oneTime, timeline",
        },
      },
    },
    rating: {
      type: DataTypes.FLOAT,
      allowNull: true,
      validate: {
        isNumeric: { msg: "Rating must be a number" },
        min: { args: [0], msg: "Rating cannot be negative" },
        max: { args: [5], msg: "Rating cannot be greater than 5" },
      },
    },
    subcategoryId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        isInt: { msg: "category id must be an integer" },
        min: { args: [1], msg: "category id must be greater than 0" },
      },
    },
    totalReviews: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      validate: {
        isInt: { msg: "Total reviews must be an integer" },
        min: { args: [0], msg: "Total reviews cannot be negative" },
      },
    },
    status: {
      type: DataTypes.ENUM(
        "approved",
        "draft",
        "pending",
        "rejected",
        "archived",
      ),
      allowNull: false,
      defaultValue: "draft",
    },
    isPaused: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    rejectionReason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    deliveryMode: {
      type: DataTypes.ENUM("online", "hybrid", "inPerson"),
      allowNull: false,
      defaultValue: "online",
    },
    requirements: {
      type: DataTypes.JSONB,
      defaultValue: [],
      allowNull: false,
    },
    // Individual session calendar for one-time services. Each entry is
    // { date: "YYYY-MM-DD", start: "HH:mm", end: "HH:mm" }.
    sessions: {
      type: DataTypes.JSONB,
      defaultValue: [],
      allowNull: false,
    },
    // One static room link used for every scheduled session.
    meetingLink: {
      type: DataTypes.STRING(2048),
      allowNull: true,
    },
    // Ordered list of asset names. The first entry is the media highlighted
    // first on the public service page and in social previews.
    mediaOrder: {
      type: DataTypes.JSONB,
      defaultValue: [],
      allowNull: false,
    },

    owner: {
      type: DataTypes.VIRTUAL,
      get() {
        return this.serviceProviderId;
      },
    },
  },
  {
    sequelize,
    paranoid: true,
  },
);

export default Service;
