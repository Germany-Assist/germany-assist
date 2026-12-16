export const parseEmailAllowlist = (raw = "") => {
  const entries = Array.isArray(raw) ? raw.join(",") : String(raw || "");
  return new Set(
    entries
      .split(/[\s,;]+/)
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean),
  );
};

export const filterAllowlistedRecipients = (recipients, allowlistRaw = "") => {
  const cleaned = (Array.isArray(recipients) ? recipients : [recipients])
    .map((email) => String(email || "").trim())
    .filter(Boolean);
  const allowlist = parseEmailAllowlist(allowlistRaw);
  if (allowlist.size === 0) return cleaned;
  return cleaned.filter((email) => allowlist.has(email.toLowerCase()));
};
