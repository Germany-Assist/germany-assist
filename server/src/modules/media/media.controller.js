import { GetObjectCommand } from "@aws-sdk/client-s3";
import db from "../../database/index.js";
import {
  s3,
  S3_BUCKET_NAME,
  objectKeyFromUrl,
  getObjectFromS3,
} from "../../configs/s3Configs.js";
import hashIdUtil from "../../utils/hashId.util.js";
import {
  verifyMediaToken,
  verifyAttachmentToken,
} from "../../utils/mediaToken.util.js";
import { AppError } from "../../utils/error.class.js";

const ATTACHMENT_PREFIXES = ["chat/", "disputes/"];

const SAFE_IMAGE_TYPES = new Set([
  "image/webp",
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/gif",
]);
const SAFE_VIDEO_TYPES = new Set(["video/mp4", "video/webm"]);
const SAFE_AUDIO_TYPES = new Set([
  "audio/webm",
  "audio/ogg",
  "audio/mpeg",
  "audio/wav",
  "audio/mp4",
  "audio/aac",
]);
const SAFE_IMAGE_EXTENSIONS = new Set([".webp", ".png", ".jpg", ".jpeg", ".gif"]);
const SAFE_DOCUMENT_TYPES_BY_EXT = {
  ".pdf": "application/pdf",
};

const MEDIA_CSP = "default-src 'none'; sandbox";

function normalizeContentType(value) {
  return String(value || "")
    .split(";")[0]
    .trim()
    .toLowerCase();
}

function keyExtension(key) {
  const base = String(key || "").split("/").pop() || "";
  const index = base.lastIndexOf(".");
  return index >= 0 ? base.slice(index).toLowerCase() : "";
}

function fileNameFor(name, key) {
  const baseName = String(key || "").split("/").pop() || "attachment";
  let nameValue = String(name || baseName).trim() || baseName;
  const ext = keyExtension(key);
  if (ext && !nameValue.toLowerCase().includes(ext)) {
    // Asset names are opaque ids without the file extension; keep the
    // download filename aligned with the stored object.
    nameValue = `${nameValue}${ext}`;
  }
  return nameValue;
}

function contentDisposition(filename, disposition = "attachment") {
  const name = String(filename || "attachment")
    .replace(/[\r\n"]/g, "_")
    .slice(0, 180);
  const ascii = name.replace(/[^\x20-\x7E]/g, "_") || "attachment";
  return `${disposition}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

function safeMediaType(mediaType, objectContentType, key) {
  const declared = normalizeContentType(objectContentType);
  const kind = String(mediaType || "").toLowerCase();
  if (kind === "image") {
    const ext = keyExtension(key);
    if (!SAFE_IMAGE_EXTENSIONS.has(ext) || !SAFE_IMAGE_TYPES.has(declared)) {
      return {
        contentType: "application/octet-stream",
        disposition: "attachment",
      };
    }
    return { contentType: declared, disposition: "inline" };
  }
  if (kind === "video") {
    return {
      contentType: SAFE_VIDEO_TYPES.has(declared) ? declared : "video/mp4",
      disposition: "inline",
    };
  }
  if (kind === "audio") {
    return {
      contentType: SAFE_AUDIO_TYPES.has(declared) ? declared : "audio/mpeg",
      disposition: "inline",
    };
  }
  // Documents (and any unknown media type) are always served as an
  // attachment. Only a verified PDF pair gets application/pdf; everything
  // else (including legacy objects with attacker-controlled Content-Type)
  // falls back to application/octet-stream.
  const expected = SAFE_DOCUMENT_TYPES_BY_EXT[keyExtension(key)];
  return {
    contentType:
      expected && expected === declared ? expected : "application/octet-stream",
    disposition: "attachment",
  };
}

function setMediaSecurityHeaders(res, { contentType, disposition, filename }) {
  res.setHeader("Content-Type", contentType);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Security-Policy", MEDIA_CSP);
  res.setHeader("Content-Disposition", contentDisposition(filename, disposition));
}

async function getMedia(req, res, next) {
  try {
    const assetId = hashIdUtil.hashIdDecode(req.params.assetId);
    if (!assetId) {
      throw new AppError(422, "invalid asset id", true, "invalid asset id");
    }

    const token = verifyMediaToken(req.query.token);
    if (String(token.assetId) !== String(assetId)) {
      throw new AppError(403, "permission denied", true, "permission denied");
    }

    const asset = await db.Asset.findByPk(assetId, {
      attributes: ["id", "url", "mediaType", "name"],
    });
    if (!asset?.url) {
      throw new AppError(404, "asset not found", true, "asset not found");
    }

    const key = objectKeyFromUrl(asset.url);
    const range = req.headers.range;
    const object = await s3.send(
      new GetObjectCommand({
        Bucket: S3_BUCKET_NAME,
        Key: key,
        ...(range ? { Range: range } : {}),
      }),
    );

    const safe = safeMediaType(asset.mediaType, object.ContentType, key);
    setMediaSecurityHeaders(res, {
      ...safe,
      filename: fileNameFor(asset.name, key),
    });
    if (object.ContentLength !== undefined) {
      res.setHeader("Content-Length", object.ContentLength);
    }
    if (object.ContentRange) {
      res.status(206);
      res.setHeader("Content-Range", object.ContentRange);
    }
    res.setHeader("Accept-Ranges", object.AcceptRanges || "bytes");
    res.setHeader("Cache-Control", "private, max-age=300");

    if (object.Body?.pipe) {
      object.Body.pipe(res);
    } else {
      const bytes = await object.Body.transformToByteArray();
      res.send(Buffer.from(bytes));
    }
  } catch (error) {
    if (error?.name === "NoSuchKey") {
      next(new AppError(404, "asset not found", true, "asset not found"));
      return;
    }
    next(error);
  }
}

async function getAttachment(req, res, next) {
  try {
    const token = verifyAttachmentToken(req.params.token);
    const key = String(token.key || "");
    const allowed =
      ATTACHMENT_PREFIXES.some((prefix) => key.startsWith(prefix)) &&
      !key.includes("..");
    if (!allowed) {
      throw new AppError(403, "invalid attachment key", true, "permission denied");
    }

    const object = await getObjectFromS3(key);
    const safe = safeMediaType(token.mediaType, object.ContentType, key);
    // Only raster images may be shown inline; anything else is downloaded.
    const disposition =
      token.mediaType === "image" && SAFE_IMAGE_TYPES.has(safe.contentType)
        ? "inline"
        : "attachment";
    setMediaSecurityHeaders(res, {
      contentType: safe.contentType,
      disposition,
      filename: fileNameFor(token.name, key),
    });
    if (object.ContentLength !== undefined) {
      res.setHeader("Content-Length", object.ContentLength);
    }
    res.setHeader("Cache-Control", "private, max-age=300");

    if (object.Body?.pipe) {
      object.Body.pipe(res);
    } else {
      const bytes = await object.Body.transformToByteArray();
      res.send(Buffer.from(bytes));
    }
  } catch (error) {
    if (error?.name === "NoSuchKey") {
      next(new AppError(404, "attachment not found", true, "attachment not found"));
      return;
    }
    next(error);
  }
}

const mediaController = { getMedia, getAttachment };
export default mediaController;
