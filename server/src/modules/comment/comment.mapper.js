import hashIdUtil from "../../utils/hashId.util.js";
import { generateDownloadUrl } from "../../configs/s3Configs.js";
import { mediaUrlForAsset } from "../../utils/mediaUrl.util.js";

const sanitizeAssets = async (assets = []) => {
  return Promise.all(
    assets.map(async (asset) => {
      const plain = asset?.get ? asset.get({ plain: true }) : asset;
      return {
        key: plain.key,
        name: plain.name,
        mediaType: plain.mediaType,
        thumb: Boolean(plain.thumb),
        url:
          mediaUrlForAsset(plain) || (await generateDownloadUrl(plain.url)),
      };
    }),
  );
};

const sanitizeComment = async (comment) => {
  return {
    id: hashIdUtil.hashIdEncode(comment.id),
    commentBody: comment.body,
    ...(comment.parentId && {
      parentId: hashIdUtil.hashIdEncode(comment.parentId),
    }),
    isPinned: Boolean(comment.isPinned),
    user: {
      id: hashIdUtil.hashIdEncode(comment.user.id),
      firstName: comment.user.firstName,
      lastName: comment.user.lastName,
      email: comment.user.email,
      role: comment.user.UserRole?.role || null,
    },
    assets: await sanitizeAssets(comment.assets || []),
    createdAt: comment.createdAt,
  };
};

const sanitizeComments = (comments) => {
  return Promise.all(comments.map((comment) => sanitizeComment(comment)));
};

const commentMappers = { sanitizeComment, sanitizeComments };
export default commentMappers;
