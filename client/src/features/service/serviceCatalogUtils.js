export const PAGE_LIMIT = 12;

export const DEFAULT_FILTERS = {
  category: "",
  minRating: "",
  maxRating: "",
  sort: "recommended",
  order: "desc",
};

export const ALLOWED_SORTS = new Set([
  "recommended",
  "createdAt",
  "rating",
  "views",
  "title",
]);

// `recommended` is the catalogue default: it puts established listings with
// real review history first. The API accepts it as an orderBy value.
export const SORT_OPTIONS = [
  { labelKey: "service.sort.recommended", sort: "recommended", order: "desc" },
  { labelKey: "service.sort.newest", sort: "createdAt", order: "desc" },
  { labelKey: "service.sort.topRated", sort: "rating", order: "desc" },
  { labelKey: "service.sort.mostViewed", sort: "views", order: "desc" },
  { labelKey: "service.sort.titleAZ", sort: "title", order: "asc" },
];

export const isDefaultSort = (sort, order) =>
  sort === DEFAULT_FILTERS.sort && order === DEFAULT_FILTERS.order;

export const formatEuro = (value) => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return null;
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(amount);
};
