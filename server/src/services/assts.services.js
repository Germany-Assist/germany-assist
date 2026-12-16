import { v4 as uuid } from "uuid";
import dns from "node:dns";
import https from "node:https";
import net from "node:net";
import sharpUtil from "../utils/sharp.util.js";
import { AppError } from "../utils/error.class.js";
import AssetRepository from "../modules/assets/assets.repository.js";
import {
  normalizeMimeType,
  resolveUploadedFile,
} from "../utils/uploadValidation.util.js";

const BLOCKED_HOSTNAMES = ["localhost", "metadata.google.internal", "metadata"];

function expandIpv6(address) {
  let value = String(address || "").toLowerCase().split("%")[0];
  if (!net.isIPv6(value)) return null;
  const lastColon = value.lastIndexOf(":");
  const tail = value.slice(lastColon + 1);
  if (tail.includes(".")) {
    if (!net.isIPv4(tail)) return null;
    const parts = tail.split(".").map(Number);
    const hi = ((parts[0] << 8) | parts[1]).toString(16);
    const lo = ((parts[2] << 8) | parts[3]).toString(16);
    value = `${value.slice(0, lastColon + 1)}${hi}:${lo}`;
  }
  const [head, tailPart] = value.split("::");
  const headGroups = head ? head.split(":") : [];
  const tailGroups =
    tailPart !== undefined ? (tailPart ? tailPart.split(":") : []) : [];
  let groups;
  if (tailPart !== undefined) {
    const missing = 8 - headGroups.length - tailGroups.length;
    if (missing < 0) return null;
    groups = [
      ...headGroups,
      ...Array(missing).fill("0"),
      ...tailGroups,
    ];
  } else {
    if (headGroups.length !== 8) return null;
    groups = headGroups;
  }
  const numbers = groups.map((group) => parseInt(group, 16));
  if (numbers.some((number) => Number.isNaN(number) || number < 0 || number > 0xffff)) {
    return null;
  }
  return numbers;
}

function isBlockedIpv4(address) {
  const parts = String(address).split(".").map(Number);
  if (
    parts.length !== 4 ||
    parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)
  ) {
    return true;
  }
  const [a, b, c] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0 && (c === 0 || c === 2)) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113) ||
    a >= 224
  );
}

function embeddedIpv4(g6, g7) {
  return `${g6 >> 8}.${g6 & 0xff}.${g7 >> 8}.${g7 & 0xff}`;
}

export function isBlockedIpAddress(address) {
  const value = String(address || "").trim();
  const family = net.isIP(value);
  if (family === 4) return isBlockedIpv4(value);
  if (family !== 6) return true;
  const groups = expandIpv6(value);
  if (!groups) return true;
  const [g0, g1, g2, g3, g4, g5, g6, g7] = groups;
  if (groups.every((group) => group === 0)) return true; // ::
  if (g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0 && g6 === 0 && g7 === 1) {
    return true; // ::1
  }
  // IPv4-mapped (::ffff:a.b.c.d), IPv4-compatible (::a.b.c.d) and NAT64.
  if (g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0xffff) {
    return isBlockedIpv4(embeddedIpv4(g6, g7));
  }
  if (g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0) {
    return true;
  }
  if (g0 === 0x64 && g1 === 0xff9b && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0) {
    return isBlockedIpv4(embeddedIpv4(g6, g7));
  }
  if ((g0 & 0xfe00) === 0xfc00) return true; // unique local fc00::/7
  if ((g0 & 0xffc0) === 0xfe80) return true; // link-local fe80::/10
  if ((g0 & 0xffc0) === 0xfec0) return true; // site-local fec0::/10
  if ((g0 & 0xff00) === 0xff00) return true; // multicast ff00::/8
  if (g0 === 0x2001 && g1 === 0x0db8) return true; // documentation
  if (g0 === 0x2001 && g1 === 0x0000) return true; // Teredo
  if (g0 === 0x2002) {
    return isBlockedIpv4(embeddedIpv4(g1, g2)); // 6to4 embedded IPv4
  }
  if (g0 === 0x0100 && g1 === 0 && g2 === 0 && g3 === 0) return true; // discard-only
  return false;
}

