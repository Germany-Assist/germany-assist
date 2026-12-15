import { v4 as uuid } from "uuid";
import path from "node:path";
import sharpUtil from "../utils/sharp.util.js";
import { AppError } from "../utils/error.class.js";
import AssetRepository from "../modules/assets/assets.repository.js";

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

    // 4️⃣ Validate file sizes
    this.validateFileSizes(files, constraints);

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
    const blockedHostnames = [
      "localhost",
      "metadata.google.internal",
      "metadata",
    ];
    if (
      blockedHostnames.includes(host) ||
      host.endsWith(".local") ||
      host.endsWith(".internal")
    ) {
      throw new AppError(422, "This image host is not allowed", true);
    }
    const isIpv4 = /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
    if (isIpv4) {
      const parts = host.split(".").map(Number);
      const [a, b] = parts;
      const blocked =
        parts.some((part) => part < 0 || part > 255) ||
        a === 0 ||
        a === 10 ||
        a === 127 ||
        (a === 100 && b >= 64 && b <= 127) ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        (a === 198 && (b === 18 || b === 19)) ||
        a >= 224;
      if (blocked) {
        throw new AppError(422, "This image host is not allowed", true);
      }
    }
    if (
      host === "::1" ||
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("fe80:")
    ) {
      throw new AppError(422, "This image host is not allowed", true);
    }
    return parsed;
  }

  /**
   * Create asset from external URL (e.g., Google profile image)
   * Downloads the image and uploads to S3
   */
  static async createAssetFromUrl({ url, ownerId, typeKey, userId, transaction }) {
    if (!transaction) throw new AppError(400, "Transaction is required");
    if (!url) throw new AppError(400, "URL is required");
    const safeUrl = this.assertSafeExternalUrl(url);

    // Get constraints from AssetTypes table
    const constraints = await AssetRepository.extractConstrains(typeKey);
    const ownerType = constraints.ownerType;
    const junctionMethods = this.getJunctionMethods(ownerType);

    // Validate no existing assets for this type (userImage typically has limit 1)
    const existingCount = await junctionMethods.count(ownerId, typeKey, transaction);
    if (existingCount >= constraints.maxCount) {
      throw new AppError(400, `Maximum ${constraints.maxCount} assets allowed for ${typeKey}`);
    }

    // Download image from URL without following redirects or hanging forever.
    const maxBytes = 5 * 1024 * 1024;
    let response;
    try {
      response = await fetch(safeUrl, {
        redirect: "manual",
        signal: AbortSignal.timeout(8000),
      });
    } catch {
      throw new AppError(422, "Failed to download image from URL", true);
    }
    if (!response.ok || (response.status >= 300 && response.status < 400)) {
      throw new AppError(400, "Failed to download image from URL");
    }
    const declared = Number(response.headers.get("content-length"));
    if (Number.isFinite(declared) && declared > maxBytes) {
      throw new AppError(413, "Profile image is too large", true);
    }
    const contentType = response.headers.get("content-type") || "image/jpeg";
    if (!String(contentType).toLowerCase().startsWith("image/")) {
      throw new AppError(422, "Profile image URL must return an image", true);
    }
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > maxBytes) {
      throw new AppError(413, "Profile image is too large", true);
    }
    
    // Create a file-like object
    const filename = `external-${Date.now()}.${contentType.split("/")[1] || "jpg"}`;
    const file = {
      buffer: Buffer.from(buffer),
      originalname: filename,
      mimetype: contentType,
    };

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
    const DOCUMENT_EXTENSIONS = new Set([".pdf", ".jpg", ".jpeg", ".png"]);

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
      if (constraints.mediaType === "document") {
        const ext = String(file.originalname || "")
          .slice(String(file.originalname || "").lastIndexOf("."))
          .toLowerCase();
        if (!DOCUMENT_EXTENSIONS.has(ext)) {
          throw new AppError(
            422,
            "Only PDF, JPG and PNG documents are allowed",
          );
        }
      }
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
      const id = uuid();
      const ext = path.extname(file.originalname);
      return {
        key: `${baseKey}/${id}${ext}`,
        buffer: file.buffer,
        type: typeKey,
        thumb: false,
        id,
        size: file.buffer.length,
        contentType: file.mimetype || "video/mp4",
        mediaType: "video",
      };
    });
  }

  static formatDocuments(files, typeKey, constraints) {
    const baseKey = constraints.basekey;
    return files.map((file) => {
      const id = uuid();
      const ext = path.extname(file.originalname);
      return {
        key: `${baseKey}/${id}${ext}`,
        buffer: file.buffer,
        type: typeKey,
        thumb: false,
        id,
        size: file.buffer.length,
        contentType: file.mimetype || "application/pdf",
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
