import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";
import { v4 as uuidv4 } from "uuid";

/**
 * A job post created by an employer from their portal (ADR 0015 §4.1). Job
 * posts are INTERNAL in Phase 1 — they are not publicly listed (the /jobs page
 * stays a placeholder) and serve as context for contact requests and candidate
 * targeting. Only `active` posts can be referenced in contact requests.
 */
class JobPost extends Model {}

JobPost.init(
  {
    id: {
      type: DataTypes.UUID,
      allowNull: false,
      defaultValue: uuidv4,
      unique: true,
      primaryKey: true,
    },
    employerProfileId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        notEmpty: { msg: "Title cannot be empty" },
      },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    professionCategory: {
      type: DataTypes.STRING(120),
      allowNull: true,
    },
    employmentType: {
      type: DataTypes.ENUM(
        "full_time",
        "part_time",
        "contract",
        "internship",
        "ausbildung",
      ),
      allowNull: true,
    },
    location: {
      type: DataTypes.STRING(120),
      allowNull: true,
    },
    salaryMin: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    salaryMax: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    germanLevelRequired: {
      type: DataTypes.ENUM("none", "a1", "a2", "b1", "b2", "c1", "c2"),
      allowNull: false,
      defaultValue: "none",
    },
    englishLevelRequired: {
      type: DataTypes.ENUM("none", "a1", "a2", "b1", "b2", "c1", "c2"),
      allowNull: false,
      defaultValue: "none",
    },
    status: {
      type: DataTypes.ENUM("draft", "active", "paused", "closed"),
      allowNull: false,
      defaultValue: "draft",
    },
    // Admin moderation overlay (ADR 0017 D1). Admins moderate status only —
    // they never delete employer data. `moderatedStatus` flags a post for
    // review without changing the employer-visible status; `moderationNote`
    // is the admin note visible to admins/super_admins.
    moderatedStatus: {
      type: DataTypes.ENUM("none", "flagged"),
      allowNull: false,
      defaultValue: "none",
    },
    moderationNote: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    viewsCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    createdByUserId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: "job_posts",
    underscored: true,
    paranoid: true,
    indexes: [
      { fields: ["employer_profile_id"] },
      { fields: ["status"] },
    ],
  },
);

export default JobPost;