/**
 * ============================================================================
 * AssetService - Centralized Asset Upload Service
 * ============================================================================
 *
 * This service provides a unified interface for uploading files to S3 and
 * creating asset records with junction table entries.
 *
 * HOW IT WORKS:
 * - Each asset type (defined in asset-types table) has an 'ownerType' field
 * - ownerType determines which junction table to use for counting limits
 *   and creating associations:
 *
 *   | ownerType           | Junction Table        | Count Method            |
 *   |---------------------|-----------------------|-------------------------|
 *   | user                | user_assets           | countUserAssets()      |
 *   | service             | service_assets        | countServiceAssets()   |
 *   | post                | post_assets           | countPostAssets()      |
 *   | verificationRequest | verification_request_ | countVerificationAssets|
 *
 * LIMIT TRACKING:
 * - Limits are checked PER typeKey, not across all assets
 * - Count queries join with assets table to filter by the 'key' column
 * - User can have separate limits for userImage (e.g., 1) AND userBanner (e.g., 1)
 *
 * LABEL:
 * - Optional string to group files uploaded in the same request
 * - Useful for tracking files that share the same typeKey
 *
 * USAGE:
 *   const result = await AssetService.uploadAsset({
 *     files: [file1, file2],
 *     ownerId: 123,              // userId, serviceId, postId, or verificationRequestId
 *     typeKey: "userImage",     // from assetTypes table (determines constraints + junction)
 *     userId: 1,                // the user uploading (for Asset.userId field)
 *     label: "batch-123",       // optional label to group files
 *     transaction: t
 *   });
 *
 * HOW TO ADD NEW ASSET TYPES:
 *   1. Add entry to asset_types table/seed with appropriate ownerType
 *   2. If new ownerType (e.g., "order"), add corresponding count/insert methods:
 *      - countOrderAssets(ownerId, typeKey, transaction)
 *      - addToOrder(orderId, assetIds, transaction)
 *   3. Add case in getJunctionMethods() below
 *
 * EXAMPLES:
 *   // User uploads profile image
 *   await AssetService.uploadAsset({
 *     files: [file],
 *     ownerId: userId,
 *     typeKey: "userImage",
 *     userId: authUserId,
 *     transaction: t
 *   });
 *
 *   // User uploads banner (separate limit from profile image)
 *   await AssetService.uploadAsset({
 *     files: [file],
 *     ownerId: userId,
 *     typeKey: "userBanner",
 *     userId: authUserId,
 *     transaction: t
 *   });
 *
 *   // User uploads multiple images with label for tracking
 *   await AssetService.uploadAsset({
 *     files: [file1, file2, file3],
 *     ownerId: userId,
 *     typeKey: "postAttachmentsImage",
 *     userId: authUserId,
 *     label: "post-creation-batch",
 *     transaction: t
 *   });
 *
 *   // Service provider uploads service image
 *   await AssetService.uploadAsset({
 *     files: [file],
 *     ownerId: serviceId,
 *     typeKey: "serviceProfileImage",
 *     userId: authUserId,
 *     transaction: t
 *   });
 *
 *   // User uploads verification documents
 *   await AssetService.uploadAsset({
 *     files: [file],
 *     ownerId: verificationRequestId,
 *     typeKey: "verificationDocument",
 *     userId: authUserId,
 *     transaction: t
 *   });
 *
 *   // User uploads post attachments
 *   await AssetService.uploadAsset({
 *     files: [file],
 *     ownerId: postId,
 *     typeKey: "postAttachmentsImage",
 *     userId: authUserId,
 *     transaction: t
 *   });
 * ============================================================================
 */

