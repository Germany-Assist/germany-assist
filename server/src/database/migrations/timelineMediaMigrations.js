import db from "../index.js";

/**
 * Asset type rows are data, not schema, so `sequelize.sync({ alter: true })`
 * does not update them. Existing installations need the timeline media limits
 * raised and the new comment attachment types inserted.
 */
const TIMELINE_ASSET_TYPES = [
  {
    key: "postAttachmentsImage",
    limit: "6",
    basekey: "images/post/attachments",
    size: 3000000,
    thumb: false,
    mediaType: "image",
    ownerType: "post",
  },
  {
    key: "postAttachmentsVideo",
    limit: "2",
    basekey: "videos/post/attachments",
    size: 15000000,
    thumb: false,
    mediaType: "video",
    ownerType: "post",
  },
  {
    key: "postAttachmentsDocuments",
    limit: "3",
    basekey: "documents/post/attachments",
    size: 3000000,
    thumb: false,
    mediaType: "document",
    ownerType: "post",
  },
  {
    key: "commentAttachmentsImage",
    limit: "4",
    basekey: "images/comments/attachments",
    size: 3000000,
    thumb: false,
    mediaType: "image",
    ownerType: "comment",
  },
  {
    key: "commentAttachmentsVideo",
    limit: "1",
    basekey: "videos/comments/attachments",
    size: 15000000,
    thumb: false,
    mediaType: "video",
    ownerType: "comment",
  },
  {
    key: "commentAttachmentsDocuments",
    limit: "2",
    basekey: "documents/comments/attachments",
    size: 3000000,
    thumb: false,
    mediaType: "document",
    ownerType: "comment",
  },
];

export async function applyTimelineMediaMigrations() {
  for (const assetType of TIMELINE_ASSET_TYPES) {
    const existing = await db.AssetTypes.findOne({
      where: { key: assetType.key },
    });
    if (existing) {
      await existing.update(assetType);
    } else {
      await db.AssetTypes.create(assetType);
    }
  }
}

export default applyTimelineMediaMigrations;
