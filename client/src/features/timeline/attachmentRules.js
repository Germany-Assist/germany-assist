// Mirrors the timeline post/comment asset limits from the server asset-type
// catalogue and AssetService. The server remains authoritative; this helper
// catches invalid selections early in the composer.
export const TIMELINE_ATTACHMENT_RULES = {
  post: {
    counts: { image: 6, video: 2, document: 3 },
    bytes: {
      image: 3 * 1000 * 1000,
      video: 15 * 1000 * 1000,
      document: 3 * 1000 * 1000,
    },
  },
  comment: {
    counts: { image: 4, video: 1, document: 2 },
    bytes: {
      image: 3 * 1000 * 1000,
      video: 15 * 1000 * 1000,
      document: 3 * 1000 * 1000,
    },
  },
};

export const TIMELINE_ATTACHMENT_ACCEPT =
  "image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime,application/pdf";

const IMAGE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);
const IMAGE_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp"]);
const VIDEO_MIMES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/x-m4v",
]);
const VIDEO_EXTS = new Set([".mp4", ".webm", ".mov", ".m4v"]);
const DOCUMENT_MIMES = new Set(["application/pdf"]);
const DOCUMENT_EXTS = new Set([".pdf"]);

function fileMime(file) {
  return String(file?.type || file?.mimetype || "").toLowerCase();
}

function fileExtension(file) {
  const name = String(file?.name || file?.originalname || "").toLowerCase();
  const index = name.lastIndexOf(".");
  return index >= 0 ? name.slice(index) : "";
}

export function timelineFileKind(file) {
  const mime = fileMime(file);
  const ext = fileExtension(file);
  if (IMAGE_MIMES.has(mime) && IMAGE_EXTS.has(ext)) return "image";
  if (VIDEO_MIMES.has(mime) && VIDEO_EXTS.has(ext)) return "video";
  if (DOCUMENT_MIMES.has(mime) && DOCUMENT_EXTS.has(ext)) return "document";
  return null;
}

export function addTimelineFiles(currentFiles, pickedFiles, scope) {
  const rules = TIMELINE_ATTACHMENT_RULES[scope] || TIMELINE_ATTACHMENT_RULES.post;
  const next = [...(currentFiles || [])];
  let error = null;
  for (const file of pickedFiles || []) {
    if (!file) continue;
    const kind = timelineFileKind(file);
    if (!kind) {
      error = error || { type: "type", name: file.name };
      continue;
    }
    const size = Number(file.size || 0);
    if (!size) {
      error = error || { type: "empty", name: file.name };
      continue;
    }
    const limit = rules.bytes[kind];
    if (size > limit) {
      error = error || {
        type: "size",
        name: file.name,
        limit,
      };
      continue;
    }
    const used = next.filter((item) => timelineFileKind(item) === kind).length;
    if (used >= rules.counts[kind]) {
      error = error || {
        type: "count",
        kind,
        limit: rules.counts[kind],
      };
      continue;
    }
    const duplicate = next.some(
      (item) =>
        item.name === file.name &&
        item.size === file.size &&
        item.lastModified === file.lastModified,
    );
    if (!duplicate) next.push(file);
  }
  return { files: next, error };
}

export function validateTimelineFiles(files, scope) {
  const rules = TIMELINE_ATTACHMENT_RULES[scope] || TIMELINE_ATTACHMENT_RULES.post;
  const counts = { image: 0, video: 0, document: 0 };
  for (const file of files || []) {
    const kind = timelineFileKind(file);
    if (!kind) return { type: "type", name: file?.name || "" };
    const size = Number(file?.size || 0);
    if (!size) return { type: "empty", name: file?.name || "" };
    if (size > rules.bytes[kind]) {
      return { type: "size", name: file.name, limit: rules.bytes[kind] };
    }
    counts[kind] += 1;
    if (counts[kind] > rules.counts[kind]) {
      return {
        type: "count",
        kind,
        limit: rules.counts[kind],
      };
    }
  }
  return null;
}

function formatMegabytes(bytes) {
  return Math.round((Number(bytes) / 1000000) * 10) / 10;
}

const KIND_FALLBACK = {
  image: "images",
  video: "videos",
  document: "PDF documents",
};

export function timelineAttachmentErrorText(t, error) {
  if (!error) return "";
  if (error.type === "type") {
    return t(
      "provider.timeline.attachmentTypeError",
      "{name} is not supported. Use PNG, JPG, WebP, MP4, WebM, MOV or PDF.",
      { name: error.name || "" },
    );
  }
  if (error.type === "empty") {
    return t(
      "provider.timeline.attachmentEmptyError",
      "{name} is empty and cannot be attached.",
      { name: error.name || "" },
    );
  }
  if (error.type === "size") {
    return t(
      "provider.timeline.attachmentSizeError",
      "{name} is too large. The limit for this file type is {limit} MB.",
      { name: error.name || "", limit: formatMegabytes(error.limit) },
    );
  }
  if (error.type === "count") {
    const kindLabel = t(
      `provider.timeline.attachmentKind.${error.kind}`,
      KIND_FALLBACK[error.kind] || "files",
    );
    return t(
      "provider.timeline.attachmentCountError",
      "You can attach up to {count} {kind}.",
      { count: error.limit, kind: kindLabel },
    );
  }
  return "";
}
