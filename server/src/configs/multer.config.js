import multer from "multer";

/**
 * Upload limits for form-data endpoints.
 *
 * RESIDUAL RISK (security hardening T8): both uploaders use `multer.memoryStorage()`, so
 * every accepted request buffers its whole payload in the Node.js heap. The
 * general uploader can hold up to 28 files x 15 MB and the call-recording
 * uploader up to 200 MB for a single file; nginx allows a 250 MB request body.
 * A few concurrent uploads can therefore cause large memory/GC spikes or an
 * OOM restart of the app container.
 *
 * Current mitigations:
 *   - file count/size ceilings below plus route-specific asset validation;
 *   - authentication runs before multer on every upload route;
 *   - per-IP/per-account upload rate limits (`middlewares/uploadRateLimit.js`)
 *     mounted before multer so rejected requests never buffer a body;
 *   - MulterError LIMIT_* failures are mapped to 413/422 by errorMiddleware.
 *
 * Recommended follow-up (not implemented here to avoid a large S3 multipart
 * rewrite in this hardening pass):
 *   1. Call recordings: upload directly to S3 with a presigned multipart PUT
 *      (or stream the request body through a multipart upload) so the app
 *      container never holds the audio buffer; enforce duration/MIME/size at
 *      finalize time and keep signed short-lived part URLs per authenticated
 *      call participant.
 *   2. General attachments: stream through busboy/multer disk or directly to
 *      S3 with server-side size/type validation before creating asset rows.
 *   3. Keep the route rate limits and consider a lower recording ceiling
 *      aligned with the client encoder bitrate/duration once streaming exists.
 */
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
