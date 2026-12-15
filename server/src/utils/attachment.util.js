import path from "node:path";
import { v4 as uuidv4 } from "uuid";
import { AppError } from "./error.class.js";
import s3Utils from "../configs/s3Configs.js";
import { createAttachmentToken } from "./mediaToken.util.js";

/**
 * Shared attachment helpers for features that let users upload files
 * (chat messages, dispute responses, ...).
 *
 * Only the object key and safe metadata are persisted; a short-lived signed
 * URL is generated whenever the owning record is read.
 */
export const MAX_ATTACHMENTS = 5;
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;

const BLOCKED_EXTENSIONS = new Set([
  ".app",
  ".bat",
  ".cmd",
  ".com",
  ".dll",
  ".exe",
  ".jar",
  ".js",
  ".msi",
  ".ps1",
  ".scr",
  ".sh",
  ".vbs",
]);

// Strict allow-list for evidence, deliverables and chat files: PDF, JPG, PNG
// (plus WebP, which our own image pipeline emits). Anything else is rejected
// instead of relying on a blocklist of dangerous extensions.
const ALLOWED_EXTENSIONS = new Set([
  ".pdf",
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
]);
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/octet-stream",
]);

export function mediaTypeFor(mimeType, fileName) {
  const mime = String(mimeType || "").toLowerCase();
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  const ext = path.extname(String(fileName || "")).toLowerCase();
  if ([".png", ".jpg", ".jpeg", ".gif", ".webp", ".heic"].includes(ext)) {
    return "image";
  }
  if ([".mp4", ".mov", ".webm", ".m4v"].includes(ext)) return "video";
  if ([".mp3", ".wav", ".ogg", ".m4a"].includes(ext)) return "audio";
  return "document";
}

export function cleanFileName(value) {
  const name = String(value || "attachment")
    .replace(/[\\/\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return (name || "attachment").slice(0, 180);
}

export function validateAttachments(files = [], { noun = "response" } = {}) {
  if (files.length > MAX_ATTACHMENTS) {
    throw new AppError(
      422,
      `A ${noun} can include at most ${MAX_ATTACHMENTS} files`,
      true,
      `A ${noun} can include at most ${MAX_ATTACHMENTS} files`,
    );
  }
  for (const file of files) {
    const size = Number(file?.size || file?.buffer?.length || 0);
    if (!size) {
      throw new AppError(
        422,
        "One of the attached files is empty",
        true,
        "One of the attached files is empty",
      );
    }
    if (size > MAX_ATTACHMENT_BYTES) {
      throw new AppError(
        413,
        "Each attachment must be 5 MB or smaller",
        true,
        "Each attachment must be 5 MB or smaller",
      );
    }
    const ext = path.extname(String(file.originalname || "")).toLowerCase();
    const mime = String(file.mimetype || "").toLowerCase();
    if (BLOCKED_EXTENSIONS.has(ext) || !ALLOWED_EXTENSIONS.has(ext)) {
      throw new AppError(
        422,
        "Only PDF, JPG and PNG files are allowed",
        true,
        "This file type is not allowed",
      );
    }
    if (mime && !ALLOWED_MIME_TYPES.has(mime)) {
      throw new AppError(
        422,
        "Only PDF, JPG and PNG files are allowed",
        true,
        "This file type is not allowed",
      );
    }
  }
}

export async function uploadAttachments(prefix, files) {
  const prepared = files.map((file) => {
    const id = uuidv4();
    const ext = path.extname(String(file.originalname || "")).toLowerCase();
    const safeExt = /^\.[a-z0-9]{1,10}$/.test(ext) ? ext : "";
    return {
      id,
      key: `${prefix}/${id}${safeExt}`,
      buffer: file.buffer,
      mimetype: file.mimetype,
      originalname: cleanFileName(file.originalname),
      size: Number(file.size || file.buffer?.length || 0),
    };
  });

  await s3Utils.uploadFilesToS3(
    prepared.map((file) => ({
      key: file.key,
      buffer: file.buffer,
      mimetype: file.mimetype,
      size: file.size,
    })),
  );

  return prepared.map((file) => ({
    id: file.id,
    name: file.originalname,
    size: file.size,
    mimeType: file.mimetype || "application/octet-stream",
    mediaType: mediaTypeFor(file.mimetype, file.originalname),
    key: file.key,
  }));
}

export async function serializeAttachment(attachment) {
  if (!attachment) return attachment;
  if (!attachment.key) {
    return attachment.url ? attachment : { ...attachment, url: null };
  }
  try {
    const token = createAttachmentToken({
      key: attachment.key,
      name: attachment.name,
      mimeType: attachment.mimeType,
      mediaType: attachment.mediaType,
    });
    return {
      ...attachment,
      url: `/api/media/attachment/${encodeURIComponent(token)}`,
    };
  } catch {
    return { ...attachment, url: null };
  }
}

export function serializeAttachments(attachments) {
  const list = Array.isArray(attachments) ? attachments : [];
  if (list.length === 0) return Promise.resolve([]);
  return Promise.all(list.map(serializeAttachment));
}

export default {
  MAX_ATTACHMENTS,
  MAX_ATTACHMENT_BYTES,
  mediaTypeFor,
  cleanFileName,
  validateAttachments,
  uploadAttachments,
  serializeAttachment,
  serializeAttachments,
};
