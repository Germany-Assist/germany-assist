import test from "node:test";
import assert from "node:assert/strict";

import {
  COUNTRIES,
  COUNTRY_CODES,
  getCountry,
} from "../src/features/paths/data/countries.js";
import {
  PROFESSIONS,
  PROFESSION_IDS,
  getProfession,
} from "../src/features/paths/data/professions.js";
import { GOAL_IDS } from "../src/features/paths/data/goals.js";
import { SOURCES, SOURCE_IDS } from "../src/features/paths/data/sources.js";
import {
  CLAIMS,
  CLAIM_IDS,
  resolveClaim,
} from "../src/features/paths/data/claims.js";
import {
  buildPath,
  validatePath,
  tryBuildPath,
  PathBuildError,
} from "../src/features/paths/pathEngine.js";
import {
  computeXp,
  computeLevel,
  computeBadges,
  computeStreak,
} from "../src/features/paths/gamification.js";
import en from "../src/i18n/locales/en/index.js";
import de from "../src/i18n/locales/de/index.js";
import ar from "../src/i18n/locales/ar/index.js";

const LOCALES = { en, de, ar };

// The relocation plans intentionally focus on these six countries.
const FOCUS_COUNTRIES = ["EG", "SY", "MA", "TN", "DZ", "LB"];

// Verified against the HCCH Apostille Convention status table (30-VI-2026)
// and Germany's objections: all six focus countries require consular
// legalisation. Egypt, Syria and Lebanon are not Contracting Parties; Morocco,
// Tunisia and Algeria are Contracting Parties, but Germany objected to their
// accession, so the Convention does not apply between them and Germany.
const EXPECTED_AUTHENTICATION = {
  EG: "legalisation",
  SY: "legalisation",
  MA: "legalisation",
  TN: "legalisation",
  DZ: "legalisation",
  LB: "legalisation",
};

const AUTH_STEP_BY_TYPE = {
  apostille: "apostille-documents",
  legalisation: "legalise-documents",
  check: "check-document-authentication",
};

const makeT = (messages) => (key, fallbackOrParams, maybeParams) => {
  let fallback = fallbackOrParams;
  let params = maybeParams;
  if (
    fallbackOrParams &&
    typeof fallbackOrParams === "object" &&
    !Array.isArray(fallbackOrParams)
  ) {
    params = fallbackOrParams;
    fallback = undefined;
  }
  const text = messages[key] ?? fallback ?? key;
  if (!params || typeof params !== "object") return text;
  return String(text).replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name) =>
    params[name] === undefined ? match : String(params[name]),
  );
};

const tByLanguage = Object.fromEntries(
  Object.entries(LOCALES).map(([code, messages]) => [code, makeT(messages)]),
);

test("relocation plans are restricted to the six focus countries", () => {
  assert.deepEqual([...COUNTRY_CODES].sort(), [...FOCUS_COUNTRIES].sort());
  assert.equal(COUNTRY_CODES.length, 6);

  for (const code of FOCUS_COUNTRIES) {
    const country = COUNTRIES[code];
    assert.ok(country, `${code} should be defined`);
    assert.equal(country.authentication, EXPECTED_AUTHENTICATION[code], code);
    assert.equal(country.aps, undefined, `${code} must not have an APS rule`);
    assert.ok(country.label, `${code} needs a label`);
    assert.ok(country.note && country.note.length > 40, `${code} needs a note`);
    assert.ok(
      country.sourceId && SOURCES[country.sourceId],
      `${code} needs a verified mission source`,
    );
  }

  assert.deepEqual(Object.keys(COUNTRIES).sort(), [...FOCUS_COUNTRIES].sort());
});

