/**
 * Country rules for the six countries the relocation plans focus on.
 *
 * - Egypt (EG), Syria (SY), Morocco (MA), Tunisia (TN), Algeria (DZ) and
 *   Lebanon (LB) are the only supported countries. `buildPath()` rejects
 *   every other country code.
 * - `aps` is set only for countries with an Akademische Prüfstelle; none of
 *   the focus countries currently uses APS.
 * - `authentication` follows the HCCH Apostille status table and Germany's
 *   objections: all six countries use consular legalisation. Egypt, Syria and
 *   Lebanon are not Contracting Parties; Morocco, Tunisia and Algeria are
 *   Contracting Parties, but Germany objected to their accession under
 *   Article 12(2), so the Convention does not apply between them and Germany.
 * - Never guess that a country issues apostilles; check the HCCH status table
 *   and the German mission responsible for the country.
 */

const LEGALISATION = "legalisation";

export const COUNTRIES = {
  EG: {
    label: "Egypt",
    authentication: LEGALISATION,
    sourceId: "missionEgypt",
    note: "Egypt is not a Contracting Party to the HCCH Apostille Convention, so Egyptian public documents generally need consular legalisation by the German Embassy in Cairo. The usual route is pre-authentication by the Egyptian Ministry of Foreign Affairs, a German translation by a translator recognised by the embassy (or by a translator sworn in Germany), and then legalisation by the embassy. Confirm the exact document list, translation requirements and appointment route with the receiving authority and the German Embassy in Cairo before paying for translations or legalisation.",
  },
  SY: {
    label: "Syria",
    authentication: LEGALISATION,
    sourceId: "missionSyria",
    note: "Syria is not a party to the Apostille Convention, so Syrian public documents generally need consular legalisation rather than an apostille. The German Embassy Beirut currently legalises only certain Syrian civil-status documents and requires pre-certification by the Syrian Ministry of Foreign Affairs and a German translation; university diplomas and other certificates are not legalised there. Confirm the exact document list with the receiving authority and the German mission before paying for translations or legalisation.",
  },
  MA: {
    label: "Morocco",
    authentication: LEGALISATION,
    sourceId: "missionMorocco",
    note: "Germany objected to Morocco's accession to the Apostille Convention, so a Moroccan apostille does not replace legalisation for German authorities. Moroccan documents usually need prior certification by Moroccan authorities and then consular legalisation by the German Embassy in Rabat; some simple certificates are not legalised. Confirm the exact document list and translation requirements with the receiving authority and the German mission.",
  },
  TN: {
    label: "Tunisia",
    authentication: LEGALISATION,
    sourceId: "missionTunisia",
    note: "Tunisia is a party to the Apostille Convention, but Germany objected to its accession, so the Convention does not apply between Germany and Tunisia. Tunisian public documents for use in Germany generally need to be legalised by the German Embassy in Tunis, usually after prior authentication by the responsible Tunisian authorities. Confirm the exact document list, whether legalisation is required for your purpose, and any translation requirements with the German authority receiving your documents.",
  },
  DZ: {
    label: "Algeria",
    authentication: LEGALISATION,
    sourceId: "missionAlgeria",
    note: "Germany has objected to Algeria's accession to the Apostille Convention, so the Convention does not apply between the two countries; plan for consular legalisation rather than an apostille. Algerian civil-status documents must generally be pre-certified by the Algerian Foreign Ministry and then legalised by the German Embassy in Algiers as complete French-language civil-registry copies; the embassy does not legalise Algerian school or university certificates or translations. Confirm the exact document list with the receiving German authority and the embassy before ordering translations or making payments.",
  },
  LB: {
    label: "Lebanon",
    authentication: LEGALISATION,
    sourceId: "missionLebanon",
    note: "Lebanon is not a party to the Apostille Convention, so documents from Lebanon generally need consular legalisation by the German Embassy in Beirut rather than an apostille. Many documents must first be certified by the responsible Lebanese authority and the Ministry of Foreign Affairs, and a German translation is usually also required. Confirm with the receiving German authority or the embassy exactly which documents and translations are needed.",
  },
};

export const normalizeCountryCode = (code) => {
  const value = String(code || "").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(value) ? value : "ZZ";
};

export const getCountry = (code) => {
  const normalized = normalizeCountryCode(code);
  const known = COUNTRIES[normalized];
  return known ? { code: normalized, ...known } : null;
};

export const getCountryLabel = (code, options = {}) => {
  const normalized = normalizeCountryCode(code);
  const { t, language = "en" } =
    typeof options === "function" ? { t: options } : options;
  if (normalized === "ZZ") {
    return typeof t === "function"
      ? t("service.paths.country.unknownLabel", "your country")
      : normalized;
  }
  const known = COUNTRIES[normalized]?.label;
  if (typeof t === "function" && COUNTRIES[normalized]) {
    return t(`service.paths.country.${normalized}.label`, known);
  }
  if (known && language === "en") return known;
  try {
    return (
      new Intl.DisplayNames([language], { type: "region" }).of(normalized) ||
      known ||
      normalized
    );
  } catch {
    return known || normalized;
  }
};

/**
 * Dative form for phrases such as "from {country}" (German needs "aus Syrien"
 * / "aus dem Libanon"). Falls back to the plain label elsewhere.
 */
export const getCountryDativeLabel = (code, options = {}) => {
  const normalized = normalizeCountryCode(code);
  const { t, language = "en" } =
    typeof options === "function" ? { t: options } : options;
  if (normalized === "ZZ") {
    return typeof t === "function"
      ? t("service.paths.country.unknownDative", "your country")
      : normalized;
  }
  const base = countryKeyBase(normalized);
  if (typeof t === "function" && COUNTRIES[normalized]) {
    return t(
      `${base}.labelDative`,
      getCountryLabel(normalized, { t, language }),
    );
  }
  return getCountryLabel(normalized, { t, language });
};

/**
 * The translation key base for a country. Known countries use their ISO code;
 * everything else shares the generic default note.
 */
export const countryKeyBase = (code) => {
  const normalized = normalizeCountryCode(code);
  return COUNTRIES[normalized]
    ? `service.paths.country.${normalized}`
    : "service.paths.country.default";
};

/**
 * Returns a copy of the country rule with the authentication note translated.
 * Country labels are resolved through getCountryLabel at render time.
 */
export const localizeCountry = (country, t) => {
  if (!country || typeof t !== "function") return country;
  const base = countryKeyBase(country.code);
  return {
    ...country,
    ...(country.label ? { label: t(`${base}.label`, country.label) } : {}),
    ...(country.note ? { note: t(`${base}.note`, country.note) } : {}),
    ...(country.aps
      ? { aps: { ...country.aps, note: t(`${base}.note`, country.aps.note) } }
      : {}),
  };
};

export const COUNTRY_CODES = Object.freeze(Object.keys(COUNTRIES));
