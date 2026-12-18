/**
 * Contact-data policy for user-generated text.
 *
 * Germany Assist keeps deals on-platform (escrow, disputes, audit). To stop
 * off-platform leakage we mask phone numbers, email addresses, external links
 * and social handles in chat messages, timeline posts/comments and dispute
 * messages. Masking is intentional and reversible only by an admin reading the
 * original record from the audit trail — it is never a validation error, so
 * people can still describe what they mean.
 */

const EMAIL_RE = /[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
const URL_RE =
  /\b(?:(?:https?:\/\/|www\.)[^\s<>"']+|\b[a-z0-9-]+\.(?:com|de|net|org|io|me|app|co|info|eu|ru|tr|uk|us|ch|at)(?:\/[^\s<>"']*)?)/gi;
const SOCIAL_RE = /(^|\s)@[a-z0-9_.]{3,}/gi;
const OBFUSCATED_EMAIL_RE =
  /[a-z0-9._%+-]+\s*(?:\(at\)|\[at\]|\{at\}|\sat\s)\s*[a-z0-9.-]+\s*(?:\(dot\)|\[dot\]|\{dot\}|\sdot\s)\s*[a-z]{2,}/gi;
const PHONE_CANDIDATE_RE = /(?:\+|00)?\d[\d\s().-]{6,}\d/g;

export const CONTACT_MASK = {
  email: "[email hidden]",
  url: "[link removed]",
  phone: "[phone hidden]",
  social: "[handle hidden]",
};

function maskPhones(value, onMatch = null) {
  return value.replace(PHONE_CANDIDATE_RE, (candidate) => {
    const digits = candidate.replace(/\D/g, "");
    // 8+ digits is a phone number, not a price, year or order id.
    if (digits.length < 8 || digits.length > 16) return candidate;
    // Avoid masked dates like 2026-12-09 (already handled by length 8) and
    // currency amounts such as 1.200,00 (no leading +/00, 4 digits).
    if (!/(?:\+|00)\d/.test(candidate) && digits.length < 9) return candidate;
    if (/^\d{4}-\d{2}-\d{2}$/.test(candidate.trim())) return candidate;
    // Record the match kind so callers (e.g. ADR 0013 contact_share signals)
    // can tell a phone was masked, like email/url/social already do.
    if (onMatch) onMatch("phone");
    return CONTACT_MASK.phone;
  });
}

/**
 * @param {string} input
 * @returns {{ text: string, masked: boolean, matches: string[] }}
 */
export function maskContactInfo(input) {
  const original = String(input ?? "");
  let text = original;
  const matches = [];

  const track = (kind, pattern) => {
    text = text.replace(pattern, (...args) => {
      matches.push(kind);
      return CONTACT_MASK[kind] || args[0];
    });
  };

  track("email", OBFUSCATED_EMAIL_RE);
  track("email", EMAIL_RE);
  track("url", URL_RE);
  text = text.replace(SOCIAL_RE, (match, prefix) => {
    matches.push("social");
    return `${prefix}${CONTACT_MASK.social}`;
  });

  // Phone candidates need a digit-count guard, so they are replaced below.
  text = maskPhones(text, (kind) => matches.push(kind));

  // Collapse repeated masks ("[phone hidden] [phone hidden]").
  text = text.replace(
    /(?:\[(?:email|link|phone|handle)[^\]]*\](?:\s|$)){2,}/gi,
    (block) => {
      const first = block.match(/\[[^\]]+\]/);
      return first ? `${first[0]} ` : block;
    },
  );

  return {
    text: text.trim(),
    masked: text !== original,
    matches: [...new Set(matches)],
  };
}

export default maskContactInfo;
