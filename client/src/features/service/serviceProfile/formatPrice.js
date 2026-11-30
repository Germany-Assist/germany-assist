const eurFormatter = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
});

/**
 * Formats a price in Euro. Zero is rendered as "Free" so the booking path is
 * explicit about what the customer will be charged.
 */
export const formatPrice = (value) => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  if (amount === 0) return "Free";
  return eurFormatter.format(amount);
};

export default formatPrice;
