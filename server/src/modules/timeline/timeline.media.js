import { AppError } from "../../utils/error.class.js";
import AssetService from "../../services/assts.services.js";
import { detectUploadMediaKind } from "../../utils/uploadValidation.util.js";

const TYPE_KEYS = {
  post: {
    image: "postAttachmentsImage",
    video: "postAttachmentsVideo",
    document: "postAttachmentsDocuments",
  },
  comment: {
    image: "commentAttachmentsImage",
    video: "commentAttachmentsVideo",
    document: "commentAttachmentsDocuments",
  },
};

// Classification is based on the file's magic bytes and extension rather
// than the client-declared Content-Type, which is attacker controlled.
const mediaKind = (file) => detectUploadMediaKind(file);

/**
 * Uploads the files attached to a timeline post or comment and links them to
 * the owning record. Files are grouped by media kind because every asset type
 * carries its own storage prefix and validation limits.
 */
export async function uploadTimelineMedia({
  files = [],
  ownerType,
  ownerId,
  userId,
  transaction,
}) {
  if (!files.length) return [];

  const typeKeys = TYPE_KEYS[ownerType];
  if (!typeKeys) {
    throw new AppError(500, `Unsupported timeline media owner: ${ownerType}`);
  }

  const groups = { image: [], video: [], document: [] };
  for (const file of files) {
    groups[mediaKind(file)].push(file);
  }

  const uploaded = [];
  for (const [kind, group] of Object.entries(groups)) {
    if (!group.length) continue;
    const result = await AssetService.uploadAsset({
      files: group,
      ownerId,
      typeKey: typeKeys[kind],
      userId,
      label: `${ownerType}-${ownerId}`,
      transaction,
    });
    uploaded.push(...(result.assets || []));
  }
  return uploaded;
}

export default { uploadTimelineMedia };
