/**
 * Service-type vocabulary helper (ADR-DESIGN-PROVIDER-DASHBOARD-02 D4).
 *
 * The API stores courses/timelines as `service.type === "timeline"` and
 * one-time services as `service.type === "oneTime"`. "course" is accepted as
 * an alias so a future rename cannot silently relabel a course as a service.
 *
 * One-time services speak in bookings/clients; courses and timelines keep
 * enrolments/students. Keys and English fallbacks live here so the workspace
 * never hard-codes type-aware copy in JSX. Locale keys are owned by WP-01.
 */
const COURSE_TYPES = new Set(["timeline", "course"]);

export function isCourseService(service) {
  const type = String(service?.type || "")
    .trim()
    .toLowerCase();
  return COURSE_TYPES.has(type);
}

export function isServiceListing(service) {
  return !isCourseService(service);
}

const SERVICE_COPY = {
  metricBookings: {
    key: "provider.workspace.service.metricBookings",
    fallback: "Bookings",
  },
  metricBookingsHint: {
    key: "provider.workspace.service.metricBookingsHint",
    fallback: "{active} active · {completed} completed",
  },
  metricRevenueHint: {
    key: "provider.workspace.service.metricRevenueHint",
    fallback: "Gross booking value",
  },
  participantsCount: {
    key: "provider.workspace.service.participantsCount",
    fallback: "{count} booked",
  },
  participantsHint: {
    key: "provider.workspace.service.participantsHint",
    fallback:
      "Everyone who booked this service. Message them or open their order.",
  },
  searchAria: {
    key: "provider.workspace.service.searchAria",
    fallback: "Search clients",
  },
  emptyTitle: {
    key: "provider.workspace.service.emptyTitle",
    fallback: "No bookings yet",
  },
  emptyText: {
    key: "provider.workspace.service.emptyText",
    fallback: "Share the service to bring the first clients in.",
  },
  emptySearch: {
    key: "provider.workspace.service.emptySearch",
    fallback: "No bookings match this search.",
  },
  emptyFilteredTitle: {
    key: "provider.workspace.service.emptyFilteredTitle",
    fallback: "No bookings in this view",
  },
  emptyFilteredText: {
    key: "provider.workspace.service.emptyFilteredText",
    fallback: "No bookings match the selected status right now.",
  },
  offeringHint: {
    key: "provider.workspace.service.offeringHint",
    fallback: "Bookings per option",
  },
  bookedOn: {
    key: "provider.workspace.service.bookedOn",
    fallback: "Booked",
  },
  enrolled: {
    key: "provider.workspace.service.enrolled",
    fallback: "{count} booked",
  },
  enrolledOf: {
    key: "provider.workspace.service.enrolledOf",
    fallback: "{count} / {capacity} booked",
  },
  filterAria: {
    key: "provider.workspace.service.filterAria",
    fallback: "Filter bookings",
  },
  noOptionsText: {
    key: "provider.workspace.service.noOptionsText",
    fallback: "Add a variant or timeline so clients can book.",
  },
  pausedNotice: {
    key: "provider.workspace.service.pausedNotice",
    fallback:
      "This listing is paused and hidden from the catalogue. Existing clients keep their orders.",
  },
};

const COURSE_COPY = {
  metricBookings: {
    key: "provider.workspace.metricEnrollments",
    fallback: "Enrollments",
  },
  metricBookingsHint: {
    key: "provider.workspace.metricEnrollmentsHint",
    fallback: "{active} active · {completed} completed",
  },
  metricRevenueHint: {
    key: "provider.workspace.metricRevenueHint",
    fallback: "Gross enrollment value",
  },
  participantsCount: {
    key: "provider.workspace.participantsCount",
    fallback: "{count} enrolled",
  },
  participantsHint: {
    key: "provider.workspace.participantsHint",
    fallback:
      "Everyone who joined this service. Message them or open their order.",
  },
  searchAria: {
    key: "provider.workspace.searchAria",
    fallback: "Search enrolled people",
  },
  emptyTitle: {
    key: "provider.workspace.emptyTitle",
    fallback: "No one has enrolled yet",
  },
  emptyText: {
    key: "provider.workspace.emptyText",
    fallback: "Share the service to bring the first participants in.",
  },
  emptySearch: {
    key: "provider.workspace.emptySearch",
    fallback: "No participants match this search.",
  },
  emptyFilteredTitle: {
    key: "provider.workspace.emptyFilteredTitle",
    fallback: "No participants in this view",
  },
  emptyFilteredText: {
    key: "provider.workspace.emptyFilteredText",
    fallback: "No one matches the selected status right now.",
  },
  offeringHint: {
    key: "provider.workspace.offeringHint",
    fallback: "Enrollment per option",
  },
  bookedOn: {
    key: "provider.workspace.enrolledOn",
    fallback: "Enrolled",
  },
  enrolled: {
    key: "provider.workspace.enrolled",
    fallback: "{count} enrolled",
  },
  enrolledOf: {
    key: "provider.workspace.enrolledOf",
    fallback: "{count} / {capacity} enrolled",
  },
  filterAria: {
    key: "provider.workspace.filterAria",
    fallback: "Filter participants",
  },
  noOptionsText: {
    key: "provider.workspace.noOptionsText",
    fallback: "Add a variant or timeline so clients can enroll.",
  },
  pausedNotice: {
    key: "provider.workspace.pausedNotice",
    fallback:
      "This listing is paused and hidden from the catalogue. Existing participants keep their orders.",
  },
};

/** Return the key/fallback map for the offering type of `service`. */
export function workspaceCopyMap(service) {
  return isCourseService(service) ? COURSE_COPY : SERVICE_COPY;
}

/**
 * Resolve a type-aware workspace string through `t()`.
 * `t(key, fallback, params)` keeps the English contract text visible until
 * WP-01's keys land; once present, the localized value wins.
 */
export function workspaceCopy(t, service, field, params) {
  const entry = workspaceCopyMap(service)[field];
  if (!entry) return "";
  return params
    ? t(entry.key, entry.fallback, params)
    : t(entry.key, entry.fallback);
}
