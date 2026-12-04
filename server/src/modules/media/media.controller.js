import { GetObjectCommand } from "@aws-sdk/client-s3";
import db from "../../database/index.js";
import { s3, S3_BUCKET_NAME, S3_ENDPOINT } from "../../configs/s3Configs.js";
import hashIdUtil from "../../utils/hashId.util.js";
import { verifyMediaToken } from "../../utils/mediaToken.util.js";
import { AppError } from "../../utils/error.class.js";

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

const mediaController = { getMedia };
export default mediaController;
