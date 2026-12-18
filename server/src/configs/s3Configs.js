import { createReadStream } from "node:fs";
import {
  GetObjectCommand,
  PutObjectCommand,
  ListObjectsV2Command,
  ListObjectVersionsCommand,
  DeleteObjectsCommand,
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
 * Image prefixes that the same-origin /media proxy (servePublicMedia in
 * app.js) may serve without authentication. Display pictures — profile
 * photos, provider and service gallery images, event thumbnails — are stored
 * under these prefixes and get stable, non-expiring URLs. Everything else
 * (chat/dispute attachments, verification documents, call recordings, videos)
 * stays behind token-gated or signed endpoints.
 */
export const PUBLIC_MEDIA_PREFIXES = [
  "images/users/",
  "images/serviceProviders/",
  "images/services/",
  "images/events/",
];

/**
 * True when the URL points at first-party object storage (this bucket, a
 * legacy bucket, or the configured S3 endpoint) rather than an external image
 * host such as picsum.photos or Google avatars.
 */
function isFirstPartyStorageUrl(raw) {
  if (/amazonaws\.com/i.test(raw)) return true;
  for (const endpoint of [S3_ENDPOINT, S3_EXTERNAL_ENDPOINT]) {
    const normalized = String(endpoint || "").replace(/\/+$/, "");
    if (normalized && raw.startsWith(`${normalized}/`)) return true;
  }
  try {
    const firstSegment = decodeURIComponent(new URL(raw).pathname)
      .replace(/^\/+/, "")
      .split("/")[0];
    return [S3_BUCKET_NAME, ...LEGACY_BUCKET_NAMES]
      .filter(Boolean)
      .includes(firstSegment);
  } catch {
    return false;
  }
}

/**
 * Stable, non-expiring URL for a display picture stored in first-party
 * storage.
 *
 * Presigned S3 URLs expire after SIGN_URL_EXPIRATION (default 600s) while
 * clients keep the URLs they received for the whole session, so handing them
 * out for pictures that stay on screen produces broken images minutes after
 * upload. Stripping the signature query (as the provider profile write path
 * once did) is worse: the private bucket answers 403 forever. Public-prefix
 * objects are therefore served through the same-origin /media proxy, which
 * streams from the private bucket and needs no expiring signature.
 *
 * Returns:
 *   - the value unchanged when it is already a /media path or an external
 *     image URL (seeded photos, Google avatars),
 *   - the stable `<APP_ORIGIN>/media/<bucket>/<key>` URL for public-prefix
 *     objects, whether the input is a bare key, a full S3 URL or a stripped
 *     presigned URL (this also heals rows stored by older code),
 *   - null for anything else so callers can fall back to signed or
 *     token-gated URLs for private media.
 */
export function stableDisplayImageUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return null;
  if (raw.startsWith("/media/")) return raw;
  const isHttp = /^https?:\/\//i.test(raw);
  if (isHttp && !isFirstPartyStorageUrl(raw)) return raw;
  const key = objectKeyFromUrl(raw);
  if (!key || !PUBLIC_MEDIA_PREFIXES.some((prefix) => key.startsWith(prefix))) {
    return null;
  }
  return publicMediaUrl(key);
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

const MAX_DELETE_OBJECTS_BATCH = 1000;

/**
 * Erasure helper: delete an object and every stored version / delete marker.
 *
 * Buckets with versioning keep noncurrent versions (configured with a 180-day
 * lifecycle) which would otherwise resurrect a "deleted" private document or
 * recording. `DeleteObjectCommand` only adds a delete marker, so erasure must
 * enumerate `ListObjectVersions` and remove every version explicitly. Falls
 * back to a plain delete for buckets without versioning.
 */
export const deleteFromS3WithVersions = async (keyOrUrl) => {
  const key = objectKeyFromUrl(keyOrUrl);
  if (!key) return { key: "", deleted: 0 };

  const versions = [];
  let keyMarker;
  let versionIdMarker;
  let truncated = false;

  do {
    const response = await s3.send(
      new ListObjectVersionsCommand({
        Bucket: S3_BUCKET_NAME,
        Prefix: key,
        ...(keyMarker ? { KeyMarker: keyMarker } : {}),
        ...(versionIdMarker ? { VersionIdMarker: versionIdMarker } : {}),
      }),
    );
    for (const version of response.Versions || []) {
      if (version.Key === key) {
        versions.push({ Key: version.Key, VersionId: version.VersionId });
      }
    }
    for (const marker of response.DeleteMarkers || []) {
      if (marker.Key === key) {
        versions.push({ Key: marker.Key, VersionId: marker.VersionId });
      }
    }
    truncated = Boolean(response.IsTruncated);
    keyMarker = response.NextKeyMarker;
    versionIdMarker = response.NextVersionIdMarker;
  } while (truncated && (keyMarker || versionIdMarker));

  if (versions.length === 0) {
    await deleteFromS3(key);
    return { key, deleted: 1 };
  }

  // An unversioned bucket reports a single "null" version; a plain delete is
  // the portable operation there.
  const onlyNullVersion =
    versions.length === 1 &&
    (!versions[0].VersionId || versions[0].VersionId === "null");
  if (onlyNullVersion) {
    await deleteFromS3(key);
    return { key, deleted: 1 };
  }

  let deleted = 0;
  for (let index = 0; index < versions.length; index += MAX_DELETE_OBJECTS_BATCH) {
    const batch = versions.slice(index, index + MAX_DELETE_OBJECTS_BATCH);
    const result = await s3.send(
      new DeleteObjectsCommand({
        Bucket: S3_BUCKET_NAME,
        Delete: {
          Quiet: true,
          Objects: batch.map((version) => ({
            Key: version.Key,
            ...(version.VersionId ? { VersionId: version.VersionId } : {}),
          })),
        },
      }),
    );
    if (Array.isArray(result?.Errors) && result.Errors.length > 0) {
      throw new Error(
        `Failed to delete ${result.Errors.length} S3 object version(s) for erasure`,
      );
    }
    deleted += batch.length;
  }
  return { key, deleted };
};

export default {
  uploadFilesToS3,
  generateDownloadUrl,
  getObjectFromS3,
  objectKeyFromUrl,
  publicMediaUrl,
  stableDisplayImageUrl,
  PUBLIC_MEDIA_PREFIXES,
  listS3Assets,
  deleteFromS3,
  deleteFromS3WithVersions,
  S3_BUCKET_NAME,
  S3_ENDPOINT,
};
