import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * Badge catalogue. Qualification badges are awarded from approved category
 * credentials; performance badges are recomputed on a schedule.
 */
class Badge extends Model {}

Badge.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    key: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
    },
    name: {
      type: DataTypes.STRING(80),
      allowNull: false,
    },
    kind: {
      type: DataTypes.ENUM("qualification", "performance"),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    // Optional category scope for qualification badges.
    categoryId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    validityDays: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    icon: {
      type: DataTypes.STRING(16),
      allowNull: true,
      defaultValue: "🏅",
    },
    sortOrder: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
  },
  {
    sequelize,
    tableName: "badges",
    paranoid: false,
    indexes: [{ fields: ["kind"] }, { fields: ["category_id"] }],
  },
);

export default Badge;
