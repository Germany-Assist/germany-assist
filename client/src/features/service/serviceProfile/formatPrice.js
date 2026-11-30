const eurFormatter = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
});

/**
 * Formats a price in Euro. Zero is rendered as the supplied free label (or
 * "Free") so the booking path is explicit about what the customer will be
 * charged in every language.
 */
export const formatPrice = (value, freeLabel = "Free") => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  if (amount === 0) return freeLabel;
  return eurFormatter.format(amount);
};

export default formatPrice;
