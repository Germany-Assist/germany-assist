import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

class UserProfile extends Model {}

UserProfile.init(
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
    nationality: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    countryOfResidence: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    phoneNumber: {
      type: DataTypes.STRING,
      allowNull: true,
      validate: {
        is: {
          args: /^\+?[0-9()\-\s]{7,20}$/,
          msg: "Invalid phone number",
        },
      },
    },
    dob: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    // Onboarding questionnaire answers.
    background: {
      type: DataTypes.ENUM(
        "student",
        "job_seeker",
        "skilled_worker",
        "ausbildung",
        "other",
      ),
      allowNull: true,
    },
    objective: {
      type: DataTypes.ENUM("study", "work", "ausbildung", "relocation"),
      allowNull: true,
    },
    readiness: {
      type: DataTypes.ENUM("exploring", "preparing", "ready_to_apply", "already_moving"),
      allowNull: true,
    },
    germanLevel: {
      type: DataTypes.ENUM("none", "a1", "a2", "b1", "b2", "c1", "c2", "native"),
      allowNull: true,
    },
    englishLevel: {
      type: DataTypes.ENUM("none", "a1", "a2", "b1", "b2", "c1", "c2", "native"),
      allowNull: true,
    },
    city: {
      type: DataTypes.STRING(120),
      allowNull: true,
    },
  },
  {
    sequelize,
    paranoid: true,
    modelName: "UserProfile",
  },
);

export default UserProfile;
