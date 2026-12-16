import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  assertFilesExist,
  readText,
  runGit,
} from "../lib/checkUtils.mjs";

function extractJob(workflow, jobName) {
  const marker = `\n  ${jobName}:\n`;
  const start = workflow.indexOf(marker);
  if (start === -1) return "";
  const after = workflow.slice(start + marker.length);
  const nextJob = after.search(/\n  [a-zA-Z0-9_-]+:\n/);
  return nextJob === -1 ? after : after.slice(0, nextJob);
}

export const releaseChecks = {
  async "deploy-staging-first"(repoRoot) {
    const workflow = readText(repoRoot, ".github/workflows/deploy.yml");
    assert.match(workflow, /workflow_dispatch:/);
    assert.match(
      workflow,
      /deploy_production:[\s\S]{0,240}?type:\s*boolean[\s\S]{0,120}?default:\s*false/,
    );
    assert.match(workflow, /push:[\s\S]{0,100}?branches:[\s\S]{0,60}?-\s*main/);

    const staging = extractJob(workflow, "deploy-staging");
    const production = extractJob(workflow, "deploy-production");
    assert.ok(staging.length > 0, "deploy-staging job must exist");
    assert.ok(production.length > 0, "deploy-production job must exist");
    assert.match(staging, /needs:\s*verify/);
    assert.match(
      staging,
      /github\.event_name\s*!=\s*'pull_request'\s*&&\s*github\.ref\s*==\s*'refs\/heads\/main'/,
    );
    assert.match(production, /needs:\s*deploy-staging/);
    assert.match(
      production,
      /github\.event_name\s*==\s*'workflow_dispatch'\s*&&\s*github\.ref\s*==\s*'refs\/heads\/main'\s*&&\s*inputs\.deploy_production\s*==\s*true/,
    );
    // Production must never be a push-triggered job: its if-clause is the gate
    // and it must only be reachable through the manual input above.
    assert.match(production, /environment:\s*production/);
    assert.match(production, /scripts\/ops\/deploy-stack\.sh/);
  },

  async "production-requires-explicit-request"(repoRoot) {
    const agents = readText(repoRoot, "AGENTS.md");
    assert.match(agents, /Production is opt-in/i);
    assert.match(agents, /explicitly asks for a production deployment/i);
    assert.match(
      agents,
      /must not merge, push to, trigger or deploy a production branch/i,
    );
    assert.match(
      agents,
      /must\s+not\s+trigger\s+`?deploy-production`?/i,
    );
    const skill = readText(repoRoot, ".agents/skills/deployment/SKILL.md");
    assert.match(skill, /Production is opt-in/i);
    assert.match(skill, /explicitly requested a production deployment/i);
    assert.match(skill, /Never merge, push, trigger or deploy/i);
  },

  async "changelog-gate-wired"(repoRoot) {
    assertFilesExist(
      repoRoot,
      [
        "server/src/modules/changelog/changelog.json",
        "client/src/config/routesConfig.js",
        "scripts/evals/changelog.eval.mjs",
      ],
      "changelog gate files",
    );
    const pkg = JSON.parse(readText(repoRoot, "package.json"));
    assert.equal(
      pkg.scripts?.["eval:changelog"],
      "node scripts/evals/changelog.eval.mjs",
    );
    const workflow = readText(repoRoot, ".github/workflows/deploy.yml");
    assert.match(workflow, /Check platform changelog is updated for this push/);
    assert.match(workflow, /CHANGELOG_BASE_SHA:\s*\$\{\{\s*github\.event\.before\s*\}\}/);
    assert.match(workflow, /npm run eval:changelog/);
    assert.match(workflow, /if:\s*github\.event_name\s*==\s*'push'/);

    const hook = readText(repoRoot, ".githooks/pre-push");
    assert.match(hook, /server\/src\/modules\/changelog\/changelog\.json/);
    assert.match(hook, /scripts\/evals\/changelog\.eval\.mjs/);

    const changelog = JSON.parse(
      readText(repoRoot, "server/src/modules/changelog/changelog.json"),
    );
    assert.equal(changelog.schemaVersion, 1);
    assert.ok(
      Array.isArray(changelog.entries) && changelog.entries.length > 0,
      "changelog entries must be present",
    );
    for (let index = 1; index < changelog.entries.length; index += 1) {
      assert.ok(
        String(changelog.entries[index - 1].date) >=
          String(changelog.entries[index].date),
        "changelog entries must stay sorted newest first",
      );
    }
  },

  async "verify-pipeline"(repoRoot) {
    const workflow = readText(repoRoot, ".github/workflows/deploy.yml");
    assert.match(workflow, /permissions:\s*\n\s*contents:\s*read/);
    assert.match(
      workflow,
      /actions\/checkout@[0-9a-f]{40}/,
      "actions must be pinned to commit SHAs",
    );
    assert.match(workflow, /actions\/setup-node@[0-9a-f]{40}/);
    assert.match(workflow, /appleboy\/ssh-action@[0-9a-f]{40}/);

    const verify = extractJob(workflow, "verify");
    assert.ok(verify.length > 0, "verify job must exist");
    assert.match(verify, /node scripts\/security\/secret-scan\.mjs/);
    assert.match(verify, /npm audit --omit=dev --audit-level=high/);
    assert.match(verify, /npm run i18n:check --prefix client/);
    assert.match(verify, /npx eslint src/);
    assert.match(verify, /npm run eval:standards/);
    assert.match(verify, /npm run eval:services/);
    assert.match(verify, /npm run eval:changelog/);
    assert.match(verify, /docker compose[\s\S]*?up --build -d --wait app/);
    assert.match(verify, /\/ready/);
  },

  async "eval-gates-wired"(repoRoot) {
    const pkg = JSON.parse(readText(repoRoot, "package.json"));
    assert.equal(
      pkg.scripts?.["eval:standards"],
      "node scripts/evals/standards.eval.mjs",
    );
    assert.match(pkg.scripts?.eval || "", /eval:changelog/);
    assert.match(pkg.scripts?.eval || "", /eval:services/);
    assert.match(pkg.scripts?.eval || "", /eval:standards/);
    assert.equal(
      pkg.scripts?.["eval:evolve"],
      "node scripts/evals/builder.mjs evolve",
    );

    const workflow = readText(repoRoot, ".github/workflows/deploy.yml");
    assert.match(workflow, /npm run eval:standards/);
    assert.match(workflow, /npm run eval:services/);
    assert.match(workflow, /npm run eval:changelog/);

    const hook = readText(repoRoot, ".githooks/pre-push");
    assert.match(hook, /scripts\/evals\/builder\.mjs check/);
    assert.match(hook, /scripts\/evals\/standards\.eval\.mjs/);
    assert.match(hook, /scripts\/evals\/serviceCreation\.eval\.mjs/);
    assert.match(hook, /scripts\/evals\/changelog\.eval\.mjs/);

    assertFilesExist(
      repoRoot,
      [
        ".agents/skills/evals/SKILL.md",
        "docs/evals.md",
        "scripts/evals/builder.mjs",
        "scripts/evals/standards.eval.mjs",
        "scripts/evals/checks/index.mjs",
        "scripts/evals/knowledge/standards.json",
        "scripts/evals/knowledge/lessons.json",
        "scripts/evals/knowledge/session-notes.json",
        "scripts/evals/knowledge/sources.json",
        "scripts/evals/knowledge/STANDARDS.md",
      ],
      "eval system files",
    );

    const agents = readText(repoRoot, "AGENTS.md");
    assert.match(agents, /npm run eval:evolve/);
    assert.match(agents, /npm run eval\b/);
  },

  async "adr-local-untracked"(repoRoot) {
    const gitignore = readText(repoRoot, ".gitignore");
    assert.match(gitignore, /^docs\/adr\/$/m);
    const listing = runGit(repoRoot, ["ls-files", "docs/adr"]);
    assert.equal(listing.status, 0, listing.stderr);
    assert.equal(
      listing.stdout.trim(),
      "",
      "docs/adr must never contain Git-tracked files",
    );
    const ignored = runGit(repoRoot, [
      "check-ignore",
      "-q",
      "docs/adr/engineering/probe.md",
    ]);
    assert.equal(ignored.status, 0, "docs/adr/ must be gitignored");

    const secretScan = readText(repoRoot, "scripts/security/secret-scan.mjs");
    assert.ok(
      secretScan.includes("/^docs\\/adr\\//"),
      "secret scan must ignore local ADR files",
    );
    const agents = readText(repoRoot, "AGENTS.md");
    for (const folder of [
      "docs/adr/engineering/",
      "docs/adr/design/",
      "docs/adr/security/",
    ]) {
      assert.ok(
        agents.includes(folder),
        `AGENTS.md must route ADRs into ${folder}`,
      );
    }
  },

  async "service-creation-gate"(repoRoot) {
    assertFilesExist(
      repoRoot,
      ["scripts/evals/serviceCreation.eval.mjs"],
      "service creation eval",
    );
    const pkg = JSON.parse(readText(repoRoot, "package.json"));
    assert.equal(
      pkg.scripts?.["eval:services"],
      "node scripts/evals/serviceCreation.eval.mjs",
    );
    const source = readText(repoRoot, "scripts/evals/serviceCreation.eval.mjs");
    assert.match(source, /one-time service ignores leftover blank cohort/);
    assert.match(source, /course creation ignores leftover blank package/);
    assert.match(source, /client error parser handles API validation responses/);
    const workflow = readText(repoRoot, ".github/workflows/deploy.yml");
    assert.match(workflow, /npm run eval:services/);
  },

  async "paths-disclaimer"(repoRoot) {
    const source = readText(repoRoot, "client/src/features/paths/pathEngine.js");
    assert.match(source, /PATH_DISCLAIMER/);
    assert.match(source, /not legal advice/i);
    assert.match(source, /BANNED_COPY/);
    assert.match(source, /guaranteed/i);
    assert.match(source, /instant approval/i);
    assert.match(source, /BANNED_COPY\.some/);
  },

  async "paths-country-focus"(repoRoot) {
    const loadClient = (relative) =>
      import(pathToFileURL(path.join(repoRoot, relative)).href);
    const { COUNTRIES, COUNTRY_CODES, getCountry } = await loadClient(
      "client/src/features/paths/data/countries.js",
    );
    const { SOURCES } = await loadClient(
      "client/src/features/paths/data/sources.js",
    );
    const { PROFESSION_IDS } = await loadClient(
      "client/src/features/paths/data/professions.js",
    );
    const { GOAL_IDS } = await loadClient(
      "client/src/features/paths/data/goals.js",
    );
    const { buildPath, validatePath } = await loadClient(
      "client/src/features/paths/pathEngine.js",
    );

    const expected = ["EG", "SY", "MA", "TN", "DZ", "LB"];
    assert.deepEqual([...COUNTRY_CODES].sort(), [...expected].sort());
    assert.equal(getCountry("IN"), null);
    assert.equal(getCountry("ZZ"), null);

    for (const code of expected) {
      const country = COUNTRIES[code];
      assert.ok(country, `missing country ${code}`);
      assert.equal(country.authentication, "legalisation", code);
      assert.equal(country.aps, undefined, `${code} must not use APS`);
      assert.ok(
        country.sourceId && SOURCES[country.sourceId],
        `${code} needs a German mission source`,
      );
      const path = buildPath({
        professionId: "general",
        countryCode: code,
        goal: "work",
      });
      assert.deepEqual(validatePath(path), [], code);
      const legalise = path.steps.find(
        (step) => step.id === "legalise-documents",
      );
      assert.ok(legalise, `${code} is missing legalise-documents`);
      assert.ok(legalise.sourceIds.includes(country.sourceId), code);
      assert.ok(legalise.sourceIds.includes("hcchApostille"), code);
      assert.ok(
        !path.steps.some((step) => step.id === "aps-certificate"),
        code,
      );
    }

    for (const locale of ["en", "de", "ar"]) {
      const dict = (
        await loadClient(`client/src/i18n/locales/${locale}/index.js`)
      ).default;
      for (const code of expected) {
        for (const field of ["label", "labelDative", "note"]) {
          assert.match(
            String(dict[`service.paths.country.${code}.${field}`] || ""),
            /\S/,
            `${locale}/${code}/${field}`,
          );
        }
        assert.match(
          String(
            dict[`service.paths.source.${COUNTRIES[code].sourceId}.label`] || "",
          ),
          /\S/,
          `${locale}/${code}/source`,
        );
      }
    }

    let built = 0;
    for (const professionId of PROFESSION_IDS) {
      for (const countryCode of expected) {
        for (const goal of GOAL_IDS) {
          const label = `${professionId}/${countryCode}/${goal}`;
          assert.deepEqual(
            validatePath(buildPath({ professionId, countryCode, goal })),
            [],
            label,
          );
          built += 1;
        }
      }
    }
    assert.equal(built, PROFESSION_IDS.length * expected.length * GOAL_IDS.length);
  },
};
