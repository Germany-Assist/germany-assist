const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const EVIDENCE_KINDS = new Set([
  "adr",
  "changelog",
  "commit",
  "session",
  "doc",
  "test",
  "incident",
  "policy",
]);
const LESSON_KINDS = new Set(["change", "adr"]);
const LESSON_STATUSES = new Set(["captured", "linked", "dismissed"]);
const SEVERITIES = new Set(["error", "warning"]);

const isNonEmptyString = (value) =>
  typeof value === "string" && value.trim().length > 0;

export function validateKnowledge({
  knowledge,
  checkIds,
  changelogEntries = [],
}) {
  const problems = [];
  const add = (message) => problems.push(message);
  const knownChecks = new Set(checkIds);
  const usedChecks = new Set();

  /* ------------------------------- standards ------------------------------ */
  const standards = knowledge.standards?.standards;
  if (knowledge.standards?.schemaVersion !== 1) {
    add("standards.json: schemaVersion must be 1");
  }
  if (!Array.isArray(standards) || standards.length === 0) {
    add("standards.json: standards must be a non-empty array");
  } else {
    const seen = new Set();
    const changelogIds = new Set(changelogEntries.map((entry) => entry.id));
    standards.forEach((standard, index) => {
      const where = `standards[${index}]${standard?.id ? ` (${standard.id})` : ""}`;
      if (!standard || typeof standard !== "object" || Array.isArray(standard)) {
        add(`${where}: must be an object`);
        return;
      }
      if (!isNonEmptyString(standard.id) || !ID_PATTERN.test(standard.id)) {
        add(`${where}: id must be non-empty kebab-case`);
      } else {
        if (seen.has(standard.id)) add(`${where}: duplicate standard id`);
        seen.add(standard.id);
      }
      if (!isNonEmptyString(standard.title)) add(`${where}: title is required`);
      if (!isNonEmptyString(standard.category)) add(`${where}: category is required`);
      if (!isNonEmptyString(standard.statement)) {
        add(`${where}: statement is required`);
      }
      if (!isNonEmptyString(standard.rationale)) {
        add(`${where}: rationale is required`);
      }
      if (standard.severity !== undefined && !SEVERITIES.has(standard.severity)) {
        add(`${where}: severity must be error or warning`);
      }
      if (standard.status !== undefined && standard.status !== "active") {
        add(`${where}: only active standards can ship`);
      }
      if (!isNonEmptyString(standard.since) || !DATE_PATTERN.test(standard.since)) {
        add(`${where}: since must be YYYY-MM-DD`);
      }

      const enforcement = standard.enforcement;
      if (!enforcement || typeof enforcement !== "object") {
        add(`${where}: enforcement is required`);
      } else if (enforcement.type === "automated") {
        if (!isNonEmptyString(enforcement.check)) {
          add(`${where}: automated enforcement needs a check id`);
        } else if (!knownChecks.has(enforcement.check)) {
          add(
            `${where}: unknown automated check "${enforcement.check}" (add it to scripts/evals/checks/)`,
          );
        } else {
          usedChecks.add(enforcement.check);
        }
      } else if (enforcement.type === "manual") {
        if (!isNonEmptyString(enforcement.guidance)) {
          add(`${where}: manual enforcement needs guidance`);
        }
      } else {
        add(`${where}: enforcement.type must be automated or manual`);
      }

      if (!Array.isArray(standard.evidence) || standard.evidence.length === 0) {
        add(`${where}: evidence must be a non-empty array`);
      } else {
        standard.evidence.forEach((item, evidenceIndex) => {
          const ewhere = `${where}.evidence[${evidenceIndex}]`;
          if (!item || typeof item !== "object") {
            add(`${ewhere}: must be an object`);
            return;
          }
          if (!EVIDENCE_KINDS.has(item.kind)) {
            add(`${ewhere}: unknown kind "${item.kind}"`);
          }
          if (!isNonEmptyString(item.ref)) {
            add(`${ewhere}: ref is required`);
          } else if (item.kind === "changelog" && !changelogIds.has(item.ref)) {
            add(`${ewhere}: unknown changelog entry "${item.ref}"`);
          } else if (item.kind === "commit" && !/^[0-9a-f]{7,40}$/.test(item.ref)) {
            add(`${ewhere}: commit ref must be 7-40 lowercase hex characters`);
          }
          if (item.date !== undefined && !DATE_PATTERN.test(String(item.date))) {
            add(`${ewhere}: date must be YYYY-MM-DD`);
          }
        });
      }
    });
  }

  const allChecksUsed = [...knownChecks].every((id) => usedChecks.has(id));
  if (!allChecksUsed) {
    const unused = [...knownChecks].filter((id) => !usedChecks.has(id));
    add(`Unused automated checks (not mapped to any active standard): ${unused.join(", ")}`);
  }

  /* -------------------------------- lessons ------------------------------- */
  const lessons = knowledge.lessons?.lessons;
  if (knowledge.lessons?.schemaVersion !== 1) {
    add("lessons.json: schemaVersion must be 1");
  }
  if (!Array.isArray(lessons)) {
    add("lessons.json: lessons must be an array");
  } else {
    const seen = new Set();
    const standardIds = new Set(
      (Array.isArray(standards) ? standards : []).map((standard) => standard?.id),
    );
    lessons.forEach((lesson, index) => {
      const where = `lessons[${index}]${lesson?.id ? ` (${lesson.id})` : ""}`;
      if (!lesson || typeof lesson !== "object" || Array.isArray(lesson)) {
        add(`${where}: must be an object`);
        return;
      }
      if (!isNonEmptyString(lesson.id)) add(`${where}: id is required`);
      else if (seen.has(lesson.id)) add(`${where}: duplicate lesson id`);
      else seen.add(lesson.id);
      if (!LESSON_KINDS.has(lesson.kind)) {
        add(`${where}: kind must be change or adr`);
      }
      if (!isNonEmptyString(lesson.category)) add(`${where}: category is required`);
      if (!isNonEmptyString(lesson.statement)) add(`${where}: statement is required`);
      if (!LESSON_STATUSES.has(lesson.status)) {
        add(`${where}: status must be captured, linked or dismissed`);
      }
      if (typeof lesson.gated !== "boolean") {
        add(`${where}: gated must be a boolean`);
      }
      if (!Array.isArray(lesson.sources) || lesson.sources.length === 0) {
        add(`${where}: sources must be a non-empty array`);
      } else {
        lesson.sources.forEach((source, sourceIndex) => {
          if (!source || typeof source !== "object" || !isNonEmptyString(source.ref)) {
            add(`${where}.sources[${sourceIndex}]: ref is required`);
          } else if (
            source.kind !== "changelog" &&
            source.kind !== "local-adr"
          ) {
            add(`${where}.sources[${sourceIndex}]: unknown kind "${source.kind}"`);
          }
        });
      }
      if (lesson.status === "linked") {
        if (!isNonEmptyString(lesson.standard)) {
          add(`${where}: linked lessons need a standard id`);
        } else if (!standardIds.has(lesson.standard)) {
          add(`${where}: linked standard "${lesson.standard}" does not exist`);
        }
      }
      if (lesson.status === "dismissed" && !isNonEmptyString(lesson.reason)) {
        add(`${where}: dismissed lessons need a reason`);
      }
    });
  }

  /* ---------------------------- session notes ----------------------------- */
  const notes = knowledge.sessionNotes?.sessions;
  if (knowledge.sessionNotes?.schemaVersion !== 1) {
    add("session-notes.json: schemaVersion must be 1");
  }
  if (!Array.isArray(notes)) {
    add("session-notes.json: sessions must be an array");
  } else {
    const seen = new Set();
    notes.forEach((note, index) => {
      const where = `sessions[${index}]`;
      if (!note || typeof note !== "object") {
        add(`${where}: must be an object`);
        return;
      }
      if (!isNonEmptyString(note.id)) add(`${where}: id is required`);
      else if (seen.has(note.id)) add(`${where}: duplicate session id`);
      else seen.add(note.id);
      if (!isNonEmptyString(note.fingerprint)) add(`${where}: fingerprint is required`);
      if (!isNonEmptyString(note.topic)) add(`${where}: topic is required`);
      if (!Array.isArray(note.categories)) add(`${where}: categories must be an array`);
      if (!Array.isArray(note.requirements)) {
        add(`${where}: requirements must be an array`);
      }
    });
  }

  /* -------------------------------- sources ------------------------------- */
  const sources = knowledge.sources;
  if (!sources) {
    add("sources.json: missing (run npm run eval:evolve)");
  } else {
    if (sources.schemaVersion !== 1) add("sources.json: schemaVersion must be 1");
    if (!sources.baseline || typeof sources.baseline !== "object") {
      add("sources.json: baseline is required");
    } else {
      if (!Array.isArray(sources.baseline.changelogIds)) {
        add("sources.json: baseline.changelogIds must be an array");
      }
      if (!Array.isArray(sources.baseline.adrRefs)) {
        add("sources.json: baseline.adrRefs must be an array");
      }
    }
    if (!sources.changelog || typeof sources.changelog !== "object") {
      add("sources.json: changelog index is required");
    } else {
      for (const entry of changelogEntries) {
        if (!sources.changelog[entry.id]) {
          add(`sources.json: changelog entry "${entry.id}" is not indexed`);
        }
      }
    }
    if (!sources.adrs || typeof sources.adrs !== "object") {
      add("sources.json: adrs index is required");
    }
  }

  return { problems };
}
