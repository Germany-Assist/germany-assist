import path from "node:path";
import { AppError } from "./error.class.js";

/**
 * Central allow-list for uploaded asset content.
 *
 * The browser-supplied `file.mimetype` is only metadata: an attacker can send
 * an HTML payload named `invoice.pdf` with `Content-Type: text/html`. Every
 * asset upload therefore has to agree on three things before it is stored:
 * the magic bytes, the filename extension and (if provided) the declared MIME
 * type. Stored content types are canonical values from this table, never the
 * raw client value.
 */

const FORMATS = {
  pdf: {
    canonicalMime: "application/pdf",
    extensions: [".pdf"],
    acceptedMimes: ["application/pdf"],
    mediaKinds: ["document"],
  },
  png: {
    canonicalMime: "image/png",
    extensions: [".png"],
    acceptedMimes: ["image/png"],
    mediaKinds: ["image", "document"],
  },
  jpeg: {
    canonicalMime: "image/jpeg",
    extensions: [".jpg", ".jpeg"],
    acceptedMimes: ["image/jpeg", "image/jpg"],
    mediaKinds: ["image", "document"],
  },
  gif: {
    canonicalMime: "image/gif",
    extensions: [".gif"],
    acceptedMimes: ["image/gif"],
    mediaKinds: ["image"],
  },
  webp: {
    canonicalMime: "image/webp",
    extensions: [".webp"],
    acceptedMimes: ["image/webp"],
    mediaKinds: ["image"],
  },
  mp4: {
    canonicalMime: "video/mp4",
    extensions: [".mp4"],
    acceptedMimes: ["video/mp4"],
    mediaKinds: ["video"],
  },
  webm: {
    canonicalMime: "video/webm",
    extensions: [".webm"],
    acceptedMimes: ["video/webm"],
    mediaKinds: ["video"],
  },
};

const GENERIC_MIMES = new Set(["", "application/octet-stream"]);

const KIND_ERRORS = {
  document: "Only PDF, JPG and PNG documents are allowed",
  video: "Only MP4 and WebM videos are allowed",
  image: "Only JPG, PNG, WebP and GIF images are allowed",
};

function unsupportedError(kind) {
  const message =
    KIND_ERRORS[kind] ||
    (kind === "document"
      ? "Only PDF, JPG and PNG documents are allowed"
      : "Unsupported file type");
  return new AppError(422, message, true, message);
}

export function normalizeMimeType(value) {
  return String(value || "")
    .split(";")[0]
    .trim()
    .toLowerCase();
}

export function fileExtension(value) {
  return path.extname(String(value || "")).toLowerCase();
}

function startsWithBytes(buffer, bytes, offset = 0) {
  if (!Buffer.isBuffer(buffer) || buffer.length < offset + bytes.length) {
    return false;
  }
  for (let index = 0; index < bytes.length; index += 1) {
    if (buffer[offset + index] !== bytes[index]) return false;
  }
  return true;
}

function asciiAt(buffer, offset, length) {
  if (!Buffer.isBuffer(buffer) || buffer.length < offset + length) return "";
  return buffer.toString("latin1", offset, offset + length);
}

/**
 * Detect a supported format from the file's magic bytes only.
 */
export function detectUploadFormat(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return null;

  // PDF readers tolerate a small leading preamble/BOM; only look inside the
  // first kilobyte so an HTML/JS file cannot hide a PDF marker later on.
  if (buffer.subarray(0, 1024).includes(Buffer.from("%PDF-"))) {
    return "pdf";
  }

  if (
    startsWithBytes(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  ) {
    return "png";
  }
  if (startsWithBytes(buffer, [0xff, 0xd8, 0xff])) return "jpeg";
  if (
    asciiAt(buffer, 0, 6) === "GIF87a" ||
    asciiAt(buffer, 0, 6) === "GIF89a"
  ) {
    return "gif";
  }
  if (asciiAt(buffer, 0, 4) === "RIFF" && asciiAt(buffer, 8, 4) === "WEBP") {
    return "webp";
  }
  if (asciiAt(buffer, 4, 4) === "ftyp") {
    // QuickTime (.mov) also uses ftyp with the `qt  ` brand; it is not on the
    // video allow-list, so only accept the MP4 family here.
    const brand = asciiAt(buffer, 8, 4);
    if (brand && brand !== "qt  ") return "mp4";
    return null;
  }
  if (startsWithBytes(buffer, [0x1a, 0x45, 0xdf, 0xa3])) {
    return "webm";
  }
  return null;
}

/**
 * Resolve and validate an uploaded file for an asset kind.
 * @param {Object} file multer-style file with buffer/originalname/mimetype
 * @param {"image"|"video"|"document"} expectedKind
 * @returns {{mediaType: string, contentType: string, extension: string, format: string}}
 */
export function resolveUploadedFile(file, expectedKind) {
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    const message = "One of the uploaded files is empty";
    throw new AppError(422, message, true, message);
  }

  const format = detectUploadFormat(file.buffer);
  if (!format) throw unsupportedError(expectedKind);

  const spec = FORMATS[format];
  if (expectedKind && !spec.mediaKinds.includes(expectedKind)) {
    throw unsupportedError(expectedKind);
  }

  const extension = fileExtension(file.originalname);
  if (!spec.extensions.includes(extension)) {
    const message = "File extension does not match its contents";
    throw new AppError(422, message, true, message);
  }

  const declaredMime = normalizeMimeType(file.mimetype);
  if (
    !GENERIC_MIMES.has(declaredMime) &&
    !spec.acceptedMimes.includes(declaredMime)
  ) {
    const message = "File type does not match its contents";
    throw new AppError(422, message, true, message);
  }

  return {
    mediaType: expectedKind || spec.mediaKinds[0],
    contentType: spec.canonicalMime,
    extension,
    format,
  };
}

/**
 * Classify a timeline attachment without trusting the client MIME type.
 * PNG/JPG are always treated as images; PDFs as documents; MP4/WebM as video.
 */
export function detectUploadMediaKind(file) {
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    const message = "One of the uploaded files is empty";
    throw new AppError(422, message, true, message);
  }
  const format = detectUploadFormat(file.buffer);
  if (!format) throw unsupportedError();
  const spec = FORMATS[format];
  const extension = fileExtension(file.originalname);
  if (!spec.extensions.includes(extension)) {
    const message = "File extension does not match its contents";
    throw new AppError(422, message, true, message);
  }
  if (format === "pdf") return "document";
  if (spec.mediaKinds.includes("video")) return "video";
  return "image";
}

export default {
  detectUploadFormat,
  resolveUploadedFile,
  detectUploadMediaKind,
  normalizeMimeType,
  fileExtension,
};
