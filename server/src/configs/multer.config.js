import multer from "multer";

const multerUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: 28,
    // Individual asset types enforce their own limit in AssetService; this is
    // the ceiling so gallery videos up to 15 MB can reach that validation.
    fileSize: 15 * 1024 * 1024,
  },
});

// Call recordings are long-running audio files. They use their own ceiling so
// the 15 MB attachment limit does not cut a normal conversation short.
export const multerRecordingUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: 1,
    fileSize: 200 * 1024 * 1024,
  },
});

export default multerUpload;
