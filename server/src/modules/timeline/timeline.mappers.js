import hashIdUtil from "../../utils/hashId.util.js";
import {
  generateDownloadUrl,
  stableDisplayImageUrl,
} from "../../configs/s3Configs.js";
import { mediaUrlForAsset } from "../../utils/mediaUrl.util.js";

async function formatAsset(asset) {
  const plain = asset?.get ? asset.get({ plain: true }) : asset;
  // Never ship the internal S3 object key to clients.
  const { key: _key, thumb: _thumb, ...safe } = plain || {};
  return {
    ...safe,
    url:
      mediaUrlForAsset(plain) ||
      (await generateDownloadUrl(plain.url)),
  };
}

async function formatPost(post) {
  let assets = [];
  if (post.Assets && post.Assets.length > 0) {
    assets = await Promise.all(post.Assets.map(formatAsset));
  }
  return {
    id: hashIdUtil.hashIdEncode(post.id),
    description: post.description,
    assets,
    commentsCount: post.commentsCount,
    createdAt: post.createdAt,
    isPinned: Boolean(post.isPinned),
  };
}

async function sanitizeTimeline(timeline) {
  return {
    id: hashIdUtil.hashIdEncode(timeline.id),
    ...(timeline.serviceId && {
      serviceId: hashIdUtil.hashIdEncode(timeline.serviceId),
    }),
    ...(timeline.label && {
      label: timeline.label,
      price: Number(timeline.price),
      startDate: timeline.startDate,
      endDate: timeline.endDate,
      deadlineDate: timeline.deadlineDate,
      maxParticipants: timeline.maxParticipants,
      sessions: Array.isArray(timeline.sessions) ? timeline.sessions : [],
      isArchived: Boolean(timeline.isArchived),
    }),
    ...(timeline.Service?.title && { serviceTitle: timeline.Service.title }),
    ...(timeline.Service?.ServiceProvider && {
      provider: {
        id: hashIdUtil.hashIdEncode(timeline.Service.ServiceProvider.id),
        name: timeline.Service.ServiceProvider.name,
        image: stableDisplayImageUrl(timeline.Service.ServiceProvider.image),
      },
    }),
    posts: await Promise.all(timeline.Posts?.map(formatPost)),
  };
}
const timelineMappers = { sanitizeTimeline };
export default timelineMappers;
