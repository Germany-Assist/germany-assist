import { containsSensitive, sanitizeStatement } from "./redact.mjs";

/**
 * Knowledge categorization and heuristic extraction for sessions, ADRs and
 * changelog entries. The goal is to keep durable rules/decisions, not raw
 * transcripts or every passing sentence.
 */

export const CATEGORIES = [
  "deployment",
  "security",
  "data",
  "truthfulness",
  "accessibility",
  "i18n",
  "documentation",
  "services",
  "orders",
  "events",
  "verification",
  "payments",
  "notifications",
  "profile",
  "paths",
  "analytics",
  "design",
  "quality",
  "product",
  "general",
];

const CATEGORY_KEYWORDS = {
  deployment: [
    "deploy",
    "staging",
    "production",
    "docker",
    "compose",
    "migration",
    "migrate",
    "ci",
    "workflow",
    "github",
    "ssh",
    "nginx",
    "s3",
    "aws",
    "backup",
    "server",
    "environment",
    "domain",
    "dns",
    "ssl",
    "rollback",
    "health",
  ],
  security: [
    "security",
    "auth",
    "password",
    "2fa",
    "totp",
    "permission",
    "permissions",
    "role",
    "roles",
    "access",
    "secret",
    "secrets",
    "token",
    "tokens",
    "csrf",
    "csp",
    "xss",
    "injection",
    "rate limit",
    "rate-limit",
    "webhook",
    "encryption",
    "redact",
    "sanitize",
    "vulnerab",
    "audit",
    "headers",
    "cors",
  ],
  data: [
    "database",
    "schema",
    "postgres",
    "redis",
    "query",
    "queries",
    "index",
    "soft delete",
    "hard delete",
    "seed",
    "seeds",
    "backfill",
  ],
  truthfulness: [
    "escrow",
    "guarantee",
    "guaranteed",
    "claim",
    "claims",
    "misleading",
    "false",
    "wording",
    "truth",
    "honest",
    "legal",
    "terms",
    "privacy",
    "consent",
    "status",
    "literal",
    "payment protection",
  ],
  accessibility: [
    "accessibility",
    "a11y",
    "contrast",
    "aria",
    "focus",
    "keyboard",
    "screen reader",
    "44px",
    "320",
    "rtl",
    "reduced motion",
    "dark mode",
    "light mode",
    "theme",
    "mobile",
    "responsive",
    "dialog",
    "modal",
    "scroll",
  ],
  i18n: [
    "translation",
    "translations",
    "locale",
    "locales",
    "language",
    "languages",
    "german",
    "arabic",
    "english",
    "i18n",
    "en/de/ar",
    "en, de",
  ],
  documentation: [
    "documentation",
    "docs",
    "guide",
    "readme",
    "manual",
    "changelog",
    "documented",
    "documenting",
  ],
  services: [
    "service",
    "services",
    "listing",
    "listings",
    "wizard",
    "variant",
    "variants",
    "package",
    "packages",
    "timeline",
    "timelines",
    "course",
    "cohort",
    "cohorts",
    "calendar",
    "approval",
    "category",
    "categories",
  ],
  orders: [
    "order",
    "orders",
    "checkout",
    "purchase",
    "refund",
    "refunds",
    "cancel",
    "cancellation",
    "dispute",
    "disputes",
    "invoice",
    "delivery",
    "review window",
    "deadline",
  ],
  events: [
    "event",
    "events",
    "event session",
    "recorded",
    "recording",
    "attendee",
    "attendees",
    "capacity",
    "registrant",
    "registrations",
    "thumbnail",
  ],
  verification: [
    "verification",
    "verify",
    "identity",
    "credential",
    "credentials",
    "badge",
    "badges",
    "kyc",
    "document",
    "documents",
  ],
  payments: [
    "payment",
    "payments",
    "stripe",
    "payout",
    "payouts",
    "withdraw",
    "withdrawal",
    "withdrawals",
    "balance",
    "ledger",
    "fee",
    "fees",
    "credit",
    "price",
    "pricing",
    "euro",
    "eur",
    "iban",
  ],
  notifications: [
    "notification",
    "notifications",
    "email",
    "emails",
    "reminder",
    "reminders",
    "unread",
  ],
  profile: [
    "profile",
    "avatar",
    "photo",
    "picture",
    "onboarding",
    "account",
    "settings",
  ],
  paths: [
    "paths",
    "path",
    "relocation plan",
    "relocation plans",
    "country",
    "countries",
    "apostille",
    "legalisation",
    "visa",
    "aps",
  ],
  analytics: [
    "analytics",
    "metrics",
    "dashboard",
    "tracking",
    "events tracking",
    "digest",
    "visitors",
  ],
  design: [
    "design",
    "ui",
    "ux",
    "layout",
    "color",
    "colour",
    "palette",
    "font",
    "typography",
    "spacing",
    "sidebar",
    "header",
    "footer",
    "hero",
    "card",
    "button",
    "icon",
    "badge",
    "brand",
  ],
  quality: [
    "test",
    "tests",
    "e2e",
    "playwright",
    "eval",
    "evals",
    "coverage",
    "lint",
    "build",
    "verify",
    "verification command",
    "regression",
    "sentry",
  ],
  product: [
    "product",
    "feature",
    "scope",
    "only",
    "focus",
    "role",
    "client",
    "provider",
    "admin",
    "guest",
    "marketplace",
  ],
};

