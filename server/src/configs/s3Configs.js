import { createReadStream } from "node:fs";
import {
  GetObjectCommand,
  PutObjectCommand,
  ListObjectsV2Command,
  HeadBucketCommand,
  DeleteObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export const S3_BUCKET_NAME = process.env.S3_BUCKET_NAME;
export const APP_DOMAIN = process.env.APP_DOMAIN;
export const AWS_REGION = process.env.AWS_REGION;
export const AWS_ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID;
export const AWS_SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY;
export const S3_ENDPOINT = process.env.S3_ENDPOINT;
export const S3_EXTERNAL_ENDPOINT = process.env.S3_EXTERNAL_ENDPOINT;

const LEGACY_BUCKET_NAMES = String(process.env.S3_LEGACY_BUCKET_NAMES || "")
  .split(",")
  .map((name) => name.trim())
  .filter(Boolean);

const SIGN_URL_EXPIRATION = Number(process.env.SIGN_URL_EXPIRATION || 600);

const hasStaticCredentials = Boolean(AWS_ACCESS_KEY_ID && AWS_SECRET_ACCESS_KEY);

/**
 * Works with real AWS S3 (no S3_ENDPOINT, default virtual-hosted endpoint) and
 * S3-compatible local servers such as LocalStack (custom S3_ENDPOINT, path style).
 */
export const s3 = new S3Client({
  region: AWS_REGION,
  ...(S3_ENDPOINT ? { endpoint: S3_ENDPOINT, forcePathStyle: true } : {}),
  ...(hasStaticCredentials
    ? {
        credentials: {
          accessKeyId: AWS_ACCESS_KEY_ID,
          secretAccessKey: AWS_SECRET_ACCESS_KEY,
        },
      }
    : {}),
});

let verifiedBucketName = null;

/**
 * Ensures the bucket exists without requiring account-wide ListBuckets.
 * The result is cached so uploads do not issue a bucket check every time.
 */
async function ensureBucketExists(bucketName) {
  if (verifiedBucketName === bucketName) return;

  try {
    await s3.send(new HeadBucketCommand({ Bucket: bucketName }));
    verifiedBucketName = bucketName;
  } catch (error) {
    throw new Error(
      `S3 bucket "${bucketName}" does not exist or is not accessible: ${error?.message || error}`,
    );
  }
}

/**
 * Unified upload function
 */
async function uploadFilesToS3(files) {
  await ensureBucketExists(S3_BUCKET_NAME);

  const uploads = files.map(async (file) => {
    let body;
    let contentLength;
    if (file.buffer) {
      body = file.buffer;
      contentLength = file.buffer.length;
    } else if (file.path) {
      // Large binaries (call recordings) live in a temp file and are streamed
      // to S3 so the whole payload never occupies the JS heap.
      body = createReadStream(file.path);
      contentLength = Number(file.size) || undefined;
    } else {
      throw new Error(`Missing file content for ${file.key}`);
    }
    return s3.send(
      new PutObjectCommand({
        Bucket: S3_BUCKET_NAME,
        Key: file.key,
        Body: body,
        ...(contentLength ? { ContentLength: contentLength } : {}),
        ContentType:
          file.contentType || file.mimetype || "application/octet-stream",
      }),
    );
  });

  await Promise.all(uploads);
}

/**
 * Assets are stored as either a bare S3 key ("verification/documents/…") or a
 * full object URL. Normalise both back to the key the S3 client expects.
 */
export function objectKeyFromUrl(objectUrl = "") {
  const raw = String(objectUrl || "").trim();
  if (!raw) return "";

  const bucketNames = [S3_BUCKET_NAME, ...LEGACY_BUCKET_NAMES].filter(Boolean);
  const stripBucketPrefix = (value) => {
    for (const bucket of bucketNames) {
      if (value.startsWith(`${bucket}/`)) return value.slice(bucket.length + 1);
    }
    return value;
  };

  const normalizedEndpoint = S3_ENDPOINT
    ? String(S3_ENDPOINT).replace(/\/+$/, "")
    : "";
  if (normalizedEndpoint && raw.startsWith(`${normalizedEndpoint}/`)) {
    return stripBucketPrefix(raw.slice(normalizedEndpoint.length + 1));
  }

  if (/^https?:\/\//i.test(raw)) {
    try {
      const url = new URL(raw);
      let pathname = decodeURIComponent(url.pathname).replace(/^\/+/, "");
      if (pathname.startsWith("media/")) {
        pathname = pathname.slice("media/".length);
      }
      return stripBucketPrefix(pathname);
    } catch {
      return raw;
    }
  }

  if (raw.startsWith("/media/")) {
    return stripBucketPrefix(raw.replace(/^\/media\/+/, ""));
  }

  return stripBucketPrefix(raw.replace(/^\/+/, ""));
}

/**
 * Signed download URL. Only rewrite the endpoint when both the internal and
 * external endpoints are configured (LocalStack behind the app proxy). Real
 * AWS deployments leave S3_EXTERNAL_ENDPOINT empty and use S3's own signed URL.
 */
export async function generateDownloadUrl(objectUrl, expireTime) {
  const command = new GetObjectCommand({
    Bucket: S3_BUCKET_NAME,
    Key: objectKeyFromUrl(objectUrl),
  });

  const url = await getSignedUrl(s3, command, {
    expiresIn: expireTime || SIGN_URL_EXPIRATION,
  });
  if (S3_ENDPOINT && S3_EXTERNAL_ENDPOINT) {
    return url.replace(S3_ENDPOINT, S3_EXTERNAL_ENDPOINT);
  }
  return url;
}

/**
 * Stable public URL for objects stored under the public `images/` prefix.
 * Staging rewrites `/media/<bucket>/<key>` through the app so the browser never
 * needs to resolve the compose-internal LocalStack hostname.
 */
export function publicMediaUrl(key) {
  const base = String(
    S3_EXTERNAL_ENDPOINT || `${APP_DOMAIN || "http://127.0.0.1:3000"}/media`,
  ).replace(/\/+$/, "");
  return `${base}/${S3_BUCKET_NAME}/${key}`;
}

/**
 * Fetch an object from the internal S3 endpoint so the API can stream it to a
 * signed-in user. Browsers cannot resolve the compose-internal `localstack`
 * host, and presigned URLs expire, so sensitive documents are proxied instead
 * of exposing the bucket directly.
 */
export async function getObjectFromS3(objectUrl) {
  return s3.send(
    new GetObjectCommand({
      Bucket: S3_BUCKET_NAME,
      Key: objectKeyFromUrl(objectUrl),
    }),
  );
}

export const listS3Assets = async (prefix = "") => {
  const command = new ListObjectsV2Command({
    Bucket: S3_BUCKET_NAME,
    Prefix: prefix,
  });

  const response = await s3.send(command);
  return (
    response.Contents?.map((obj) => ({
      key: obj.Key,
      size: obj.Size,
      lastModified: obj.LastModified,
    })) || []
  );
};

export const deleteFromS3 = async (key) => {
  await s3.send(
    new DeleteObjectCommand({
      Bucket: S3_BUCKET_NAME,
      Key: key,
    }),
  );
};

export default {
  uploadFilesToS3,
  generateDownloadUrl,
  getObjectFromS3,
  objectKeyFromUrl,
  publicMediaUrl,
  listS3Assets,
  deleteFromS3,
  S3_BUCKET_NAME,
  S3_ENDPOINT,
};
