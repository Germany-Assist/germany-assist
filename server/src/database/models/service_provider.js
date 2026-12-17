import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";
import { v4 as uuidv4 } from "uuid";

class ServiceProvider extends Model {}

ServiceProvider.init(
  {
    id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        notEmpty: { msg: "Name cannot be empty" },
        len: {
          args: [1, 200],
          msg: "Name must be between 1 and 200 characters",
        },
      },
    },
    about: {
      type: DataTypes.TEXT,
      allowNull: true,
      validate: {
        len: {
          args: [0, 600],
          msg: "about must be between 80 and 600 characters",
        },
      },
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notEmpty: { msg: "Email cannot be empty" },
        isEmail: { msg: "Email must be a valid email address" },
      },
    },
    phoneNumber: {
      type: DataTypes.STRING(20),
      allowNull: true,
      validate: {
        is: {
          args: /^\+?[0-9()\-\s]{7,20}$/,
          msg: "Invalid phone number",
        },
      },
    },
    image: {
      type: DataTypes.TEXT,
      allowNull: true,
      validate: {
        isUrl: { msg: "Image must be a valid URL" },
      },
    },
    isVerified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    // Set when the organisation owner completes account deletion. Keeps
    // public provider/service queries hidden even after roles are deactivated.
    isAnonymized: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    rating: {
      type: DataTypes.FLOAT,
      allowNull: true,
      validate: {
        min: { args: [0], msg: "Rating cannot be negative" },
        max: { args: [5], msg: "Rating cannot be greater than 5" },
      },
    },
    type: {
      type: DataTypes.ENUM("freelancer", "company", "school"),
      allowNull: false,
      validate: {
        isIn: {
          args: [["freelancer", "company", "school"]],
          msg: "Type must be 'freelancer', 'company' or 'school'",
        },
      },
    },
    // Legal entity + location details used for in-person services, invoices
    // and local timezone resolution.
    legalName: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
    registrationNumber: {
      type: DataTypes.STRING(80),
      allowNull: true,
    },
    vatId: {
      type: DataTypes.STRING(40),
      allowNull: true,
    },
    legalAddress: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    city: {
      type: DataTypes.STRING(120),
      allowNull: true,
    },
    country: {
      type: DataTypes.STRING(80),
      allowNull: true,
    },
    timezone: {
      type: DataTypes.STRING(64),
      allowNull: true,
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
  },
  {
    sequelize,
    paranoid: true,
  },
);

export default ServiceProvider;
