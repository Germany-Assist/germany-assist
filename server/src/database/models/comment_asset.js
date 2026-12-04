import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

export default class CommentAsset extends Model {}

CommentAsset.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    commentId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    assetId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: "CommentAsset",
    tableName: "comment_assets",
    paranoid: true,
    indexes: [
      {
        unique: true,
        fields: ["comment_id", "asset_id"],
      },
    ],
  },
);