test("country notes and labels exist in English, German and Arabic", () => {
  for (const code of FOCUS_COUNTRIES) {
    for (const [language, messages] of Object.entries(LOCALES)) {
      for (const suffix of ["label", "labelDative", "note"]) {
        const key = `service.paths.country.${code}.${suffix}`;
        assert.ok(
          typeof messages[key] === "string" && messages[key].trim().length > 0,
          `${language} is missing ${key}`,
        );
      }
      if (language === "en") {
        assert.equal(
          messages[`service.paths.country.${code}.label`],
          COUNTRIES[code].label,
          `en label for ${code} should match the data label`,
        );
      }
    }
  }

  const germanDative = {
    EG: "Ägypten",
    SY: "Syrien",
    MA: "Marokko",
    TN: "Tunesien",
    DZ: "Algerien",
    LB: "dem Libanon",
  };
  for (const code of FOCUS_COUNTRIES) {
    assert.equal(
      LOCALES.de[`service.paths.country.${code}.labelDative`],
      germanDative[code],
      `de dative label for ${code}`,
    );
    for (const [language, messages] of Object.entries(LOCALES)) {
      const sourceId = COUNTRIES[code].sourceId;
      const key = `service.paths.source.${sourceId}.label`;
      assert.ok(
        typeof messages[key] === "string" && messages[key].trim().length > 0,
        `${language} is missing ${key}`,
      );
    }
  }
  for (const [language, messages] of Object.entries(LOCALES)) {
    assert.ok(
      messages["service.paths.source.aaApostilleConvention.label"],
      `${language} is missing the Federal Foreign Office objection source label`,
    );
  }

  for (const staleCode of ["IN", "CN", "VN", "PH", "TR", "BR", "NG", "PK"]) {
    for (const [language, messages] of Object.entries(LOCALES)) {
      assert.equal(
        messages[`service.paths.country.${staleCode}.label`],
        undefined,
        `${language} still ships stale country ${staleCode}`,
      );
    }
  }
});

test("unsupported countries do not build relocation plans", () => {
  assert.equal(getCountry("IN"), null);
  assert.equal(getCountry("ZZ"), null);
  assert.equal(getCountry(""), null);
  assert.throws(
    () => buildPath({ professionId: "software-engineer", countryCode: "IN" }),
    PathBuildError,
  );
  assert.equal(
    tryBuildPath({ professionId: "software-engineer", countryCode: "PH" }).path,
    null,
  );
  for (const key of ["constructor", "__proto__", "toString", "hasOwnProperty"]) {
    assert.equal(getProfession(key), null, key);
    assert.equal(
      tryBuildPath({ professionId: key, countryCode: "EG" }).path,
      null,
      key,
    );
    const goalFallback = buildPath({
      professionId: "software-engineer",
      countryCode: "EG",
      goal: key,
    });
    assert.equal(goalFallback.goal.id, "work", key);
  }
});

test("every profession x focus country x goal builds a valid path", () => {
  for (const professionId of PROFESSION_IDS) {
    for (const countryCode of FOCUS_COUNTRIES) {
      for (const goal of GOAL_IDS) {
        const path = buildPath({ professionId, countryCode, goal });
        const label = `${professionId}/${countryCode}/${goal}`;
        assert.deepEqual(validatePath(path), [], label);
        assert.equal(path.id, `${professionId}-${countryCode}-${goal}`);
        assert.equal(path.country.code, countryCode);
        assert.equal(path.country.label, COUNTRIES[countryCode].label);
        assert.equal(path.goal.id, goal);
        assert.ok(path.steps.length >= 9, `${label} has too few steps`);
        assert.ok(path.totalXp > 0, `${label} needs XP`);

        const authStepId =
          AUTH_STEP_BY_TYPE[EXPECTED_AUTHENTICATION[countryCode]];
        const authStep = path.steps.find((step) => step.id === authStepId);
        assert.ok(authStep, `${label} is missing ${authStepId}`);
        assert.ok(
          authStep.sourceIds.includes(COUNTRIES[countryCode].sourceId),
          `${label} should cite its German mission source`,
        );
        assert.ok(
          authStep.sourceIds.includes("hcchApostille"),
          `${label} should cite the HCCH status table`,
        );
        assert.ok(
          !path.steps.some((step) => step.id === "aps-certificate"),
          `${label} must not ask for an APS certificate`,
        );

        const universal = [
          "quick-check",
          "recognition",
          "language-exam",
          "arrival-prep",
          "anmeldung",
          "residence-permit",
          "admin-setup",
          "start-life",
        ];
        const ids = new Set(path.steps.map((step) => step.id));
        for (const stepId of universal) {
          assert.ok(ids.has(stepId), `${label} is missing universal step ${stepId}`);
        }
        assert.equal(new Set(path.steps.map((step) => step.id)).size, path.steps.length);
      }
    }
  }
});

