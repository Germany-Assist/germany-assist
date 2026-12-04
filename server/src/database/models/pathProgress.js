import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * Server-side mirror of the guided relocation path progress that used to live
 * only in localStorage. The client keeps localStorage as an offline cache and
 * syncs here when authenticated.
 */
export default class PathProgress extends Model {}

PathProgress.init(
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    userId: { type: DataTypes.INTEGER, allowNull: false, field: "user_id" },
    pathId: { type: DataTypes.STRING(120), allowNull: false, field: "path_id" },
    completed: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
    },
    startedAt: { type: DataTypes.DATE, allowNull: true, field: "started_at" },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "updated_at",
    },
    completedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "completed_at",
    },
    level: { type: DataTypes.STRING(40), allowNull: true },
    xp: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    profession: { type: DataTypes.STRING(80), allowNull: true },
    goal: { type: DataTypes.STRING(80), allowNull: true },
    nationality: { type: DataTypes.STRING(2), allowNull: true },
    countryOfResidence: {
      type: DataTypes.STRING(2),
      allowNull: true,
      field: "country_of_residence",
    },
  },
  {
    sequelize,
    tableName: "path_progress",
    timestamps: false,
    indexes: [
      { unique: true, fields: ["user_id", "path_id"] },
      { fields: ["path_id", "updated_at"] },
    ],
  },
);