export function categorize(text, fallback = "general") {
  const haystack = String(text ?? "").toLowerCase();
  if (!haystack.trim()) return fallback;
  let best = fallback;
  let bestScore = 0;
  for (const category of CATEGORIES) {
    if (category === "general") continue;
    let score = 0;
    for (const keyword of CATEGORY_KEYWORDS[category]) {
      if (!haystack.includes(keyword)) continue;
      score += keyword.includes(" ") ? 2 : 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = category;
    }
  }
  return best;
}

export function topCategories(texts, limit = 3) {
  const scores = new Map();
  for (const text of texts) {
    const category = categorize(text);
    if (category === "general") continue;
    scores.set(category, (scores.get(category) || 0) + 1);
  }
  return [...scores.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([category]) => category);
}

const META_PATTERNS = [
  /^you are a subagent/i,
  /^call skill\(/i,
  /^please wrap up/i,
  /^reconnect with this session/i,
  /^do it$/i,
  /^let me start a new one/i,
  /^what to create on s3/i,
  /^install .*skill/i,
  /^do an audit via/i,
  /^how to uninstall/i,
];

const SIGNAL_PATTERN =
  /\b(?:must|should|never|always|only|don'?t|do not|can'?t|cannot|needs? to|require[sd]?|make sure|ensure|fix|broken|bug|issue|error|prevent|block|limit|allow|remove|replace|update|move|redirect|auto(?:matically)?|instead|not needed|add|change|keep|support|show|hide|disable|enable|stop|use|include|exclude|lock|protect|mask|verify|restrict)\b/i;

const STRONG_SIGNAL =
  /\b(?:must|never|always|only|do not|don'?t|should not|shouldn'?t|make sure|ensure|fix|broken|prevent|block|limit|require[sd]?|not needed|auto(?:matically)?|instead of|stop|reject|forbid)\b/i;

const SENTENCE_SPLIT = /(?<=[.!?])\s+(?=[A-Z0-9"“'(])/;

export function extractStatementsFromMessage(message) {
  const raw = String(message ?? "")
    .replace(/\r/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[Image[^\]]*\]/gi, " ");
  if (!raw.trim() || containsSensitive(raw)) return [];

  const statements = [];
  for (const rawLine of raw.split(/\n+/)) {
    const cleanedLine = rawLine
      .replace(/^\s*(?:#{1,4}|[>*•-]|\d+[.)])\s*/, "")
      .trim();
    if (!cleanedLine) continue;
    if (META_PATTERNS.some((pattern) => pattern.test(cleanedLine))) continue;
    if (/^(?:https?:\/\/|www\.)/i.test(cleanedLine)) continue;

    const pieces = cleanedLine.includes(". ")
      ? cleanedLine.split(SENTENCE_SPLIT)
      : [cleanedLine];
    for (const piece of pieces) {
      const trimmed = piece.trim();
      if (trimmed.length < 18 || trimmed.length > 320) continue;
      if (META_PATTERNS.some((pattern) => pattern.test(trimmed))) continue;
      if (!SIGNAL_PATTERN.test(trimmed)) continue;
      const statement = sanitizeStatement(trimmed, { maxLength: 220 });
      if (!statement) continue;
      // Drop pure meta narration without a concrete requirement.
      if (/^(?:review|show me|tell me|give me|let me know)\b/i.test(statement)) {
        continue;
      }
      statements.push(statement);
    }
  }
  return statements;
}

export function scoreStatement(statement) {
  let score = 1;
  if (STRONG_SIGNAL.test(statement)) score += 2;
  if (/\b(?:bug|broken|error|issue|can'?t|cannot|not working)\b/i.test(statement)) {
    score += 1;
  }
  if (statement.length >= 40 && statement.length <= 180) score += 1;
  if (/\b(?:please|thank you|thanks)\b/i.test(statement)) score -= 1;
  return score;
}

export function extractSessionRequirements(messages, { limit = 4 } = {}) {
  const seen = new Set();
  const candidates = [];
  let order = 0;
  for (const message of messages) {
    for (const statement of extractStatementsFromMessage(message)) {
      const key = statement.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      candidates.push({ statement, order, score: scoreStatement(statement) });
      order += 1;
    }
  }
  if (!candidates.length) return [];
  candidates.sort(
    (a, b) =>
      b.score - a.score || a.order - b.order || a.statement.localeCompare(b.statement),
  );
  // Keep only statements with meaningful signals; avoid padding with noise.
  return candidates
    .filter((entry) => entry.score >= 2)
    .slice(0, limit)
    .sort((a, b) => a.order - b.order)
    .map((entry) => entry.statement);
}

export const NORMATIVE_HINT =
  /\b(?:must|never|always|only|do not|don'?t|should not|required|exactly|reject|enforce|never|no |not |keep|use |without|must not|without|source of truth)\b/i;
