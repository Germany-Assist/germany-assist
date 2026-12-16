import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  assertFilesExist,
  fileExists,
  importRepoModule,
  readText,
  runNode,
  walkSourceFiles,
} from "../lib/checkUtils.mjs";

const FORBIDDEN_PAYMENT_CLAIMS = /(?:\bescrow\b|treuhand|الضمان|stripe connect)/i;

function collectLocaleStrings(messages, keyPattern = null) {
  const values = [];
  for (const [key, value] of Object.entries(messages || {})) {
    if (keyPattern && !keyPattern.test(key)) continue;
    if (typeof value === "string") values.push({ key, value });
  }
  return values;
}

export const productChecks = {
  async "payment-copy-truthful"(repoRoot) {
    for (const language of ["en", "de", "ar"]) {
      const providerModule = await importRepoModule(
        repoRoot,
        `client/src/i18n/locales/${language}/provider.js`,
      );
      const provider = providerModule.default || providerModule;
      const offenders = collectLocaleStrings(provider).filter(({ value }) =>
        FORBIDDEN_PAYMENT_CLAIMS.test(value),
      );
      assert.equal(
        offenders.length,
        0,
        `${language}/provider copy still claims escrow: ${offenders
          .slice(0, 5)
          .map((entry) => entry.key)
          .join(", ")}`,
      );

      const publicModule = await importRepoModule(
        repoRoot,
        `client/src/i18n/locales/${language}/public.js`,
      );
      const publicMessages = publicModule.default || publicModule;
      const homeKeys = /^public\.(?:home|hero|discover|trust)\./;
      const homeOffenders = collectLocaleStrings(publicMessages, homeKeys).filter(
        ({ value }) =>
          FORBIDDEN_PAYMENT_CLAIMS.test(value) || /guaranteed/i.test(value),
      );
      assert.equal(
        homeOffenders.length,
        0,
        `${language}/public home copy makes forbidden claims: ${homeOffenders
          .map((entry) => entry.key)
          .join(", ")}`,
      );
    }

    const homeFiles = walkSourceFiles(
      path.join(repoRoot, "client/src/features/home"),
    );
    for (const file of homeFiles) {
      const source = fs.readFileSync(file, "utf8");
      assert.ok(
        !FORBIDDEN_PAYMENT_CLAIMS.test(source),
        `${path.relative(repoRoot, file)} must not use escrow wording`,
      );
    }
  },

  async "guest-home-guards"(repoRoot) {
    const specs = [
      "client/e2e/guest-home-copy.spec.js",
      "client/e2e/guest-home-discovery.spec.js",
      "client/e2e/guest-home-header.spec.js",
      "client/e2e/guest-home-hero.spec.js",
      "client/e2e/guest-home-path.spec.js",
      "client/e2e/consent-banner.spec.js",
    ];
    assertFilesExist(repoRoot, specs, "guest home E2E specs");
    for (const spec of specs) {
      const stat = fs.statSync(path.join(repoRoot, spec));
      assert.ok(stat.size > 500, `${spec} looks empty`);
    }
    const clientPkg = JSON.parse(readText(repoRoot, "client/package.json"));
    assert.match(clientPkg.scripts?.["test:e2e:ui"] || "", /playwright test/);
  },

  async "provider-a11y-guards"(repoRoot) {
    const specs = [
      "client/e2e/provider-accessibility.spec.js",
      "client/e2e/provider-dashboard-a11y.spec.js",
      "client/e2e/provider-design-audit.spec.js",
      "client/e2e/provider-primitives-a11y.spec.js",
      "client/e2e/provider-shell-a11y.spec.js",
      "client/e2e/provider-orders-a11y.spec.js",
      "client/e2e/provider-finance-a11y.spec.js",
      "client/e2e/provider-events-a11y.spec.js",
      "client/e2e/provider-notifications-a11y.spec.js",
      "client/e2e/provider-settings-verification-a11y.spec.js",
      "client/e2e/provider-order-detail-a11y.spec.js",
      "client/e2e/provider-residual-a11y.spec.js",
      "client/e2e/provider-services-a11y.spec.js",
      "client/e2e/support/providerAudit.js",
    ];
    assertFilesExist(repoRoot, specs, "provider accessibility specs");
    const audit = readText(repoRoot, "client/e2e/support/providerAudit.js");
    assert.match(audit, /overflow|contrast|target|font/i);

    const tinyFont =
      /fontSize:\s*["'](?:9|10)(?:\.\d+)?px["']|fontSize:\s*(?:9|10)\b|font-size:\s*(?:9|10)(?:\.\d+)?px|text-\[(?:9|10)(?:\.\d+)?px\]/;
    const dirs = [
      path.join(repoRoot, "client/src/features/updatedDashboard"),
      path.join(repoRoot, "client/src/features/dashboard-shell"),
    ];
    for (const dir of dirs) {
      for (const file of walkSourceFiles(dir)) {
        const source = fs.readFileSync(file, "utf8");
        assert.ok(
          !tinyFont.test(source),
          `${path.relative(repoRoot, file)} ships informational text below 11px`,
        );
      }
    }
  },

  async "event-limits"(repoRoot) {
    const constants = await importRepoModule(
      repoRoot,
      "server/src/modules/events/event.constants.js",
    );
    assert.equal(constants.MAX_EVENT_ATTENDEES, 500);
    assert.equal(constants.effectiveEventCapacity(2000), 500);
    assert.equal(constants.effectiveEventCapacity(50), 50);
    assert.equal(constants.effectiveEventCapacity("bad"), 0);

    const time = await importRepoModule(
      repoRoot,
      "server/src/modules/events/eventTime.util.js",
    );
    assert.equal(time.isValidTimeRange("09:00", "10:00"), true);
    assert.equal(time.isValidTimeRange("10:00", "10:00"), false);
    assert.equal(time.isValidTimeRange("23:30", "00:15"), false);
    assert.equal(time.defaultEndTime("09:00"), "10:00");
    assert.equal(time.defaultEndTime("23:30"), "23:59");

    const validator = readText(
      repoRoot,
      "server/src/modules/events/event.validator.js",
    );
    assert.match(validator, /MAX_EVENT_ATTENDEES/);
    assert.match(validator, /cannot cross midnight/i);
    const services = readText(
      repoRoot,
      "server/src/modules/events/event.services.js",
    );
    assert.match(services, /isRecorded:\s*true/);
    assert.match(services, /if \(updates\.isRecorded === false\)/);
    assert.match(
      services,
      /includeLink \|\| isOwner \? \{ eventLink: plain\.eventLink \} : \{\}/,
    );
    assert.match(
      services,
      /recordingAvailable \? plain\.recordingUrl : null/,
    );
    const form = readText(
      repoRoot,
      "client/src/features/events/EventFormFields.jsx",
    );
    assert.match(form, /max=\{500\}/);
  },

  async "i18n-parity"(repoRoot) {
    const script = "client/scripts/check-i18n.mjs";
    assertFilesExist(repoRoot, [script], "i18n check script");
    const result = runNode(repoRoot, script);
    assert.equal(
      result.status,
      0,
      `i18n check failed:\n${result.stderr || result.stdout}`.trim(),
    );
    const workflow = readText(repoRoot, ".github/workflows/deploy.yml");
    assert.match(workflow, /npm run i18n:check --prefix client/);
    const agents = readText(repoRoot, "AGENTS.md");
    assert.match(agents, /DE and AR|EN\/DE\/AR/);
  },

  async "documentation-surfaces"(repoRoot) {
    assertFilesExist(
      repoRoot,
      [
        "client/src/features/documentation/adminDocs.js",
        "client/src/features/documentation/providerDocs.js",
        "client/src/features/documentation/ActionDocs.jsx",
        "client/e2e/admin-docs.spec.js",
        "client/e2e/provider-guide.spec.js",
      ],
      "documentation surfaces",
    );
    const routes = readText(repoRoot, "client/src/config/routesConfig.js");
    assert.match(routes, /path:\s*"documentation"/);
    assert.match(routes, /path:\s*"guide"/);
    for (const language of ["en", "de", "ar"]) {
      const admin = await importRepoModule(
        repoRoot,
        `client/src/i18n/locales/${language}/admin.js`,
      );
      const adminMessages = admin.default || admin;
      const adminDocsKeys = Object.keys(adminMessages).filter((key) =>
        key.startsWith("admin.docs."),
      );
      assert.ok(
        adminDocsKeys.length >= 100,
        `${language}/admin docs keys missing (${adminDocsKeys.length})`,
      );
      const provider = await importRepoModule(
        repoRoot,
        `client/src/i18n/locales/${language}/provider.js`,
      );
      const providerMessages = provider.default || provider;
      const providerDocsKeys = Object.keys(providerMessages).filter((key) =>
        key.startsWith("provider.docs."),
      );
      assert.ok(
        providerDocsKeys.length >= 100,
        `${language}/provider docs keys missing (${providerDocsKeys.length})`,
      );
    }
    const agents = readText(repoRoot, "AGENTS.md");
    assert.match(agents, /Documentation is part of the feature/);
    assert.ok(fileExists(repoRoot, "client/src/features/documentation"));
  },
};
