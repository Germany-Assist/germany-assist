#!/usr/bin/env node
/**
 * Eval knowledge builder.
 *
 * Commands:
 *   evolve  Ingest new sessions, local ADRs and changelog entries into
 *           scripts/evals/knowledge/ and regenerate STANDARDS.md.
 *   check   Verify the tracked knowledge is fresh relative to local sources.
 *   status  Print knowledge counts and freshness warnings/problems.
 *   link    Link a triaged lesson to an active standard.
 *   dismiss Close a lesson that needs no new automated check.
 *
 * Usage:
 *   npm run eval:evolve
 *   npm run eval:builder -- check
 *   npm run eval:builder -- status
 *   npm run eval:builder -- link change-my-release my-standard
 *   npm run eval:builder -- dismiss change-my-release --reason "covered by ..."
 *
 * Options:
 *   --sessions-db <path>   Override the OpenCode SQLite path (or EVAL_SESSIONS_DB).
 *   --no-sessions          Ignore session sources (for CI or offline runs).
 *   --json                 Machine-readable output for status/check.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { collectAdrs } from "./lib/adrs.mjs";
import { collectSessions } from "./lib/sessions.mjs";
import {
  analyzeKnowledgeState,
  dismissLesson,
  evolveKnowledge,
  loadKnowledge,
  readChangelogEntries,
  saveLinkedLesson,
  writeKnowledge,
} from "./lib/knowledge.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");

function parseArgs(argv) {
  const args = { command: "status", positional: [], flags: {} };
  const rest = [...argv];
  args.command = rest.shift() || "status";
  for (let index = 0; index < rest.length; index += 1) {
    const token = rest[index];
    if (token === "--no-sessions") {
      args.flags.noSessions = true;
    } else if (token === "--json") {
      args.flags.json = true;
    } else if (token === "--quiet") {
      args.flags.quiet = true;
    } else if (token === "--sessions-db") {
      args.flags.sessionsDb = rest[index + 1];
      index += 1;
    } else if (token === "--reason" || token === "-r") {
      args.flags.reason = rest[index + 1];
      index += 1;
    } else if (token.startsWith("--reason=")) {
      args.flags.reason = token.slice("--reason=".length);
    } else if (token.startsWith("-")) {
      throw new Error(`Unknown option: ${token}`);
    } else {
      args.positional.push(token);
    }
  }
  return args;
}

function collectSources(knowledge, flags) {
  const changelogEntries = readChangelogEntries(repoRoot);
  const adrCollection = collectAdrs(repoRoot);
  const sessionCollection = collectSessions(repoRoot, {
    noSessions: Boolean(flags.noSessions),
    dbPath: flags.sessionsDb,
  });
  return { changelogEntries, adrCollection, sessionCollection };
}

function printProblemsAndWarnings(state) {
  if (state.warnings?.length) {
    console.warn("Warnings:");
    for (const warning of state.warnings) console.warn(`  - ${warning}`);
  }
  if (state.problems?.length) {
    console.error(
      `Eval knowledge check failed with ${state.problems.length} problem(s):\n`,
    );
    for (const problem of state.problems) console.error(`  - ${problem}`);
  }
}

function runEvolve(flags) {
  const knowledge = loadKnowledge(repoRoot);
  const { changelogEntries, adrCollection, sessionCollection } =
    collectSources(knowledge, flags);
  const { knowledge: next, report } = evolveKnowledge({
    repoRoot,
    knowledge,
    changelogEntries,
    adrCollection,
    sessionCollection,
  });
  writeKnowledge(repoRoot, next);

  if (flags.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  console.log("Eval knowledge evolved:");
  console.log(
    `  changelog: +${report.changelog.added.length} added, ${report.changelog.updated.length} updated, ${report.changelog.unchanged} unchanged`,
  );
  console.log(
    `  ADRs: +${report.adrs.added.length} added, ${report.adrs.updated.length} updated, ${report.adrs.removed.length} removed, ${report.adrs.unchanged} unchanged`,
  );
  if (sessionCollection.available) {
    const skipped = sessionCollection.skippedUnrelated
      ? `, ${sessionCollection.skippedUnrelated} unrelated skipped`
      : "";
    console.log(
      `  sessions: +${report.sessions.added.length} added, ${report.sessions.updated.length} updated, ${report.sessions.unchanged} unchanged${skipped}`,
    );
  } else {
    console.log(
      `  sessions: skipped (${sessionCollection.skipped || "unavailable"})`,
    );
  }
  console.log(
    `  lessons: +${report.lessons.added.length} added, ${report.lessons.updated.length} updated (total ${report.lessons.total})`,
  );
  if (report.warnings.length) {
    console.log("Warnings:");
    for (const warning of report.warnings) console.log(`  - ${warning}`);
  }

  const gated = (next.lessons.lessons || []).filter(
    (lesson) => lesson.gated && lesson.status === "captured",
  );
  if (gated.length) {
    console.log("");
    console.log(
      `${gated.length} new lesson(s) need triage before the standards eval can pass:`,
    );
    for (const lesson of gated) {
      console.log(`  - ${lesson.id}: ${lesson.statement}`);
    }
    console.log(
      "Link them with `npm run eval:builder -- link <lesson-id> <standard-id>` or close them with `npm run eval:builder -- dismiss <lesson-id> --reason \"...\"`.",
    );
  }
}

function stateFor(flags) {
  const knowledge = loadKnowledge(repoRoot);
  const { changelogEntries, adrCollection, sessionCollection } =
    collectSources(knowledge, flags);
  const state = analyzeKnowledgeState({
    knowledge,
    changelogEntries,
    adrCollection,
    sessionCollection,
  });
  return { knowledge, state, changelogEntries, adrCollection, sessionCollection };
}

function runCheck(flags) {
  const { knowledge, state } = stateFor(flags);
  if (flags.json) {
    console.log(
      JSON.stringify(
        {
          ok: state.problems.length === 0,
          problems: state.problems,
          warnings: state.warnings,
          awaitingTriage: state.unprocessedLessons.map((lesson) => lesson.id),
        },
        null,
        2,
      ),
    );
    process.exitCode = state.problems.length ? 1 : 0;
    return;
  }
  printProblemsAndWarnings(state);
  if (state.problems.length) {
    process.exitCode = 1;
    return;
  }
  const indexedChangelog = Object.keys(knowledge.sources?.changelog || {}).length;
  const indexedAdrs = Object.keys(knowledge.sources?.adrs || {}).length;
  const sessions = knowledge.sessionNotes?.sessions?.length || 0;
  console.log(
    `Eval knowledge is fresh: ${indexedChangelog} changelog entries, ${indexedAdrs} local ADRs, ${sessions} session notes indexed.`,
  );
}

function runStatus(flags) {
  const { knowledge, state } = stateFor(flags);
  const standards = knowledge.standards.standards || [];
  const lessons = knowledge.lessons.lessons || [];
  const sessions = knowledge.sessionNotes.sessions || [];
  const automated = standards.filter(
    (standard) => standard.enforcement?.type === "automated",
  );
  const manual = standards.filter(
    (standard) => standard.enforcement?.type === "manual",
  );
  const gated = lessons.filter(
    (lesson) => lesson.gated && lesson.status === "captured",
  );
  const byStatus = lessons.reduce((accumulator, lesson) => {
    accumulator[lesson.status] = (accumulator[lesson.status] || 0) + 1;
    return accumulator;
  }, {});

  if (flags.json) {
    console.log(
      JSON.stringify(
        {
          standards: {
            total: standards.length,
            automated: automated.length,
            manual: manual.length,
          },
          lessons: {
            total: lessons.length,
            byStatus,
            awaitingTriage: gated.map((lesson) => lesson.id),
          },
          sessionNotes: sessions.length,
          indexed: {
            changelog: Object.keys(knowledge.sources?.changelog || {}).length,
            adrs: Object.keys(knowledge.sources?.adrs || {}).length,
          },
          freshness: {
            ok: state.problems.length === 0,
            problems: state.problems,
            warnings: state.warnings,
          },
        },
        null,
        2,
      ),
    );
    return;
  }

  console.log("Eval knowledge status");
  console.log(
    `  standards: ${standards.length} (${automated.length} automated, ${manual.length} manual)`,
  );
  console.log(
    `  lessons: ${lessons.length} (${Object.entries(byStatus)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([status, count]) => `${status} ${count}`)
      .join(", ") || "none"})`,
  );
  console.log(`  session notes: ${sessions.length}`);
  console.log(
    `  indexed: ${Object.keys(knowledge.sources?.changelog || {}).length} changelog entries, ${Object.keys(knowledge.sources?.adrs || {}).length} local ADRs`,
  );
  console.log(`  updated: ${knowledge.lessons.updatedAt || "never"}`);
  if (gated.length) {
    console.log(`  awaiting triage: ${gated.map((lesson) => lesson.id).join(", ")}`);
  }
  printProblemsAndWarnings(state);
  if (state.problems.length) process.exitCode = 1;
}

function runLink(positional) {
  const [lessonId, standardId] = positional;
  if (!lessonId || !standardId) {
    throw new Error(
      "Usage: npm run eval:builder -- link <lesson-id> <standard-id>",
    );
  }
  const knowledge = loadKnowledge(repoRoot);
  const { lesson, standard } = saveLinkedLesson(
    repoRoot,
    knowledge,
    lessonId,
    standardId,
  );
  console.log(`Linked lesson ${lesson.id} -> standard ${standard.id}.`);
}

function runDismiss(positional, flags) {
  const [lessonId] = positional;
  if (!lessonId || !flags.reason) {
    throw new Error(
      'Usage: npm run eval:builder -- dismiss <lesson-id> --reason "why no new check is needed"',
    );
  }
  const knowledge = loadKnowledge(repoRoot);
  const lesson = dismissLesson(repoRoot, knowledge, lessonId, flags.reason);
  console.log(`Dismissed lesson ${lesson.id}: ${lesson.reason}`);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  switch (args.command) {
    case "evolve":
      runEvolve(args.flags);
      break;
    case "check":
      runCheck(args.flags);
      break;
    case "status":
      runStatus(args.flags);
      break;
    case "link":
      runLink(args.positional);
      break;
    case "dismiss":
      runDismiss(args.positional, args.flags);
      break;
    case "help":
    case "--help":
    case "-h":
      console.log(
        [
          "Eval knowledge builder.",
          "",
          "Commands:",
          "  evolve  Ingest new sessions, local ADRs and changelog entries into",
          "          scripts/evals/knowledge/ and regenerate STANDARDS.md.",
          "  check   Verify the tracked knowledge is fresh relative to local sources.",
          "  status  Print knowledge counts and freshness problems/warnings.",
          "  link    Link a triaged lesson to an active standard.",
          "  dismiss Close a lesson that needs no new automated check.",
          "",
          "Usage:",
          "  npm run eval:evolve",
          "  npm run eval:builder -- check",
          "  npm run eval:builder -- status",
          "  npm run eval:builder -- link change-my-release my-standard",
          '  npm run eval:builder -- dismiss change-my-release --reason "covered by ..."',
          "",
          "Options:",
          "  --sessions-db <path>   Override the OpenCode SQLite path (or EVAL_SESSIONS_DB).",
          "  --no-sessions          Ignore session sources (for CI or offline runs).",
          "  --json                 Machine-readable output for status/check.",
        ].join("\n"),
      );
      break;
    default:
      throw new Error(
        `Unknown command "${args.command}". Use evolve, check, status, link or dismiss.`,
      );
  }
}

try {
  main();
} catch (error) {
  console.error(`eval builder failed: ${error.message}`);
  process.exitCode = 1;
}
