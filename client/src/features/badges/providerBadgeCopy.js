/**
 * Client-side copy for provider badges. The server stores the English name and
 * description; the portal and public profile translate them by badge key so a
 * German or Arabic visitor never sees an English-only label.
 */

const BADGE_KEYS = [
  "certified_teacher",
  "certified_examiner",
  "expert_teacher",
  "certified_exam_center",
  "certified_coach",
  "german_market_expert",
  "sworn_translator",
  "certified_translator",
  "licensed_agency",
  "certified_recruiter",
  "licensed_consultant",
  "certified_consultant",
  "recognition_expert",
  "local_relocation_expert",
  "admission_expert",
  "top_rated",
  "rising_star",
  "lightning_responder",
  "trusted_expert",
];

const copyKey = (key, field) => `provider.badge.${key}.${field}`;

export function localizeProviderBadge(badge, t) {
  if (!badge || typeof t !== "function") return badge;
  const key = badge.key;
  if (!key || !BADGE_KEYS.includes(key)) return badge;
  return {
    ...badge,
    name: t(copyKey(key, "name"), badge.name),
    description: t(copyKey(key, "description"), badge.description),
  };
}

export default localizeProviderBadge;
