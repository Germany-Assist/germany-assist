import multer from "multer";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { AppError } from "../utils/error.class.js";

const MB = 1024 * 1024;

export const RECORDING_MAX_BYTES = 200 * MB;
export const UPLOAD_TEMP_DIR = path.join(
  os.tmpdir(),
  "germany-assist-uploads",
);

try {
  fs.mkdirSync(UPLOAD_TEMP_DIR, { recursive: true, mode: 0o700 });
  fs.chmodSync(UPLOAD_TEMP_DIR, 0o700);
} catch {
  // The destination callback creates the directory lazily when needed.
}

const baseDiskStorage = multer.diskStorage({
  destination(req, file, cb) {
    fs.mkdir(UPLOAD_TEMP_DIR, { recursive: true, mode: 0o700 }, (error) => {
      cb(error, UPLOAD_TEMP_DIR);
    });
  },
  filename(req, file, cb) {
    cb(null, `${Date.now()}-${crypto.randomUUID()}`);
  },
});

// Track every temporary file written to disk so it can be removed after the
// request (or after a failed upload) even when multer itself errors out.
const tempDiskStorage = {
  _handleFile(req, file, cb) {
    baseDiskStorage._handleFile(req, file, (error, info) => {
      if (error) return cb(error);
      if (info?.path) {
        req._tempUploadPaths = req._tempUploadPaths || [];
        req._tempUploadPaths.push(info.path);
      }
      return cb(null, info);
    });
  },
  _removeFile(req, file, cb) {
    baseDiskStorage._removeFile(req, file, cb);
  },
};

export function removeTempFile(filePath) {
  if (!filePath) return Promise.resolve();
  return fs.promises.unlink(filePath).catch(() => {});
}

export function cleanupTempUploads(req) {
  if (!req) return Promise.resolve();
  const files = Array.isArray(req.files)
    ? req.files
    : Object.values(req.files || {}).flat();
  const paths = new Set([
    ...(req._tempUploadPaths || []),
    req.file?.path,
    ...files.map((file) => file?.path),
  ]);
  const tasks = [];
  for (const value of [...paths]) {
    if (value) tasks.push(removeTempFile(value));
  }
  req._tempUploadPaths = [];
  return Promise.all(tasks);
}

function multerError(error, messages) {
  if (error.code === "LIMIT_FILE_SIZE") {
    const message = messages.fileSize || "File is too large";
    return new AppError(413, message, true, message);
  }
  const message =
    messages.count || messages.invalid || "Invalid file upload";
  return new AppError(422, message, true, message);
}

/**
 * Build a bounded upload middleware. Each route gets its own file-count and
 * per-file ceiling instead of sharing a single 28 files x 15 MB instance.
 */
export function createUploader({
  maxFiles,
  maxFileSize,
  storage = multer.memoryStorage(),
  messages = {},
  disk = false,
  totalBytesLimit = null,
}) {
  const instance = multer({
    storage,
    limits: {
      files: maxFiles,
      fileSize: maxFileSize,
    },
  });

  const wrap = (configure) => (req, res, next) => {
    const declaredLength = Number(req.headers?.["content-length"]);
    if (
      Number.isFinite(declaredLength) &&
      totalBytesLimit &&
      declaredLength > totalBytesLimit
    ) {
      const message = messages.total || messages.fileSize || "Upload is too large";
      return next(new AppError(413, message, true, message));
    }

    return configure(instance)(req, res, (error) => {
      if (!error) {
        if (disk) {
          // Best-effort safety net: clean up even if a controller forgets.
          res.once("close", () => {
            cleanupTempUploads(req);
          });
        }
        return next();
      }
      cleanupTempUploads(req);
      if (error instanceof multer.MulterError) {
        return next(multerError(error, messages));
      }
      return next(error);
    });
  };

  return {
    array(name, maxCount) {
      return wrap((upload) => upload.array(name, maxCount));
    },
    single(name) {
      return wrap((upload) => upload.single(name));
    },
    fields(fields) {
      return wrap((upload) => upload.fields(fields));
    },
  };
}

// Public signup: 4 fixed files + at most 2 categories x 10 credential files.
export const serviceProviderSignupFields = [
  { name: "profileImage", maxCount: 1 },
  { name: "idDocument", maxCount: 1 },
  { name: "proofOfResidence", maxCount: 1 },
  { name: "businessRegistration", maxCount: 1 },
  { name: "categoryFiles", maxCount: 20 },
];

