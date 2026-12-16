import crypto from "node:crypto";

/**
 * Redaction helpers for the eval builder.
 *
 * Session conversations contain pasted credentials, customer emails and
 * tokens. The builder must never copy any of that into tracked knowledge
 * files: messages containing sensitive material are skipped entirely, and
 * free-form summaries are passed through `redactText` before truncation.
 */

export const KNOWN_SECRET_PATTERNS = [
  { id: "private-key", pattern: /-----BEGIN (?:[A-Z0-9]+ )?PRIVATE KEY-----/ },
  { id: "aws-access-key", pattern: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  {
    id: "stripe-key",
    pattern: /\b(?:sk|rk|pk)_(?:live|test)_[A-Za-z0-9]{16,}\b/,
  },
  { id: "stripe-webhook", pattern: /\bwhsec_[A-Za-z0-9]{20,}\b/ },
  {
    id: "github-token",
    pattern: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{20,})\b/,
  },
  { id: "google-api-key", pattern: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { id: "google-oauth-secret", pattern: /\bGOCSPX-[0-9A-Za-z_-]{20,}\b/ },
  { id: "slack-token", pattern: /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/ },
  { id: "resend-api-key", pattern: /\bre_[A-Za-z0-9_]{20,}\b/ },
  { id: "npm-token", pattern: /\bnpm_[A-Za-z0-9]{36}\b/ },
  { id: "digitalocean-token", pattern: /\bdop_v1_[a-f0-9]{64}\b/ },
  {
    id: "jwt",
    pattern:
      /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/,
  },
  {
    id: "sentry-dsn",
    pattern: /https:\/\/[0-9a-f]{32}@o[0-9]+\.ingest\.[a-z0-9.-]+/i,
  },
  {
    id: "bearer-token",
    pattern: /\b(?:Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{12,}/i,
  },
];

const SENSITIVE_ASSIGNMENT =
  /\b(?:password|passwd|secret|api[_-]?key|access[_-]?key|secret[_-]?access[_-]?key|private[_-]?key|auth[_-]?token|refresh[_-]?token|access[_-]?token|token)\b\s*[:=]\s*["']?[A-Za-z0-9._~+/=-]{8,}/i;

const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const LONG_TOKEN_PATTERN = /\b[A-Za-z0-9+/]{32,}={0,2}\b/;
const URL_PATTERN = /https?:\/\/[^\s<>"']+/gi;
const URL_WORD_PATTERN = /\b(?:www\.|https?:\/\/)[^\s<>"']+/gi;

export function containsSensitive(value) {
  const text = String(value ?? "");
  if (!text.trim()) return false;
  if (EMAIL_PATTERN.test(text)) return true;
  if (SENSITIVE_ASSIGNMENT.test(text)) return true;
  if (LONG_TOKEN_PATTERN.test(text)) return true;
  return KNOWN_SECRET_PATTERNS.some((rule) => rule.pattern.test(text));
}

export function redactText(value) {
  let text = String(value ?? "");
  for (const rule of KNOWN_SECRET_PATTERNS) {
    text = text.replace(rule.pattern, "[redacted]");
  }
  text = text.replace(SENSITIVE_ASSIGNMENT, (match) => {
    const separator = match.includes("=") ? "=" : ":";
    const key = match.split(separator)[0].trim();
    return `${key}${separator}[redacted]`;
  });
  text = text.replace(EMAIL_PATTERN, "[email removed]");
  text = text.replace(URL_PATTERN, "[link]");
  text = text.replace(URL_WORD_PATTERN, "[link]");
  text = text.replace(LONG_TOKEN_PATTERN, "[redacted]");
  return text;
}

export function stableHash(value, length = 12) {
  return crypto
    .createHash("sha256")
    .update(String(value ?? ""))
    .digest("hex")
    .slice(0, length);
}

function truncate(text, maxLength) {
  if (text.length <= maxLength) return text;
  const slice = text.slice(0, maxLength - 1);
  return `${slice.replace(/\s+\S*$/, "").trimEnd()}…`;
}

/**
 * Turn a raw sentence into a safe, compact knowledge statement. Returns null
 * when the text contains credentials/PII or is empty after cleanup.
 */
export function sanitizeStatement(value, { maxLength = 240 } = {}) {
  if (typeof value !== "string") return null;
  const raw = value.replace(/\r/g, " ").trim();
  if (!raw || containsSensitive(raw)) return null;

  let text = raw
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`+/g, "")
    .replace(/^\s*(?:[>#]+|[-*•]|\d+[.)])\s*/gm, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!text) return null;
  text = redactText(text).trim();
  if (!text || containsSensitive(text)) return null;
  return truncate(text, maxLength);
}

export function sanitizeOutcome(value, { maxLength = 280 } = {}) {
  if (typeof value !== "string") return null;
  const lines = value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => !line.startsWith("```"));
  const first = lines[0] || "";
  let text = redactText(first)
    .replace(/`+/g, "")
    .replace(/^\s*[-*•]\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return null;
  const sentenceEnd = text.match(/^(.+?[.!?])(?:\s|$)/);
  if (sentenceEnd && sentenceEnd[1].length <= maxLength) text = sentenceEnd[1];
  text = truncate(text, maxLength);
  if (knownSecretHit(text)) return null;
  return text;
}

export function knownSecretHit(value) {
  const text = String(value ?? "");
  if (KNOWN_SECRET_PATTERNS.some((rule) => rule.pattern.test(text))) {
    return true;
  }
  if (EMAIL_PATTERN.test(text)) return true;
  if (SENSITIVE_ASSIGNMENT.test(text)) return true;
  return false;
}
