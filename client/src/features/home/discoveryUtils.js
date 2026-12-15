const NEW_LISTING_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export const formatEuro = (value) => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return null;
  const formatted = amount.toLocaleString("de-DE", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `€${formatted}`;
};

export const servicePrice = (service) => {
  const source = service?.variants || service?.timelines;
  if (!source) return { state: "none" };

  const min = Number(source.minPrice);
  const max = Number(source.maxPrice);
  if (!Number.isFinite(min)) return { state: "none" };

  if (min === 0 && (!Number.isFinite(max) || max === 0)) {
    return { state: "free", min, max };
  }
  if (min > 0 || max > 0) {
    return { state: "paid", min, max };
  }
  return { state: "none" };
};

export const isNewListing = (service, now = Date.now()) => {
  const created = new Date(service?.createdAt).getTime();
  if (!Number.isFinite(created)) return false;
  const age = now - created;
  return age >= 0 && age <= NEW_LISTING_WINDOW_MS;
};

export const eventDateValue = (value) => {
  if (!value) return null;
  const raw = String(value);
  const date = new Date(raw.length === 10 ? `${raw}T00:00:00` : raw);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const isUpcomingEvent = (event, now = new Date()) => {
  const date = eventDateValue(event?.eventDate);
  if (!date) return false;
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  return date >= startOfToday;
};

const activeLocale = () => {
  if (typeof document === "undefined") return "en-GB";
  const language = document.documentElement.lang;
  if (language === "ar") return "ar-DE";
  if (language === "de") return "de-DE";
  return "en-GB";
};

export const formatEventDate = (value) => {
  const date = eventDateValue(value);
  if (!date) return "";
  return date.toLocaleDateString(activeLocale(), {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const eventHostName = (event) => {
  const name = event?.hostName || event?.host?.name;
  if (!name || /^Germany Assists?$/i.test(String(name).trim())) {
    return "Germany Assist";
  }
  return name;
};
