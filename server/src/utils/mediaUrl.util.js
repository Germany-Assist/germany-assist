import hashIdUtil from "./hashId.util.js";
import { createMediaToken } from "./mediaToken.util.js";

/**
 * Builds a same-origin URL for a stored asset. The signed token lets the
 * browser load images and video without an Authorization header while keeping
 * the object private and expiring the link.
 */
export function mediaUrlForAsset(asset) {
  if (!asset?.id) return null;
  const id = hashIdUtil.hashIdEncode(asset.id);
  const token = createMediaToken(asset.id);
  return `/api/media/${id}?token=${encodeURIComponent(token)}`;
}

export default { mediaUrlForAsset };
