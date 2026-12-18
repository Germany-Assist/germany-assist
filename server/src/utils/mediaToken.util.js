import jwt from "jsonwebtoken";
import { ACCESS_TOKEN_SECRET } from "../configs/serverConfig.js";
import { AppError } from "./error.class.js";

// Clients keep the media URLs they receive for the whole session (open
// threads, workspaces, cached lists), so a 1h token broke images and
// attachments mid-session. 24h covers any realistic session while keeping
// leaked links short-lived; display pictures under the public image prefixes
// no longer need tokens at all (stable /media URLs, see s3Configs).
const MEDIA_TOKEN_TTL = "24h";
const ATTACHMENT_TOKEN_TTL = "24h";

export function createMediaToken(assetId) {
  return jwt.sign({ assetId, kind: "media" }, ACCESS_TOKEN_SECRET, {
    expiresIn: MEDIA_TOKEN_TTL,
  });
}

export function verifyMediaToken(token) {
  try {
    const payload = jwt.verify(token, ACCESS_TOKEN_SECRET);
    if (payload?.kind !== "media" || !payload.assetId) {
      throw new Error("not a media token");
    }
    return payload;
  } catch {
    throw new AppError(
      403,
      "invalid or expired media link",
      true,
      "invalid or expired media link",
    );
  }
}

/**
 * Short-lived token for a private uploaded attachment (chat messages, dispute
 * evidence). The token is bound to one object key so a browser can download
 * the file from a plain link without exposing the S3 bucket or any other key.
 */
export function createAttachmentToken({
  key,
  name = "attachment",
  mimeType = "application/octet-stream",
  mediaType = "document",
}) {
  return jwt.sign(
    { key, name, mimeType, mediaType, kind: "attachment" },
    ACCESS_TOKEN_SECRET,
    { expiresIn: ATTACHMENT_TOKEN_TTL },
  );
}

export function verifyAttachmentToken(token) {
  try {
    const payload = jwt.verify(token, ACCESS_TOKEN_SECRET);
    if (payload?.kind !== "attachment" || !payload.key) {
      throw new Error("not an attachment token");
    }
    return payload;
  } catch {
    throw new AppError(
      403,
      "invalid or expired attachment link",
      true,
      "invalid or expired attachment link",
    );
  }
}

export default {
  createMediaToken,
  verifyMediaToken,
  createAttachmentToken,
  verifyAttachmentToken,
};
