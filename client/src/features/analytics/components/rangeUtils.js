export const PRESETS = [
  { key: "7d", days: 7, labelKey: "analytics.range.7d", fallback: "7 days" },
  { key: "30d", days: 30, labelKey: "analytics.range.30d", fallback: "30 days" },
  { key: "90d", days: 90, labelKey: "analytics.range.90d", fallback: "90 days" },
  { key: "12m", days: 365, labelKey: "analytics.range.12m", fallback: "12 months" },
];

const toInputDate = (date) => date.toISOString().slice(0, 10);

export function resolveRange(preset = "30d", now = new Date()) {
  const config = PRESETS.find((item) => item.key === preset) || PRESETS[1];
  const to = new Date(now);
  const from = new Date(now);
  from.setDate(from.getDate() - (config.days - 1));
  return { from: toInputDate(from), to: toInputDate(to) };
}

export default { PRESETS, resolveRange };