class AssetService {
  /**
   * Main upload method - handles all asset types
   * @param {Object} params
   * @param {Array} params.files - array of file objects { buffer, originalname, mimetype }
   * @param {number} params.ownerId - the ID of the owner (userId, serviceId, postId, verificationRequestId)
   * @param {string} params.typeKey - asset type key (e.g., "userImage", "serviceProfileImage")
   * @param {number} params.userId - the user uploading (stored in Asset.userId)
   * @param {string} [params.label] - optional label to group files in same request
   * @param {Object} params.transaction - DB transaction
   * @returns {Object} { urls: [...], assets: [...] }
   */
  static async uploadAsset({ files, ownerId, typeKey, userId, label, transaction }) {
    if (!transaction) throw new AppError(400, "Transaction is required");
    if (!files || files.length === 0) {
      throw new AppError(400, "No files provided");
    }

    // 1️⃣ Get constraints from AssetTypes table
    const constraints = await AssetRepository.extractConstrains(typeKey);
    const ownerType = constraints.ownerType;

    // 2️⃣ Get junction methods based on ownerType
    const junctionMethods = this.getJunctionMethods(ownerType);

    // 3️⃣ Validate file count (check existing assets in junction table)
    await this.validateFileCount(
      files.length,
      ownerId,
      typeKey,
      constraints,
      junctionMethods,
      transaction,
    );

    // 4️⃣ Validate file sizes and content signatures
    this.validateFileSizes(files, constraints);
    this.validateFileTypes(files, constraints);

    // 5️⃣ Format files for S3 based on media type
    const filesToUpload = await this.formatFiles(files, typeKey, constraints);

    // 6️⃣ Upload to S3
    await AssetRepository.uploadToS3(filesToUpload);

    // 7️⃣ Create Asset records
    const assetRecords = this.formatAssetRecords(filesToUpload, userId, label);
    const createdAssets = await AssetRepository.saveAssets(assetRecords, transaction);

    // 8️⃣ Create junction table records
    const assetIds = createdAssets.map((a) => a.id);
    await junctionMethods.insert(ownerId, assetIds, transaction);

    // 9️⃣ Generate signed URLs
    const publicUrls = await AssetRepository.generateSignedUrls(filesToUpload);

    return { urls: publicUrls, assets: createdAssets };
  }

  /**
   * Only public HTTPS hosts are fetched server-side. This blocks localhost,
   * link-local metadata endpoints and private networks from being reached via
   * a user-supplied profile image URL.
   */
  static assertSafeExternalUrl(rawUrl) {
    let parsed;
    try {
      parsed = new URL(String(rawUrl));
    } catch {
      throw new AppError(422, "Invalid profile image URL", true);
    }
    if (parsed.protocol !== "https:") {
      throw new AppError(422, "Profile image URL must use https", true);
    }
    if (parsed.username || parsed.password) {
      throw new AppError(422, "Invalid profile image URL", true);
    }
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (
      BLOCKED_HOSTNAMES.includes(host) ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host.endsWith(".localhost")
    ) {
      throw new AppError(422, "This image host is not allowed", true);
    }
    if (net.isIP(host) && isBlockedIpAddress(host)) {
      throw new AppError(422, "This image host is not allowed", true);
    }
    return parsed;
  }

  /**
   * Resolve the hostname once, reject any private/loopback/link-local answer
   * and return the validated IP list so the actual request can be pinned to
   * it (preventing DNS rebinding between the check and the connection).
   */
  static async resolveSafeExternalUrl(rawUrl) {
    const parsed = this.assertSafeExternalUrl(rawUrl);
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    const literalFamily = net.isIP(host);
    if (literalFamily) {
      return {
        url: parsed,
        addresses: [{ address: host, family: literalFamily }],
      };
    }

    let resolved;
    try {
      resolved = await dns.promises.lookup(host, {
        all: true,
        verbatim: true,
      });
    } catch {
      throw new AppError(422, "This image host is not allowed", true);
    }
    if (!Array.isArray(resolved) || resolved.length === 0) {
      throw new AppError(422, "This image host is not allowed", true);
    }
    const addresses = [];
    for (const entry of resolved) {
      const address = String(entry?.address || "");
      const family = entry?.family || net.isIP(address);
      if (
        !address ||
        (family !== 4 && family !== 6) ||
        isBlockedIpAddress(address)
      ) {
        throw new AppError(422, "This image host is not allowed", true);
      }
      addresses.push({ address, family });
    }
    return { url: parsed, addresses };
  }

