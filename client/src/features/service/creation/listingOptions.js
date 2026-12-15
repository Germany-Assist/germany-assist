/**
 * Catalogue-backed options for the provider listing wizard.
 *
 * The creation flow mirrors the approved "Add Listing" design: pick a listing
 * type, fill in the details (category, delivery mode, price, description) and
 * review before saving a draft or requesting review. Keep the options here so
 * the type cards, delivery chips and tag pool stay in sync.
 */
import { CalendarDays, Globe, Layers, MapPin, Briefcase } from "lucide-react";

/* Listing types map onto the service types the API already supports. The
 * design's "Event" type is intentionally absent: events are created by the GA
 * team through the admin events module, not by providers. */
export const LISTING_TYPES = [
  {
    id: "oneTime",
    icon: Briefcase,
    labelKey: "service.create.type.service",
    hintKey: "service.create.type.serviceHint",
  },
  {
    id: "timeline",
    icon: CalendarDays,
    labelKey: "service.create.type.course",
    hintKey: "service.create.type.courseHint",
  },
];

export const DELIVERY_MODES = [
  {
    id: "online",
    icon: Globe,
    labelKey: "service.create.delivery.online",
  },
  {
    id: "inPerson",
    icon: MapPin,
    labelKey: "service.create.delivery.inPerson",
  },
  {
    id: "hybrid",
    icon: Layers,
    labelKey: "service.create.delivery.hybrid",
  },
];

export const TITLE_MAX_LENGTH = 80;
export const DESCRIPTION_MIN_LENGTH = 100;
export const DESCRIPTION_MAX_LENGTH = 2000;

export const isVideoAsset = (asset = {}) =>
  asset.mediaType === "video" ||
  String(asset.key || "")
    .toLowerCase()
    .includes("video") ||
  /\.(mp4|webm|mov|m4v)(\?|$)/i.test(asset.url || "");

export const getCoverAsset = (assets = []) =>
  (assets || []).find((asset) => asset && !isVideoAsset(asset) && asset.url) ||
  null;

export const hasCoverImage = (assets = []) => Boolean(getCoverAsset(assets));
