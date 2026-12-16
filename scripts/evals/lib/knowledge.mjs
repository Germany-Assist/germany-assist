import fs from "node:fs";
import path from "node:path";
import {
  containsSensitive,
  sanitizeStatement,
  stableHash,
} from "./redact.mjs";
import { categorize, CATEGORIES } from "./extract.mjs";
import {
  sanitizeSessionNoteForStorage,
} from "./sessions.mjs";

export const KNOWLEDGE_DIR = "scripts/evals/knowledge";
export const KNOWLEDGE_PATHS = {
  standards: `${KNOWLEDGE_DIR}/standards.json`,
  lessons: `${KNOWLEDGE_DIR}/lessons.json`,
  sessions: `${KNOWLEDGE_DIR}/session-notes.json`,
  sources: `${KNOWLEDGE_DIR}/sources.json`,
  digest: `${KNOWLEDGE_DIR}/STANDARDS.md`,
};

export function readJson(filePath, fallback = null) {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

export function writeFileIfChanged(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  if (fs.existsSync(filePath)) {
    const current = fs.readFileSync(filePath, "utf8");
    if (current === content) return false;
  }
  fs.writeFileSync(filePath, content, "utf8");
  return true;
}

export function writeJsonIfChanged(filePath, value) {
  return writeFileIfChanged(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

export function pathsFor(repoRoot) {
  const resolve = (rel) => path.join(repoRoot, rel);
  return {
    standards: resolve(KNOWLEDGE_PATHS.standards),
    lessons: resolve(KNOWLEDGE_PATHS.lessons),
    sessions: resolve(KNOWLEDGE_PATHS.sessions),
    sources: resolve(KNOWLEDGE_PATHS.sources),
    digest: resolve(KNOWLEDGE_PATHS.digest),
  };
}

export function loadKnowledge(repoRoot) {
  const paths = pathsFor(repoRoot);
  return {
    standards: readJson(paths.standards, {
      schemaVersion: 1,
      updatedAt: null,
      standards: [],
    }),
    lessons: readJson(paths.lessons, {
      schemaVersion: 1,
      updatedAt: null,
      lessons: [],
    }),
    sessionNotes: readJson(paths.sessions, {
      schemaVersion: 1,
      updatedAt: null,
      sessions: [],
    }),
    sources: readJson(paths.sources, null),
    paths,
    existing: {
      standards: fs.existsSync(paths.standards),
      lessons: fs.existsSync(paths.lessons),
      sessions: fs.existsSync(paths.sessions),
      sources: fs.existsSync(paths.sources),
      digest: fs.existsSync(paths.digest),
    },
  };
}

export function changelogEntryHash(entry) {
  // `commit` is intentionally excluded: the changelog skill links the deployed
  // SHA after the first push without changing the release content.
  const content = {
    id: entry.id,
    date: entry.date,
    type: entry.type,
    title: entry.title,
    summary: entry.summary,
    highlights: entry.highlights,
    where: entry.where,
    actors: entry.actors,
    authors: entry.authors,
    sourceLinks: entry.sourceLinks,
  };
  return stableHash(JSON.stringify(content), 16);
}

export function readChangelogEntries(repoRoot) {
  const changelogPath = path.join(
    repoRoot,
    "server/src/modules/changelog/changelog.json",
  );
  const parsed = JSON.parse(fs.readFileSync(changelogPath, "utf8"));
  return Array.isArray(parsed?.entries) ? parsed.entries : [];
}

function lessonIdForChangelog(entry) {
  return `change-${entry.id}`;
}

function slug(value) {
  return String(value)
    .replace(/\.md$/i, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

function lessonIdForAdr(ref) {
  const relative = ref.replace(/^docs\/adr\//, "");
  return `adr-${slug(relative).slice(0, 90)}`;
}

function adrSourceRef(ref) {
  return ref.replace(/^docs\/adr\//, "");
}

function detailsFromChangelogEntry(entry) {
  const candidates = [entry.summary, ...(entry.highlights || [])];
  const details = [];
  for (const candidate of candidates.slice(0, 4)) {
    const statement = sanitizeStatement(candidate, { maxLength: 220 });
    if (!statement) continue;
    if (details.includes(statement)) continue;
    details.push(statement);
    if (details.length >= 3) break;
  }
  return details;
}

function makeChangeLesson(entry, { baseline }) {
  const title = sanitizeStatement(entry.title, { maxLength: 160 }) || entry.id;
  const details = detailsFromChangelogEntry(entry);
  const category = categorize(
    `${title} ${entry.summary || ""} ${(entry.highlights || []).join(" ")}`,
    "product",
  );
  return {
    id: lessonIdForChangelog(entry),
    kind: "change",
    category,
    statement: title,
    details,
    status: "captured",
    gated: !baseline && entry.type !== "maintenance",
    standard: null,
    reason: null,
    sources: [
      {
        kind: "changelog",
        ref: entry.id,
        date: entry.date || null,
      },
    ],
  };
}

function makeAdrLesson(adr, { baseline, ref }) {
  const statement = adr.isSecurity
    ? "Security records stay local and untracked"
    : `ADR: ${adr.title}`;
  return {
    id: lessonIdForAdr(ref),
    kind: "adr",
    category: adr.category || "product",
    statement: sanitizeStatement(statement, { maxLength: 160 }) || statement,
    details: adr.details || [],
    status: "captured",
    gated: !baseline,
    standard: null,
    reason: null,
    sources: [
      {
        kind: "local-adr",
        ref: adrSourceRef(ref),
        date: adr.date || null,
      },
    ],
  };
}

export function knowledgeToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/**
 * Merge live changelog, local ADRs and sessions into the tracked knowledge
 * base. Returns the next knowledge object plus an evolution report.
 */
export function evolveKnowledge({
  repoRoot,
  knowledge,
  changelogEntries,
  adrCollection,
  sessionCollection,
  today = knowledgeToday(),
}) {
  const firstRun = !knowledge.sources;
  const sources = knowledge.sources || {
    schemaVersion: 1,
    updatedAt: today,
    baseline: {
      initializedAt: today,
      changelogIds: [],
      adrRefs: [],
    },
    changelog: {},
    adrs: {},
  };
  sources.changelog ||= {};
  sources.adrs ||= {};
  sources.baseline ||= {
    initializedAt: today,
    changelogIds: [],
    adrRefs: [],
  };

  const lessonsById = new Map(
    (knowledge.lessons.lessons || []).map((lesson) => [lesson.id, lesson]),
  );
  const report = {
    firstRun,
    changelog: { added: [], updated: [], unchanged: 0 },
    adrs: { added: [], updated: [], removed: [], unchanged: 0 },
    sessions: {
      added: [],
      updated: [],
      unchanged: 0,
      skipped: sessionCollection.skipped,
      skippedUnrelated: sessionCollection.skippedUnrelated || 0,
    },
    lessons: { added: [], updated: [], total: 0 },
    warnings: [
      ...(adrCollection?.warnings || []),
      ...(sessionCollection?.warnings || []),
    ],
  };

  /* ------------------------------- changelog ------------------------------ */
  const liveChangelogIds = new Set();
  for (const entry of changelogEntries) {
    liveChangelogIds.add(entry.id);
    const hash = changelogEntryHash(entry);
    const previous = sources.changelog[entry.id];
    const isNew = !previous;
    const isChanged = Boolean(previous && previous.hash !== hash);
    let baseline = isNew
      ? firstRun
      : Boolean(previous?.baseline);

    if (isNew) {
      report.changelog.added.push(entry.id);
      if (firstRun) sources.baseline.changelogIds.push(entry.id);
    } else if (isChanged) {
      report.changelog.updated.push(entry.id);
      // Content edits after initialization need a fresh triage.
      if (!firstRun) baseline = false;
    } else {
      report.changelog.unchanged += 1;
    }

    sources.changelog[entry.id] = {
      date: entry.date || null,
      type: entry.type || null,
      hash,
      baseline,
    };

    const lessonId = lessonIdForChangelog(entry);
    const existingLesson = lessonsById.get(lessonId);
    if (!existingLesson || isChanged) {
      const lesson = makeChangeLesson(entry, { baseline });
      lessonsById.set(lessonId, lesson);
      if (!existingLesson) report.lessons.added.push(lessonId);
      else report.lessons.updated.push(lessonId);
    } else {
      // Keep triage state, refresh metadata/gating only when safe.
      existingLesson.gated = !baseline && entry.type !== "maintenance";
      existingLesson.sources = [
        { kind: "changelog", ref: entry.id, date: entry.date || null },
      ];
    }
  }

  for (const id of Object.keys(sources.changelog)) {
    if (!liveChangelogIds.has(id)) {
      delete sources.changelog[id];
      const lessonId = `change-${id}`;
      if (lessonsById.has(lessonId)) {
        lessonsById.delete(lessonId);
        report.lessons.updated.push(lessonId);
      }
    }
  }

  /* ---------------------------------- ADRs -------------------------------- */
  if (adrCollection?.available) {
    const liveRefs = new Set();
    for (const adr of adrCollection.adrs) {
      const ref = adr.ref;
      liveRefs.add(ref);
      const previous = sources.adrs[ref];
      const isNew = !previous;
      const isChanged = Boolean(previous && previous.sha !== adr.sha);
      let baseline = isNew ? firstRun : Boolean(previous?.baseline);
      if (isNew) {
        report.adrs.added.push(ref);
        if (firstRun) sources.baseline.adrRefs.push(ref);
      } else if (isChanged) {
        report.adrs.updated.push(ref);
        if (!firstRun) baseline = false;
      } else {
        report.adrs.unchanged += 1;
      }

      sources.adrs[ref] = {
        sha: adr.sha,
        title: adr.title,
        date: adr.date || null,
        category: adr.category || "product",
        baseline,
      };

      const lessonId = lessonIdForAdr(ref);
      const existingLesson = lessonsById.get(lessonId);
      if (!existingLesson || isChanged) {
        const lesson = makeAdrLesson(adr, { baseline, ref });
        lessonsById.set(lesson.id, lesson);
        if (!existingLesson) report.lessons.added.push(lesson.id);
        else report.lessons.updated.push(lesson.id);
      } else {
        existingLesson.gated = !baseline;
        existingLesson.sources = [
          {
            kind: "local-adr",
            ref: adrSourceRef(ref),
            date: adr.date || null,
          },
        ];
      }
    }

    for (const ref of Object.keys(sources.adrs)) {
      if (liveRefs.has(ref)) continue;
      delete sources.adrs[ref];
      report.adrs.removed.push(ref);
      const lessonId = lessonIdForAdr(ref);
      if (lessonsById.has(lessonId)) {
        lessonsById.delete(lessonId);
        report.lessons.updated.push(lessonId);
      }
    }
  }

  /* -------------------------------- sessions ------------------------------ */
  const sessionNotesById = new Map(
    (knowledge.sessionNotes.sessions || []).map((note) => [note.id, note]),
  );
  if (sessionCollection?.available) {
    for (const rawNote of sessionCollection.sessions) {
      const storageNote = sanitizeSessionNoteForStorage(rawNote);
      const existing = sessionNotesById.get(storageNote.id);
      if (!existing) {
        sessionNotesById.set(storageNote.id, storageNote);
        report.sessions.added.push(storageNote.id);
      } else if (existing.fingerprint !== storageNote.fingerprint) {
        sessionNotesById.set(storageNote.id, storageNote);
        report.sessions.updated.push(storageNote.id);
      } else {
        report.sessions.unchanged += 1;
      }
    }
  }

  const lessons = [...lessonsById.values()].sort((a, b) => {
    const kindOrder = { change: 0, adr: 1 };
    const ka = kindOrder[a.kind] ?? 2;
    const kb = kindOrder[b.kind] ?? 2;
    return ka - kb || a.id.localeCompare(b.id);
  });
  const sessions = [...sessionNotesById.values()].sort(
    (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id),
  );

  sources.schemaVersion = 1;
  sources.updatedAt = today;
  sources.baseline.changelogIds = [...new Set(sources.baseline.changelogIds)].sort();
  sources.baseline.adrRefs = [...new Set(sources.baseline.adrRefs)].sort();

  const nextKnowledge = {
    ...knowledge,
    standards: {
      ...knowledge.standards,
      updatedAt: knowledge.standards.updatedAt || today,
    },
    lessons: {
      schemaVersion: 1,
      updatedAt: today,
      lessons,
    },
    sessionNotes: {
      schemaVersion: 1,
      updatedAt: today,
      sessions,
    },
    sources,
  };
  report.lessons.total = lessons.length;
  return { knowledge: nextKnowledge, report };
}

export function writeKnowledge(repoRoot, knowledge, { writeSources = true } = {}) {
  const paths = pathsFor(repoRoot);
  let changed = false;
  changed = writeJsonIfChanged(paths.lessons, knowledge.lessons) || changed;
  changed = writeJsonIfChanged(paths.sessions, knowledge.sessionNotes) || changed;
  if (writeSources && knowledge.sources) {
    changed = writeJsonIfChanged(paths.sources, knowledge.sources) || changed;
  }
  if (knowledge.standards) {
    changed = writeJsonIfChanged(paths.standards, knowledge.standards) || changed;
  }
  const digest = renderStandardsMarkdown(knowledge);
  changed = writeFileIfChanged(paths.digest, digest) || changed;
  return changed;
}

export function saveLinkedLesson(repoRoot, knowledge, lessonId, standardId) {
  const lesson = knowledge.lessons.lessons.find((entry) => entry.id === lessonId);
  if (!lesson) {
    throw new Error(`Unknown lesson "${lessonId}".`);
  }
  const standard = knowledge.standards.standards.find(
    (entry) => entry.id === standardId,
  );
  if (!standard) {
    throw new Error(`Unknown standard "${standardId}".`);
  }
  lesson.status = "linked";
  lesson.standard = standardId;
  lesson.reason = null;
  const source = lesson.sources?.[0];
  if (source) {
    const kind = source.kind === "local-adr" ? "adr" : source.kind;
    const evidence = {
      kind,
      ref: source.ref,
      ...(source.date ? { date: source.date } : {}),
    };
    standard.evidence ||= [];
    if (
      !standard.evidence.some(
        (entry) => entry.kind === evidence.kind && entry.ref === evidence.ref,
      )
    ) {
      standard.evidence.push(evidence);
    }
  }
  knowledge.standards.updatedAt = knowledgeToday();
  writeKnowledge(repoRoot, knowledge);
  return { lesson, standard };
}

export function dismissLesson(repoRoot, knowledge, lessonId, reason) {
  const trimmed = String(reason || "").trim();
  if (!trimmed) throw new Error("A reason is required to dismiss a lesson.");
  const lesson = knowledge.lessons.lessons.find((entry) => entry.id === lessonId);
  if (!lesson) throw new Error(`Unknown lesson "${lessonId}".`);
  lesson.status = "dismissed";
  lesson.standard = null;
  lesson.reason = trimmed;
  writeKnowledge(repoRoot, knowledge);
  return lesson;
}

/**
 * Compare live sources against the tracked knowledge index. Returns problems
 * that should block a push/eval and warnings that are informational.
 */
export function analyzeKnowledgeState({
  knowledge,
  changelogEntries,
  adrCollection,
  sessionCollection,
  now = Date.now(),
  graceMinutes = Number(process.env.EVAL_SESSION_GRACE_MINUTES || 15),
}) {
  const problems = [];
  const warnings = [];
  const result = {
    problems,
    warnings,
    newChangelog: [],
    changedChangelog: [],
    newAdrs: [],
    changedAdrs: [],
    removedAdrs: [],
    staleSessions: [],
    activeSessions: [],
    unprocessedLessons: [],
  };

  if (!knowledge.sources) {
    problems.push(
      "Eval knowledge is not initialized (scripts/evals/knowledge/sources.json is missing). Run `npm run eval:evolve`.",
    );
    return result;
  }

  const sources = knowledge.sources;
  for (const entry of changelogEntries || []) {
    const indexed = sources.changelog?.[entry.id];
    if (!indexed) {
      result.newChangelog.push(entry.id);
    } else if (indexed.hash !== changelogEntryHash(entry)) {
      result.changedChangelog.push(entry.id);
    }
  }
  if (result.newChangelog.length) {
    problems.push(
      `Unindexed changelog entries: ${result.newChangelog.join(", ")}. Run \`npm run eval:evolve\` so new changes become lessons.`,
    );
  }
  if (result.changedChangelog.length) {
    problems.push(
      `Changelog entries changed since they were indexed: ${result.changedChangelog.join(", ")}. Run \`npm run eval:evolve\` and re-triage if needed.`,
    );
  }

  if (adrCollection?.available) {
    for (const adr of adrCollection.adrs) {
      const indexed = sources.adrs?.[adr.ref];
      if (!indexed) result.newAdrs.push(adr.ref);
      else if (indexed.sha !== adr.sha) result.changedAdrs.push(adr.ref);
    }
    for (const ref of Object.keys(sources.adrs || {})) {
      if (!adrCollection.adrs.some((adr) => adr.ref === ref)) {
        result.removedAdrs.push(ref);
      }
    }
    if (result.newAdrs.length) {
      problems.push(
        `New local ADR(s) not captured in eval knowledge: ${result.newAdrs.join(", ")}. Run \`npm run eval:evolve\` and link or dismiss each ADR lesson.`,
      );
    }
    if (result.changedAdrs.length) {
      problems.push(
        `Local ADR(s) changed since they were captured: ${result.changedAdrs.join(", ")}. Run \`npm run eval:evolve\` and re-triage.`,
      );
    }
    if (result.removedAdrs.length) {
      warnings.push(
        `Local ADR(s) removed since indexing: ${result.removedAdrs.join(", ")}. Run \`npm run eval:evolve\` to clean sources.json.`,
      );
    }
  }

  if (sessionCollection?.available) {
    const existing = new Map(
      (knowledge.sessionNotes.sessions || []).map((note) => [note.id, note]),
    );
    const graceMs = Math.max(0, graceMinutes) * 60 * 1000;
    for (const live of sessionCollection.sessions) {
      const stored = existing.get(live.id);
      if (stored && stored.fingerprint === live.fingerprint) continue;
      if (stored && !stored.fingerprint) continue;
      const isActive =
        Number(live.updatedAtMs) > 0 && now - Number(live.updatedAtMs) <= graceMs;
      const entry = {
        id: live.id,
        topic: live.topic,
        reason: stored ? "changed" : "new",
        active: isActive,
      };
      if (isActive) {
        result.activeSessions.push(entry);
        warnings.push(
          `Active session not yet re-indexed (within ${graceMinutes} min grace): ${live.topic} (${live.id}).`,
        );
      } else {
        result.staleSessions.push(entry);
      }
    }
    if (result.staleSessions.length) {
      problems.push(
        `Unindexed session conversation(s): ${result.staleSessions
          .slice(0, 5)
          .map((entry) => entry.topic)
          .join(", ")}${result.staleSessions.length > 5 ? ` (+${result.staleSessions.length - 5} more)` : ""}. Run \`npm run eval:evolve\` to capture notes.`,
      );
    }
  }

  for (const warning of sessionCollection?.warnings || []) {
    warnings.push(warning);
  }

  result.unprocessedLessons = (knowledge.lessons.lessons || []).filter(
    (lesson) => lesson.gated && lesson.status === "captured",
  );
  if (result.unprocessedLessons.length) {
    const ids = result.unprocessedLessons
      .slice(0, 6)
      .map((lesson) => lesson.id)
      .join(", ");
    problems.push(
      `New lessons need triage before shipping: ${ids}${result.unprocessedLessons.length > 6 ? ` (+${result.unprocessedLessons.length - 6} more)` : ""}. Link each to an existing standard (\`npm run eval:builder -- link <lesson> <standard>\`) or dismiss with a reason (\`npm run eval:builder -- dismiss <lesson> --reason "..."\`).`,
    );
  }

  return result;
}

const CATEGORY_ORDER = [
  "deployment",
  "security",
  "data",
  "truthfulness",
  "accessibility",
  "i18n",
  "documentation",
  "services",
  "orders",
  "events",
  "verification",
  "payments",
  "notifications",
  "profile",
  "paths",
  "analytics",
  "design",
  "quality",
  "product",
  "general",
];

function categoryRank(category) {
  const index = CATEGORY_ORDER.indexOf(category);
  return index === -1 ? CATEGORY_ORDER.length : index;
}

function formatEvidence(evidence) {
  return (evidence || [])
    .map((item) => {
      if (typeof item === "string") return item;
      const date = item.date ? ` ${item.date}` : "";
      return `${item.kind}:${item.ref}${date}`;
    })
    .join(", ");
}

export function renderStandardsMarkdown(knowledge) {
  const standards = knowledge.standards?.standards || [];
  const lessons = knowledge.lessons?.lessons || [];
  const sessions = knowledge.sessionNotes?.sessions || [];
  const automated = standards.filter(
    (standard) => standard.enforcement?.type === "automated",
  );
  const manual = standards.filter(
    (standard) => standard.enforcement?.type === "manual",
  );
  const capturedLessons = lessons.filter((lesson) => lesson.status === "captured");
  const gatedCaptured = capturedLessons.filter((lesson) => lesson.gated);

  const lines = [];
  lines.push("# Germany Assist standards & living eval knowledge");
  lines.push("");
  lines.push(
    "> Generated by `npm run eval:evolve` from the curated standards registry, the platform changelog, local ADRs (local-only provenance, never published) and redacted OpenCode session notes.",
  );
  lines.push(
    "> Do not edit this file by hand. Add checks in `scripts/evals/checks/` and metadata in `scripts/evals/knowledge/standards.json`, then run `npm run eval:evolve`.",
  );
  lines.push("");
  lines.push("## Commands");
  lines.push("");
  lines.push("- `npm run eval` — run every eval gate (changelog, services, standards).");
  lines.push("- `npm run eval:standards` — run the standards checks and knowledge freshness checks.");
  lines.push("- `npm run eval:evolve` — ingest new sessions/ADRs/changelog entries into the knowledge base.");
  lines.push("- `npm run eval:builder -- status` — show knowledge and freshness status.");
  lines.push("- `npm run eval:builder -- link <lesson-id> <standard-id>` — map a new lesson to a standard.");
  lines.push("- `npm run eval:builder -- dismiss <lesson-id> --reason \"...\"` — close a lesson that needs no new check.");
  lines.push("");
  lines.push("## Summary");
  lines.push("");
  lines.push(`- Active standards: **${standards.length}** (${automated.length} automated, ${manual.length} manual)`);
  lines.push(`- Captured lessons: **${lessons.length}** (${gatedCaptured.length} awaiting triage)`);
  lines.push(`- Session notes: **${sessions.length}**`);
  lines.push("");
  lines.push("## Active standards");
  lines.push("");

  const standardsByCategory = new Map();
  for (const standard of standards) {
    const category = standard.category || "general";
    if (!standardsByCategory.has(category)) standardsByCategory.set(category, []);
    standardsByCategory.get(category).push(standard);
  }
  const sortedStandardCategories = [...standardsByCategory.keys()].sort(
    (a, b) => categoryRank(a) - categoryRank(b) || a.localeCompare(b),
  );

  for (const category of sortedStandardCategories) {
    lines.push(`### ${category}`);
    lines.push("");
    for (const standard of standardsByCategory.get(category)) {
      lines.push(`#### \`${standard.id}\` — ${standard.title}`);
      lines.push("");
      lines.push(`- **Statement:** ${standard.statement}`);
      lines.push(`- **Severity:** ${standard.severity || "error"}`);
      if (standard.enforcement?.type === "automated") {
        lines.push(`- **Enforced by:** automated check \`${standard.enforcement.check}\``);
      } else {
        lines.push(`- **Enforced by:** manual review — ${standard.enforcement?.guidance || "apply during review"}`);
      }
      if (standard.rationale) lines.push(`- **Why:** ${standard.rationale}`);
      if (standard.evidence?.length) {
        lines.push(`- **Evidence:** ${formatEvidence(standard.evidence)}`);
      }
      lines.push("");
    }
  }

  lines.push("## Captured lessons");
  lines.push("");
  const lessonsByCategory = new Map();
  for (const lesson of lessons) {
    const category = lesson.category || "general";
    if (!lessonsByCategory.has(category)) lessonsByCategory.set(category, []);
    lessonsByCategory.get(category).push(lesson);
  }
  const sortedLessonCategories = [...lessonsByCategory.keys()].sort(
    (a, b) => categoryRank(a) - categoryRank(b) || a.localeCompare(b),
  );
  for (const category of sortedLessonCategories) {
    lines.push(`### ${category}`);
    lines.push("");
    for (const lesson of lessonsByCategory.get(category)) {
      const status = lesson.gated && lesson.status === "captured"
        ? "captured · needs triage"
        : lesson.status;
      const linked = lesson.standard ? ` → \`${lesson.standard}\`` : "";
      const reason = lesson.reason ? ` — ${lesson.reason}` : "";
      lines.push(
        `- [${status}]${linked} **${lesson.id}** — ${lesson.statement}${reason}`,
      );
      if (lesson.details?.length) {
        for (const detail of lesson.details) {
          lines.push(`  - ${detail}`);
        }
      }
    }
    lines.push("");
  }

  lines.push("## Session notes");
  lines.push("");
  if (!sessions.length) {
    lines.push("_No session notes captured yet. Run `npm run eval:evolve` on a machine with the OpenCode session store._");
    lines.push("");
  } else {
    const ordered = [...sessions].sort(
      (a, b) => String(b.date).localeCompare(String(a.date)) || a.id.localeCompare(b.id),
    );
    for (const note of ordered) {
      const categories = (note.categories || []).join(", ");
      const requirements = (note.requirements || []).join("; ");
      lines.push(
        `- **${note.date || "unknown"}** · ${note.topic} · _${categories || "general"}_${requirements ? ` — ${requirements}` : ""}`,
      );
    }
    lines.push("");
  }

  lines.push("## Knowledge sources");
  lines.push("");
  lines.push(
    `- Changelog entries indexed: ${Object.keys(knowledge.sources?.changelog || {}).length}`,
  );
  lines.push(
    `- Local ADRs indexed: ${Object.keys(knowledge.sources?.adrs || {}).length}`,
  );
  lines.push(`- Lessons: ${lessons.length}`);
  lines.push(`- Session notes: ${sessions.length}`);
  lines.push("");

  return `${lines.join("\n")}`;
}

export function safetyScanTexts(texts) {
  const hits = [];
  for (const { file, text } of texts) {
    if (containsSensitive(text)) hits.push(file);
  }
  return hits;
}

export { CATEGORIES };