  /**
   * Download an external image through a pinned lookup callback so TLS SNI
   * and the Host header stay on the original hostname while the TCP
   * connection can only reach the validated IP. Redirects are rejected and
   * the body is capped while streaming, not only via Content-Length.
   */
  static downloadExternalImage({ url, addresses, maxBytes = 5 * 1024 * 1024, timeoutMs = 8000 }) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const fail = (error) => {
        if (settled) return;
        settled = true;
        reject(error);
      };

      const pinnedLookup = (hostname, options, callback) => {
        if (typeof options === "function") {
          callback = options;
          options = {};
        }
        const all = Boolean(options?.all);
        if (all) {
          callback(
            null,
            addresses.map((entry) => ({
              address: entry.address,
              family: entry.family,
            })),
          );
        } else {
          callback(null, addresses[0].address, addresses[0].family);
        }
      };

      let request;
      try {
        request = https.request(
          url,
          {
            method: "GET",
            lookup: pinnedLookup,
            timeout: timeoutMs,
            headers: {
              Accept: "image/*",
              "User-Agent": "GermanyAssistAssetFetcher/1.0",
            },
          },
          (response) => {
            const status = response.statusCode || 0;
            if (status < 200 || status >= 300) {
              response.resume?.();
              response.destroy?.();
              fail(
                new AppError(400, "Failed to download image from URL"),
              );
              return;
            }
            const declared = Number(response.headers?.["content-length"]);
            if (Number.isFinite(declared) && declared > maxBytes) {
              response.resume?.();
              response.destroy?.();
              fail(new AppError(413, "Profile image is too large", true));
              return;
            }
            const contentType = normalizeMimeType(
              response.headers?.["content-type"] || "image/jpeg",
            );
            if (!/^image\/(jpeg|jpg|png|webp|gif)$/.test(contentType)) {
              response.resume?.();
              response.destroy?.();
              fail(
                new AppError(
                  422,
                  "Profile image URL must return an image",
                  true,
                ),
              );
              return;
            }

            const chunks = [];
            let total = 0;
            response.on("data", (chunk) => {
              if (settled) return;
              const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
              total += buffer.length;
              if (total > maxBytes) {
                response.destroy?.();
                request.destroy?.();
                fail(new AppError(413, "Profile image is too large", true));
                return;
              }
              chunks.push(buffer);
            });
            response.on("end", () => {
              if (settled) return;
              settled = true;
              resolve({
                buffer: Buffer.concat(chunks, total),
                contentType,
              });
            });
            response.on("error", () => {
              fail(new AppError(422, "Failed to download image from URL", true));
            });
            response.on("aborted", () => {
              fail(new AppError(422, "Failed to download image from URL", true));
            });
            response.on("close", () => {
              if (!settled) {
                fail(
                  new AppError(422, "Failed to download image from URL", true),
                );
              }
            });
          },
        );
      } catch {
        fail(new AppError(422, "Failed to download image from URL", true));
        return;
      }

