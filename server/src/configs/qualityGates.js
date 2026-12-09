/**
 * Typed quality gates per provider category.
 *
 * The marketing copy and the public "verified" signal must match what the
 * platform actually checks. A provider satisfies a gate with at least one
 * approved credential from `credentials`; the matching badge is awarded when
 * that credential is approved.
 */
export const CREDENTIALS = {
  teaching_certificate: {
    label: "Teaching certificate (Goethe, TELC, TestDaF or equivalent)",
    badge: "certified_teacher",
  },
  examiner_certification: {
    label: "Examiner certification for a recognised German exam",
    badge: "certified_examiner",
  },
  germanistics_degree: {
    label: "University degree in Germanistics (DaF/DaZ)",
    badge: "expert_teacher",
  },
  exam_center_accreditation: {
    label: "Official exam centre accreditation",
    badge: "certified_exam_center",
  },
  coaching_credentials: {
    label: "ICF, EMCC or equivalent coaching credential",
    badge: "certified_coach",
  },
  coaching_case_studies: {
    label: "Anonymised coaching case studies",
    badge: "german_market_expert",
  },
  sworn_translator_appointment: {
    label: "Court appointment (Bestallungsurkunde) and official stamp",
    badge: "sworn_translator",
  },
  translation_degree: {
    label: "Translation or linguistics degree",
    badge: "certified_translator",
  },
  recruitment_license: {
    label: "Commercial recruitment licence",
    badge: "licensed_agency",
  },
  recruitment_track_record: {
    label: "Anonymised placement track record",
    badge: "certified_recruiter",
  },
  visa_legal_license: {
    label: "Legal licence or business registration for immigration advice",
    badge: "licensed_consultant",
  },
  visa_success_documents: {
    label: "Anonymised visa-granted documents",
    badge: "certified_consultant",
  },
  recognition_cases: {
    label: "Defizitbescheid or Approbation case evidence",
    badge: "recognition_expert",
  },
  recognition_business_registration: {
    label: "Business registration for recognition consulting",
    badge: "recognition_expert",
  },
  relocation_residency_proof: {
    label: "Proof of residence in Germany",
    badge: "local_relocation_expert",
  },
  relocation_experience: {
    label: "Documented local relocation experience",
    badge: "local_relocation_expert",
  },
  admission_placements: {
    label: "Documented university admission placements",
    badge: "admission_expert",
  },
  admission_language_proof: {
    label: "C1 or TestDaF language certificate",
    badge: "admission_expert",
  },
};

export const QUALITY_GATES = {
  "german-language": {
    categoryId: 3,
    credentials: [
      "teaching_certificate",
      "examiner_certification",
      "germanistics_degree",
      "exam_center_accreditation",
    ],
    label: "German language teaching credential",
  },
  "career-coaching": {
    categoryId: 1,
    credentials: ["coaching_credentials", "coaching_case_studies"],
    label: "Coaching credential or documented case studies",
  },
  "translation-services": {
    categoryId: 4,
    credentials: ["sworn_translator_appointment", "translation_degree"],
    label: "Sworn translator appointment or translation degree",
  },
  "recruitment-services": {
    categoryId: 6,
    credentials: ["recruitment_license", "recruitment_track_record"],
    label: "Recruitment licence or placement track record",
  },
  "visa-immigration": {
    categoryId: 5,
    credentials: ["visa_legal_license", "visa_success_documents"],
    label: "Legal licence or anonymised visa success documents",
  },
  "certificate-recognition": {
    categoryId: 2,
    credentials: ["recognition_cases", "recognition_business_registration"],
    label: "Recognition case evidence or business registration",
  },
  "relocation-services": {
    categoryId: 7,
    credentials: ["relocation_residency_proof", "relocation_experience"],
    label: "Proof of residence or documented relocation experience",
  },
  "university-student-services": {
    categoryId: 8,
    credentials: ["admission_placements", "admission_language_proof"],
    label: "Admission placements or language certificate",
  },
};

export const CATEGORY_ID_TO_GATE = Object.fromEntries(
  Object.entries(QUALITY_GATES).map(([key, gate]) => [
    String(gate.categoryId),
    { key, ...gate },
  ]),
);

export const PERFORMANCE_BADGES = {
  top_rated: {
    name: "Top Rated",
    description: "Top 10% of the category, 4.5+ rating and 95% on-time delivery.",
    validityDays: 30,
  },
  rising_star: {
    name: "Rising Star",
    description: "Joined within 6 months, 4.5+ rating and no provider cancellations.",
    validityDays: 90,
  },
  lightning_responder: {
    name: "Lightning Responder",
    description: "95% of first replies within 2 hours.",
    validityDays: 90,
  },
  trusted_expert: {
    name: "Trusted Expert",
    description: "99% completion rate over the last 6 months.",
    validityDays: 90,
  },
};

export function gateForCategoryId(categoryId) {
  return CATEGORY_ID_TO_GATE[String(categoryId)] || null;
}

export function gateForCategoryTitle(title) {
  return QUALITY_GATES[String(title || "")] || null;
}

export function credentialFor(key) {
  return CREDENTIALS[String(key || "")] || null;
}

export default QUALITY_GATES;
