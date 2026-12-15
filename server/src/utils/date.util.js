/**
 * Course dates are entered as calendar days and stored as UTC timestamps.
 * Deadlines and end dates stay open through the end of the selected UTC day so
 * a cohort ending on the 4th remains current for the whole 4th.
 */
export function startOfUtcDay(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Date(`${date.toISOString().slice(0, 10)}T00:00:00.000Z`);
}

export function endOfUtcDay(value) {
  if (value === null || value === undefined || value === "") return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Date(`${date.toISOString().slice(0, 10)}T23:59:59.999Z`);
}