export const multerServiceProviderSignupUpload = createUploader({
  maxFiles: 24,
  maxFileSize: 5 * MB,
  totalBytesLimit: 35 * MB,
  messages: {
    fileSize: "Each file must be 5 MB or smaller",
    count: "Too many files were uploaded",
    total: "The upload is too large",
  },
});

// Service listing media: cover + up to 5 gallery images + 1 gallery video.
export const multerServiceUpload = createUploader({
  maxFiles: 7,
  maxFileSize: 15 * MB,
  messages: {
    fileSize: "Files must be 15 MB or smaller",
    count: "You can upload at most 7 files",
  },
});

export const multerServiceProviderProfileUpload = createUploader({
  maxFiles: 1,
  maxFileSize: 5 * MB,
  messages: {
    fileSize: "Profile image must be 5 MB or smaller",
    count: "Upload a single profile image",
  },
});

// Timeline post attachments: max 6 images + 2 videos + 3 documents.
export const multerPostAttachmentUpload = createUploader({
  maxFiles: 11,
  maxFileSize: 15 * MB,
  messages: {
    fileSize: "Each attachment must be 15 MB or smaller",
    count: "A post can include at most 11 files",
  },
});

// Timeline comment attachments: max 4 images + 1 video + 2 documents.
export const multerCommentAttachmentUpload = createUploader({
  maxFiles: 7,
  maxFileSize: 15 * MB,
  messages: {
    fileSize: "Each attachment must be 15 MB or smaller",
    count: "A comment can include at most 7 files",
  },
});

export const multerChatAttachmentUpload = createUploader({
  maxFiles: 5,
  maxFileSize: 5 * MB,
  messages: {
    fileSize: "Each attachment must be 5 MB or smaller",
    count: "A message can include at most 5 files",
  },
});

export const multerDisputeAttachmentUpload = createUploader({
  maxFiles: 5,
  maxFileSize: 5 * MB,
  messages: {
    fileSize: "Each attachment must be 5 MB or smaller",
    count: "A submission can include at most 5 files",
  },
});

export const multerEventThumbnailUpload = createUploader({
  maxFiles: 1,
  maxFileSize: 5 * MB,
  messages: {
    fileSize: "Event image must be 5 MB or smaller",
    count: "Upload a single image in the image field",
  },
});

export const multerVerificationProviderUpload = createUploader({
  maxFiles: 20,
  maxFileSize: 5 * MB,
  totalBytesLimit: 25 * MB,
  messages: {
    fileSize: "Each document must be 5 MB or smaller",
    count: "You can upload at most 10 images and 10 documents",
    total: "The upload is too large",
  },
});

export const multerVerificationClientUpload = createUploader({
  maxFiles: 8,
  maxFileSize: 5 * MB,
  totalBytesLimit: 20 * MB,
  messages: {
    fileSize: "Each document must be 5 MB or smaller",
    count: "You can upload at most 4 images and 4 documents",
    total: "The upload is too large",
  },
});

// Provider type change requests: up to 5 supporting documents (PDF/JPG/PNG).
export const multerProviderTypeRequestUpload = createUploader({
  maxFiles: 5,
  maxFileSize: 5 * MB,
  totalBytesLimit: 25 * MB,
  messages: {
    fileSize: "Each document must be 5 MB or smaller",
    count: "You can upload at most 5 documents",
    total: "The upload is too large",
  },
});

export const multerUserSignupUpload = createUploader({
  maxFiles: 2,
  maxFileSize: 5 * MB,
  totalBytesLimit: 12 * MB,
  messages: {
    fileSize: "Each file must be 5 MB or smaller",
    count: "Too many files were uploaded",
    total: "The upload is too large",
  },
});

export const multerUserProfileImageUpload = createUploader({
  maxFiles: 1,
  maxFileSize: 5 * MB,
  messages: {
    fileSize: "Image must be 5 MB or smaller",
    count: "Upload a single image",
  },
});

// Call recordings are long-running audio files. They are written to a private
// temporary file and streamed to S3 instead of being held in the JS heap.
export const multerRecordingUpload = createUploader({
  storage: tempDiskStorage,
  disk: true,
  maxFiles: 1,
  maxFileSize: RECORDING_MAX_BYTES,
  messages: {
    fileSize: "The recording is too large",
    count: "Upload a single recording file",
  },
});

// Generic bounded fallback for internal callers/tests.
const multerUpload = createUploader({
  maxFiles: 10,
  maxFileSize: 15 * MB,
  messages: {
    fileSize: "File is too large",
    count: "Too many files were uploaded",
  },
});

export default multerUpload;
