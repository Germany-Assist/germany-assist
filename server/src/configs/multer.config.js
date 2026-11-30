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

export default multerUpload;
