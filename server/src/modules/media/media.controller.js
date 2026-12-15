import { GetObjectCommand } from "@aws-sdk/client-s3";
import db from "../../database/index.js";
import {
  s3,
  S3_BUCKET_NAME,
  S3_ENDPOINT,
  getObjectFromS3,
} from "../../configs/s3Configs.js";
import hashIdUtil from "../../utils/hashId.util.js";
import {
  verifyMediaToken,
  verifyAttachmentToken,
} from "../../utils/mediaToken.util.js";
import { AppError } from "../../utils/error.class.js";

const ATTACHMENT_PREFIXES = ["chat/", "disputes/"];

function contentDisposition(filename, disposition = "attachment") {
  const name = String(filename || "attachment")
    .replace(/[\r\n"]/g, "_")
    .slice(0, 180);
  const ascii = name.replace(/[^\x20-\x7E]/g, "_") || "attachment";
  return `${disposition}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

const fallbackContentType = (mediaType) => {
  switch (mediaType) {
    case "image":
      return "image/webp";
    case "video":
      return "video/mp4";
    case "audio":
      return "audio/mpeg";
    default:
      return "application/octet-stream";
  }
};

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

    const key = String(asset.url).replace(
      `${S3_ENDPOINT}/${S3_BUCKET_NAME}/`,
      "",
    );
    const range = req.headers.range;
    const object = await s3.send(
      new GetObjectCommand({
        Bucket: S3_BUCKET_NAME,
        Key: key,
        ...(range ? { Range: range } : {}),
      }),
    );

    res.setHeader(
      "Content-Type",
      object.ContentType || fallbackContentType(asset.mediaType),
    );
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
    const inline = token.mediaType === "image";
    res.setHeader(
      "Content-Type",
      object.ContentType || token.mimeType || "application/octet-stream",
    );
    if (object.ContentLength !== undefined) {
      res.setHeader("Content-Length", object.ContentLength);
    }
    res.setHeader(
      "Content-Disposition",
      contentDisposition(token.name, inline ? "inline" : "attachment"),
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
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