test("each goal contributes the right application steps", () => {
  const base = { professionId: "software-engineer", countryCode: "EG" };

  const work = buildPath({ ...base, goal: "work" });
  assert.ok(work.steps.some((step) => step.id === "job-offer"));
  assert.ok(work.steps.some((step) => step.id === "apply-visa"));
  const workVisa = work.steps.find((step) => step.id === "apply-visa");
  assert.match(workVisa.title, /Blue Card|skilled worker visa/i);
  assert.ok(workVisa.claimIds.includes("blueCardSalary"));

  const jobseeker = buildPath({ ...base, goal: "jobseeker" });
  assert.ok(jobseeker.steps.some((step) => step.id === "chancenkarte-check"));
  assert.ok(jobseeker.steps.some((step) => step.id === "chancenkarte-funds"));
  assert.ok(jobseeker.steps.some((step) => step.id === "apply-visa"));
  assert.ok(
    jobseeker.claims.some((claim) => claim.id === "chancenkartePoints"),
  );

  const study = buildPath({ ...base, goal: "study" });
  assert.ok(study.steps.some((step) => step.id === "university-admission"));
  assert.ok(study.steps.some((step) => step.id === "proof-of-funds"));
  assert.ok(study.steps.some((step) => step.id === "apply-visa"));

  const vocational = buildPath({ ...base, goal: "vocational" });
  assert.ok(vocational.steps.some((step) => step.id === "training-place"));
  assert.ok(vocational.steps.some((step) => step.id === "apply-visa"));
});

test("localized paths build cleanly in every language for the full matrix", () => {
  const banned = [/guarantee/i, /instant approval/i, /100\s?%/, /€\s?\d/];

  for (const countryCode of FOCUS_COUNTRIES) {
    for (const [language, t] of Object.entries(tByLanguage)) {
      const messages = LOCALES[language];
      const note = messages[`service.paths.country.${countryCode}.note`];
      for (const professionId of PROFESSION_IDS) {
        for (const goal of GOAL_IDS) {
          const path = buildPath({
            professionId,
            countryCode,
            goal,
            t,
            language,
          });
          const label = `${language}/${professionId}/${countryCode}/${goal}`;
          assert.deepEqual(validatePath(path), [], label);
          assert.ok(path.title.length > 0, label);
          assert.ok(!path.title.includes("{"), `${label} has an unresolved placeholder`);
          assert.ok(!path.title.includes("service.paths."), `${label} leaked a key`);
          assert.ok(!path.summary.includes("service.paths."), `${label} leaked a key`);
          assert.equal(
            path.country.label,
            messages[`service.paths.country.${countryCode}.label`],
            label,
          );

          const legalise = path.steps.find(
            (step) => step.id === "legalise-documents",
          );
          assert.ok(legalise, `${label} is missing legalise-documents`);
          assert.ok(
            legalise.body.startsWith(note),
            `${label} should include the localized country note`,
          );
          assert.ok(
            !legalise.body.includes("service.paths.step."),
            `${label} leaked a key`,
          );

          for (const step of path.steps) {
            const copy = `${step.title} ${step.body}`;
            assert.ok(
              !copy.includes("service.paths."),
              `${label}/${step.id} leaked a key`,
            );
            assert.ok(
              !copy.includes("{note}"),
              `${label}/${step.id} left an unresolved note token`,
            );
            for (const pattern of banned) {
              assert.ok(
                !pattern.test(copy),
                `${label}/${step.id} contains banned copy (${pattern})`,
              );
            }
          }
        }
      }
    }
  }
});

test("profession rules stay honest about regulated professions", () => {
  for (const profession of PROFESSIONS) {
    assert.ok(profession.id && profession.label && profession.summary);
    assert.ok(["required", "recommended", "optional", "check"].includes(profession.recognition));
    assert.ok(Array.isArray(profession.keyDocuments));
    assert.ok(profession.keyDocuments.length > 0);

    const path = buildPath({
      professionId: profession.id,
      countryCode: "EG",
      goal: "work",
    });
    const recognition = path.steps.find((step) => step.id === "recognition");
    assert.ok(recognition, profession.id);
    if (profession.recognition === "required") {
      assert.equal(recognition.optional, false, profession.id);
      assert.equal(recognition.xp, 90, profession.id);
    } else {
      assert.equal(recognition.optional, true, profession.id);
    }
  }
});