      request.on("timeout", () => {
        request.destroy?.();
        fail(new AppError(422, "Failed to download image from URL", true));
      });
      request.on("error", () => {
        fail(new AppError(422, "Failed to download image from URL", true));
      });
      request.end();
    });
  }

  /**
   * Create asset from external URL (e.g., Google profile image)
   * Downloads the image and uploads to S3
   */
  static async createAssetFromUrl({ url, ownerId, typeKey, userId, transaction }) {
    if (!transaction) throw new AppError(400, "Transaction is required");
    if (!url) throw new AppError(400, "URL is required");
    const safeTarget = await this.resolveSafeExternalUrl(url);

    // Get constraints from AssetTypes table
    const constraints = await AssetRepository.extractConstrains(typeKey);
    const ownerType = constraints.ownerType;
    const junctionMethods = this.getJunctionMethods(ownerType);

    // Validate no existing assets for this type (userImage typically has limit 1)
    const existingCount = await junctionMethods.count(ownerId, typeKey, transaction);
    if (existingCount >= constraints.maxCount) {
      throw new AppError(400, `Maximum ${constraints.maxCount} assets allowed for ${typeKey}`);
    }

    const { buffer, contentType } = await this.downloadExternalImage({
      url: safeTarget.url,
      addresses: safeTarget.addresses,
      maxBytes: 5 * 1024 * 1024,
      timeoutMs: 8000,
    });

    const extension =
      contentType === "image/png"
        ? ".png"
        : contentType === "image/webp"
          ? ".webp"
          : contentType === "image/gif"
            ? ".gif"
            : ".jpg";
    // Create a file-like object
    const filename = `external-${Date.now()}${extension}`;
    const file = {
      buffer,
      originalname: filename,
      mimetype: contentType,
    };

    this.validateFileSizes([file], constraints);
    this.validateFileTypes([file], constraints);
    // Format and upload
    const filesToUpload = await this.formatFiles([file], typeKey, constraints);
    await AssetRepository.uploadToS3(filesToUpload);

    // Create Asset records
    const assetRecords = this.formatAssetRecords(filesToUpload, userId, "external");
    const createdAssets = await AssetRepository.saveAssets(assetRecords, transaction);

    // Create junction table records
    const assetIds = createdAssets.map((a) => a.id);
    await junctionMethods.insert(ownerId, assetIds, transaction);

    // Generate signed URL
    const publicUrls = await AssetRepository.generateSignedUrls(filesToUpload);

    return { urls: publicUrls, assets: createdAssets };
  }

  // ------------------- Junction Table Methods Mapping -------------------

  /**
   * Returns count and insert methods based on ownerType
   * To add new ownerType support:
   *   1. Add new case below
   *   2. Add corresponding methods to AssetRepository
   */
  static getJunctionMethods(ownerType) {
    const methods = {
      user: {
        count: (ownerId, typeKey, transaction) =>
          AssetRepository.countUserAssets(ownerId, typeKey, transaction),
        insert: (ownerId, assetIds, transaction) =>
          AssetRepository.addToUser(ownerId, assetIds, transaction),
      },
      service: {
        count: (ownerId, typeKey, transaction) =>
          AssetRepository.countServiceAssets(ownerId, typeKey, transaction),
        insert: (ownerId, assetIds, transaction) =>
          AssetRepository.addToService(ownerId, assetIds, transaction),
      },
      post: {
        count: (ownerId, typeKey, transaction) =>
          AssetRepository.countPostAssets(ownerId, typeKey, transaction),
        insert: (ownerId, assetIds, transaction) =>
          AssetRepository.addToPost(ownerId, assetIds, transaction),
      },
      comment: {
        count: (ownerId, typeKey, transaction) =>
          AssetRepository.countCommentAssets(ownerId, typeKey, transaction),
        insert: (ownerId, assetIds, transaction) =>
          AssetRepository.addToComment(ownerId, assetIds, transaction),
      },
      verificationRequest: {
        count: (ownerId, typeKey, transaction) =>
          AssetRepository.countVerificationAssets(ownerId, typeKey, transaction),
        insert: (ownerId, assetIds, transaction) =>
          AssetRepository.addToVerificationRequest(ownerId, assetIds, transaction),
      },
    };

    if (!methods[ownerType]) {
      throw new AppError(
        500,
        `Unsupported ownerType: ${ownerType}. Add support in getJunctionMethods()`,
      );
    }

    return methods[ownerType];
  }

  // ------------------- Validation Helpers -------------------

  static async validateFileCount(
    totalFiles,
    ownerId,
    typeKey,
    constraints,
    junctionMethods,
    transaction,
  ) {
    // Skip limit check if limit is "*" (unlimited)
    if (constraints.limit === "*") return;

    const currentCount = await junctionMethods.count(ownerId, typeKey, transaction);

    if (currentCount + totalFiles > constraints.limit) {
      throw new AppError(
        400,
        `Upload limit exceeded (${constraints.limit}) for this asset type`,
      );
    }
  }

  static validateFileSizes(files, constraints) {
    // Skip size check if size is "*" (unlimited)
    if (constraints.size === "*") return;

    const DOCUMENT_MAX_BYTES = 5 * 1024 * 1024;

    for (const file of files) {
      const limit =
        constraints.mediaType === "document"
          ? Math.min(Number(constraints.size) || DOCUMENT_MAX_BYTES, DOCUMENT_MAX_BYTES)
          : constraints.size;
      if (file.buffer.length > limit) {
        throw new AppError(
          413,
          `File size exceeds allowed limit (${limit} bytes)`,
        );
      }
    }
  }

  static validateFileTypes(files, constraints) {
    for (const file of files) {
      resolveUploadedFile(file, constraints.mediaType);
    }
  }

  // ------------------- Format Helpers -------------------

  static async formatFiles(files, typeKey, constraints) {
    switch (constraints.mediaType) {
      case "image":
        return this.formatImages(files, typeKey, constraints);
      case "video":
        return this.formatVideos(files, typeKey, constraints);
      case "document":
        return this.formatDocuments(files, typeKey, constraints);
      default:
        throw new AppError(500, `Invalid media type: ${constraints.mediaType}`);
    }
  }

  static async formatImages(files, typeKey, constraints) {
    const basekey = constraints.basekey;
    const thumb = constraints.thumb;
    const images = [];

    for (const file of files) {
      // Validate the magic bytes/extension even when the image pipeline
      // re-encodes the file. This rejects SVG/HTML/script inputs early.
      resolveUploadedFile(file, "image");
      const id = uuid();
      const imageKey = `${basekey}/${id}.webp`;
      const imageBuffer = await sharpUtil.imageResizeS3(file, 400, 400);

      images.push({
        key: imageKey,
        buffer: imageBuffer,
        type: typeKey,
        thumb: false,
        id,
        size: imageBuffer.length,
        contentType: "image/webp",
        mediaType: "image",
      });

      if (thumb) {
        const thumbKey = `${basekey}/thumb/${id}.webp`;
        const thumbBuffer = await sharpUtil.imageResizeS3(file, 200, 200);

        images.push({
          key: thumbKey,
          buffer: thumbBuffer,
          type: typeKey,
          thumb: true,
          id,
          size: thumbBuffer.length,
          contentType: "image/webp",
          mediaType: "image",
        });
      }
    }

    return images;
  }

  static formatVideos(files, typeKey, constraints) {
    const baseKey = constraints.basekey;
    return files.map((file) => {
      const resolved = resolveUploadedFile(file, "video");
      const id = uuid();
      return {
        key: `${baseKey}/${id}${resolved.extension}`,
        buffer: file.buffer,
        type: typeKey,
        thumb: false,
        id,
        size: file.buffer.length,
        // Canonical server-side MIME type, never the raw client value.
        contentType: resolved.contentType,
        mediaType: "video",
      };
    });
  }

  static formatDocuments(files, typeKey, constraints) {
    const baseKey = constraints.basekey;
    return files.map((file) => {
      const resolved = resolveUploadedFile(file, "document");
      const id = uuid();
      return {
        key: `${baseKey}/${id}${resolved.extension}`,
        buffer: file.buffer,
        type: typeKey,
        thumb: false,
        id,
        size: file.buffer.length,
        // Canonical server-side MIME type, never the raw client value.
        contentType: resolved.contentType,
        mediaType: "document",
      };
    });
  }

  static formatAssetRecords(filesToUpload, userId, label) {
    return filesToUpload.map((file) => ({
      name: file.id,
      size: file.size,
      mediaType: file.mediaType || file.contentType?.split("/")[0] || "image",
      userId,
      key: file.type,
      thumb: file.thumb,
      url: file.key,
      confirmed: true,
      label,
    }));
  }
}

export default AssetService;
