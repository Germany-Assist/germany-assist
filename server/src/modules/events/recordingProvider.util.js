/**
 * Recording provider detection (ADR-ENG-EVENTS-RECORDING-01 D3).
 * Identifies the hosting provider from a recording URL so the UI can show
 * a recognisable icon/label. Pure function — no network calls.
 *
 * Returns one of: "zoom" | "google" | "youtube" | "vimeo" | "dropbox" | "other"
 */
const PROVIDER_PATTERNS = [
  { id: "zoom", patterns: [/zoom\.us/i, /zoom\.com/i] },
  {
    id: "google",
    patterns: [
      /drive\.google\.com/i,
      /docs\.google\.com/i,
      /meet\.google\.com/i,
      /photos\.google\.com/i,
    ],
  },
  { id: "youtube", patterns: [/youtube\.com/i, /youtu\.be/i] },
  { id: "vimeo", patterns: [/vimeo\.com/i] },
  { id: "dropbox", patterns: [/dropbox\.com/i, /db\.tt/i] },
];

export function detectRecordingProvider(url) {
  if (!url || typeof url !== "string") return "other";
  const value = url.trim();
  if (!value) return "other";
  for (const provider of PROVIDER_PATTERNS) {
    if (provider.patterns.some((pattern) => pattern.test(value))) {
      return provider.id;
    }
  }
  return "other";
}

export const RECORDING_PROVIDER_LABELS = {
  zoom: "Zoom",
  google: "Google Drive / Meet",
  youtube: "YouTube",
  vimeo: "Vimeo",
  dropbox: "Dropbox",
  other: "External link",
};

export function recordingProviderLabel(url) {
  return RECORDING_PROVIDER_LABELS[detectRecordingProvider(url)] || "External link";
}

export default { detectRecordingProvider, recordingProviderLabel, RECORDING_PROVIDER_LABELS };
