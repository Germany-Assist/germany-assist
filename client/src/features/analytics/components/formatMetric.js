export const formatMetric = (value, format = "number") => {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  if (format === "money") {
    return `€${number.toLocaleString(undefined, {
      maximumFractionDigits: number < 100 ? 2 : 0,
    })}`;
  }
  if (format === "percent") {
    return `${number.toFixed(1)}%`;
  }
  if (format === "duration") {
    if (number < 1) return "<1h";
    if (number < 48) return `${number.toFixed(1)}h`;
    return `${(number / 24).toFixed(1)}d`;
  }
  return Math.round(number).toLocaleString();
};

export default formatMetric;