test("official sources and volatile claims carry complete metadata", () => {
  for (const id of SOURCE_IDS) {
    const source = SOURCES[id];
    assert.ok(source.label && source.publisher, id);
    assert.match(source.url, /^https:\/\//, id);
    assert.ok(!Number.isNaN(Date.parse(source.verifiedOn)), id);
  }

  for (const id of CLAIM_IDS) {
    const claim = CLAIMS[id];
    assert.ok(claim.label && claim.fallback, id);
    assert.ok(claim.sourceId && SOURCES[claim.sourceId], id);
    assert.ok(claim.effectiveFrom, id);
    assert.ok(!Number.isNaN(Date.parse(claim.effectiveFrom)), id);
    if (claim.effectiveTo !== null) {
      assert.ok(!Number.isNaN(Date.parse(claim.effectiveTo)), id);
    }
    assert.ok(!Number.isNaN(Date.parse(claim.verifiedOn)), id);
  }

  const expired = resolveClaim("blueCardSalary", new Date("2027-01-01"));
  assert.equal(expired.stale, true);
  assert.equal(expired.value, CLAIMS.blueCardSalary.fallback);
});

test("every source on a built path resolves and claims stay inside windows", () => {
  for (const countryCode of FOCUS_COUNTRIES) {
    for (const goal of GOAL_IDS) {
      const path = buildPath({
        professionId: "nurse",
        countryCode,
        goal,
        now: new Date("2026-12-16"),
      });
      for (const source of path.sources) {
        assert.ok(SOURCES[source.id], `${countryCode}/${goal}: ${source.id}`);
        assert.equal(source.stale, undefined);
      }
      for (const claim of path.claims) {
        assert.equal(claim.stale, false, `${countryCode}/${goal}/${claim.id}`);
      }
    }
  }
});

test("gamification never double-awards XP and derives levels and badges", () => {
  const path = buildPath({
    professionId: "software-engineer",
    countryCode: "EG",
    goal: "work",
  });
  const first = path.steps[0];
  const progress = { completed: { [first.id]: "2026-12-15T10:00:00.000Z" } };

  assert.equal(computeXp(path, progress), first.xp);
  assert.equal(computeXp(path, progress), first.xp);

  let previousLevel = -1;
  for (const ratio of [0, 0.2, 0.45, 0.7, 1]) {
    const level = computeLevel(Math.ceil(path.totalXp * ratio), path.totalXp);
    assert.ok(level.index >= previousLevel);
    previousLevel = level.index;
  }
  assert.equal(computeLevel(path.totalXp, path.totalXp).key, "local");

  const badges = computeBadges(path, { completed: { [first.id]: "x" } });
  assert.equal(badges.find((badge) => badge.id === "first-move").earned, true);
  assert.equal(badges.find((badge) => badge.id === "settled").earned, false);

  const streak = computeStreak(
    {
      completed: {
        a: "2026-12-16T09:00:00.000Z",
        b: "2026-12-15T09:00:00.000Z",
        c: "2026-12-13T09:00:00.000Z",
      },
    },
    new Date("2026-12-16T12:00:00.000Z"),
  );
  assert.equal(streak, 2);
});

test("legacy country rules and APS sources are removed", () => {
  for (const staleSource of ["apsIndia", "apsChina", "apsVietnam"]) {
    assert.equal(SOURCES[staleSource], undefined, staleSource);
    for (const [language, messages] of Object.entries(LOCALES)) {
      assert.equal(
        messages[`service.paths.source.${staleSource}.label`],
        undefined,
        `${language} still ships ${staleSource}`,
      );
    }
  }
  for (const code of ["IN", "CN", "VN", "PH", "TR", "BR", "NG", "PK"]) {
    assert.equal(COUNTRIES[code], undefined, code);
  }
});
