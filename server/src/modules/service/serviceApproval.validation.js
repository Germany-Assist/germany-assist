import { AppError } from "../../utils/error.class.js";

const LETTER_PATTERN = /\p{L}/gu;
const ALNUM_PATTERN = /[\p{L}\p{N}]/u;

const PLACEHOLDER_PHRASES = [
  /\blorem ipsum\b/i,
  /\bplaceholder\b/i,
  /\bdummy (?:text|description|content|listing)\b/i,
  /\b(?:this is (?:a )?test|just a test|test (?:service|listing)|testing (?:service|listing))\b/i,
  /\bcoming soon\b/i,
];

const PLACEHOLDER_WORDS = new Set([
  "test",
  "testing",
  "asdf",
  "qwerty",
  "asdfghjkl",
  "lorem",
  "ipsum",
  "placeholder",
  "dummy",
  "untitled",
  "sdsd",
  "fdfd",
  "abcde",
  "xxxx",
  "xxx",
]);

const normalizeText = (value) =>
  String(value ?? "").replace(/\s+/g, " ").trim();

const countLetters = (text) => (text.match(LETTER_PATTERN) || []).length;

const isRepeatedToken = (token) => {
  const length = token.length;
  if (length >= 10) {
    for (
      let unit = 1;
      unit <= Math.min(8, Math.floor(length / 3));
      unit += 1
    ) {
      if (length % unit !== 0) continue;
      const repeated = length / unit;
      if (repeated >= 3 && token.slice(0, unit).repeat(repeated) === token) {
        return true;
      }
    }
    if (length >= 8 && new Set(token).size / length < 0.25) {
      return true;
    }
  }
  return /([\p{L}\p{N}])\1{5,}/u.test(token);
};

export function isLowQualityText(
  value,
  { minLength, minWords, minLetters },
) {
  const text = normalizeText(value);
  if (!text) return true;
  if (text.length < minLength) return true;
  if (countLetters(text) < minLetters) return true;

  const words = text
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length < minWords) return true;

  const lower = text.toLowerCase();
  if (PLACEHOLDER_PHRASES.some((pattern) => pattern.test(lower))) {
    return true;
  }

  const tokens = lower.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (tokens.length === 0) return true;

  const compact = lower.replace(/[^\p{L}\p{N}]/gu, "");
  if (tokens.length === 1 && PLACEHOLDER_WORDS.has(compact)) return true;
  if (
    tokens.some(
      (token) =>
        PLACEHOLDER_WORDS.has(token) &&
        token !== "test" &&
        token !== "testing",
    )
  ) {
    return true;
  }

  for (const token of tokens) {
    if (isRepeatedToken(token)) return true;
  }

  if (words.length >= 4) {
    const counts = new Map();
    for (const token of tokens) {
      counts.set(token, (counts.get(token) || 0) + 1);
    }
    const highest = Math.max(...counts.values());
    if (highest >= 3 && highest / tokens.length >= 0.6) return true;
  }

  return false;
}

export function evaluateListingQuality({ title, description } = {}) {
  const titleOk = !isLowQualityText(title, {
    minLength: 3,
    minWords: 1,
    minLetters: 2,
  });
  const descriptionOk = !isLowQualityText(description, {
    minLength: 20,
    minWords: 4,
    minLetters: 10,
  });
  return { titleOk, descriptionOk, ok: titleOk && descriptionOk };
}

export function isServiceCoverImage(asset) {
  if (!asset || asset.thumb === true) return false;
  const mediaType = String(asset.mediaType || "").toLowerCase();
  if (mediaType === "image") return true;
  if (["video", "audio", "document"].includes(mediaType)) return false;
  const url = String(asset.url || "");
  const key = String(asset.key || "");
  return (
    /\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(url) ||
    /(?:^|\/)images?\//i.test(key) ||
    /\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(key)
  );
}

export function getApprovalProblems(service = {}) {
  const problems = [];
  const assets =
    service.assets || service.Assets || [];
  if (!assets.some(isServiceCoverImage)) {
    problems.push("A cover image is required before approval.");
  }
  const quality = evaluateListingQuality({
    title: service.title,
    description: service.description,
  });
  if (!quality.ok) {
    problems.push(
      "The title or description looks like placeholder or repeated text. Ask the provider to rewrite it before approval.",
    );
  }
  return problems;
}

export function assertServiceReadyForApproval(service) {
  const problems = getApprovalProblems(service);
  if (problems.length > 0) {
    const message = `This service can't be approved yet. ${problems.join(" ")}`;
    throw new AppError(422, message, true, message);
  }
}

export default {
  assertServiceReadyForApproval,
  evaluateListingQuality,
  getApprovalProblems,
  isLowQualityText,
  isServiceCoverImage,
};
