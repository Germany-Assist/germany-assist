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

export const MAX_TAGS = 3;
export const TITLE_MAX_LENGTH = 80;
export const DESCRIPTION_MIN_LENGTH = 100;
export const DESCRIPTION_MAX_LENGTH = 2000;

/* Tags are offered per main category, exactly like the approved design. */
const TAGS_BY_CATEGORY = {
  "german-language": [
    "A1",
    "A2",
    "B1",
    "B2",
    "C1",
    "C2",
    "Beginner",
    "Intermediate",
    "Advanced",
    "Goethe Prep",
    "TELC Prep",
    "TestDaF Prep",
    "Integration Course",
    "Business German",
    "Medical German",
    "1-on-1",
    "Group Class",
    "Online",
    "In-Person",
    "Certificate",
  ],
  "career-coaching": [
    "CV Writing",
    "Cover Letter",
    "LinkedIn",
    "Job Interview",
    "German Job Market",
    "Ausbildung",
    "Job Search",
    "Career Change",
    "1-on-1",
    "Online",
    "Expat",
    "Entry Level",
    "Senior Level",
  ],
  "translation-services": [
    "Sworn Translation",
    "Certified",
    "Legal",
    "Medical",
    "Technical",
    "German–English",
    "German–Arabic",
    "Fast Delivery",
    "Document",
    "Contract",
    "Diploma",
    "Interpretation",
  ],
  "certificate-recognition": [
    "University Degree",
    "School Certificate",
    "Medical License",
    "Engineering",
    "APS",
    "ZAB",
    "UNI-Assist",
    "DAAD",
    "Application Support",
    "Bachelor",
    "Master",
  ],
  "visa-immigration": [
    "Work Visa",
    "Student Visa",
    "Job Seeker Visa",
    "Family Reunion",
    "Residence Permit",
    "Embassy Prep",
    "File Preparation",
    "Blue Card",
    "APS",
    "Health Insurance",
    "Relocation",
    "Blocked Account",
  ],
  "recruitment-services": [
    "Software Engineering",
    "Healthcare",
    "Engineering",
    "Hospitality",
    "Vocational",
    "Employer Partnership",
    "Talent Search",
    "Screening",
    "Onboarding",
    "Remote",
    "Relocation Package",
  ],
  "relocation-services": [
    "Apartment Search",
    "Anmeldung",
    "Bank Account",
    "SIM Card",
    "Health Insurance",
    "Utilities",
    "School Enrollment",
    "City Guide",
    "Bureaucracy Help",
    "Family Support",
  ],
  "university-student-services": [
    "Admission",
    "Studienkolleg",
    "APS Preparation",
    "DAAD",
    "UNI-Assist",
    "Student Visa",
    "Student Housing",
    "Blocked Account",
    "Pre-departure",
    "Scholarship",
  ],
};

export const tagsForCategory = (categoryTitle = "") =>
  TAGS_BY_CATEGORY[categoryTitle] || [];

export const isVideoAsset = (asset = {}) =>
  asset.mediaType === "video" ||
  String(asset.key || "")
    .toLowerCase()
    .includes("video") ||
  /\.(mp4|webm|mov|m4v)(\?|$)/i.test(asset.url || "");

export const hasCoverImage = (assets = []) =>
  (assets || []).some((asset) => !isVideoAsset(asset) && asset.url);
