#!/usr/bin/env node
/**
 * Standards eval gate.
 *
 * Runs the automated checks mapped to active standards in
 * scripts/evals/knowledge/standards.json, and validates that the tracked
 * knowledge base is well-formed, fresh relative to local sources, and free of
 * untriaged lessons.
 *
 * Run from the repo root: npm run eval:standards
 * Options:
 *   --no-sessions   ignore local OpenCode sessions (CI default when no DB)
 *   --json          machine-readable summary
 */
import path from "node:path";
import { fileURLToPath } from "node:url";

// server modules read env at import time; test fallbacks keep imports pure.
process.env.NODE_ENV ||= "test";
process.env.HASH_ID_SALT ||= "eval-hash-salt";
process.env.ACCESS_TOKEN_SECRET ||= "eval-access-token-secret";
process.env.REFRESH_TOKEN_SECRET ||= "eval-refresh-token-secret";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");

const { collectAdrs } = await import("./lib/adrs.mjs");
const { collectSessions } = await import("./lib/sessions.mjs");
const {
  analyzeKnowledgeState,
  loadKnowledge,
  readChangelogEntries,
} = await import("./lib/knowledge.mjs");
const { validateKnowledge } = await import("./lib/validateKnowledge.mjs");
const { checks, checkIds } = await import("./checks/index.mjs");

const noSessions = process.argv.includes("--no-sessions");
const jsonOutput = process.argv.includes("--json");

const knowledge = loadKnowledge(repoRoot);
const changelogEntries = readChangelogEntries(repoRoot);
const adrCollection = collectAdrs(repoRoot);
const sessionCollection = collectSessions(repoRoot, { noSessions });

const freshness = analyzeKnowledgeState({
  knowledge,
  changelogEntries,
  adrCollection,
  sessionCollection,
});
const validation = validateKnowledge({
  knowledge,
  checkIds,
  changelogEntries,
});

const context = {
  repoRoot,
  knowledge,
  freshness,
  validation,
  changelogEntries,
  adrCollection,
  sessionCollection,
};

const standards = Array.isArray(knowledge.standards?.standards)
  ? knowledge.standards.standards
  : [];
const automatedStandards = standards.filter(
  (standard) => standard?.enforcement?.type === "automated",
);
const manualStandards = standards.filter(
  (standard) => standard?.enforcement?.type === "manual",
);

const results = [];
for (const standard of automatedStandards) {
  const checkId = standard.enforcement.check;
  const check = checks[checkId];
  if (!check) {
    results.push({
      standardId: standard.id,
      checkId,
      ok: false,
      error: `check "${checkId}" is not implemented`,
    });
    continue;
  }
  try {
    await check(repoRoot, context);
    results.push({ standardId: standard.id, checkId, ok: true });
  } catch (error) {
    results.push({
      standardId: standard.id,
      checkId,
      ok: false,
      error: error?.message || String(error),
    });
  }
}

const failures = results.filter((result) => !result.ok);
const ok =
  failures.length === 0 &&
  validation.problems.length === 0 &&
  freshness.problems.length === 0;

if (jsonOutput) {
  console.log(
    JSON.stringify(
      {
        ok,
        passed: results.filter((result) => result.ok).length,
        failed: failures.map((result) => ({
          standard: result.standardId,
          check: result.checkId,
          error: result.error,
        })),
        manual: manualStandards.length,
        validationProblems: validation.problems,
        freshnessProblems: freshness.problems,
        warnings: freshness.warnings,
        lessons: knowledge.lessons?.lessons?.length || 0,
        sessionNotes: knowledge.sessionNotes?.sessions?.length || 0,
      },
      null,
      2,
    ),
  );
  process.exit(ok ? 0 : 1);
}

if (freshness.warnings.length) {
  console.warn("Warnings:");
  for (const warning of freshness.warnings) console.warn(`  - ${warning}`);
}

for (const result of results) {
  console.log(
    `${result.ok ? "PASS" : "FAIL"}  ${result.standardId}  (${result.checkId})`,
  );
  if (!result.ok) console.error(`      ${result.error}`);
}

const ranFreshnessCheck = results.some(
  (result) => result.checkId === "knowledge-freshness",
);
const allProblems = [
  ...failures.map((failure) => `${failure.standardId}: ${failure.error}`),
  ...(ranFreshnessCheck ? [] : freshness.problems),
  ...validation.problems.map((problem) => `integrity: ${problem}`),
];

if (!ok) {
  const uniqueProblems = [...new Set(allProblems)];
  console.error(
    `\nStandards eval failed: ${failures.length} of ${results.length} check(s) failed, ${validation.problems.length} integrity problem(s), ${freshness.problems.length} freshness problem(s).`,
  );
  for (const problem of uniqueProblems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(
  `Standards eval passed: ${results.length} automated check(s), ${manualStandards.length} manual standard(s), ${knowledge.lessons.lessons.length} lesson(s), ${knowledge.sessionNotes.sessions.length} session note(s).`,
);
