import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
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

    // ADR-ENG-EVENTS-RECORDING-01 D3: recording URLs are HTTPS-only. The
    // server validator must not fall back to the generic isURL() for
    // recordingUrl on either create or update, and the client must mirror
    // the same rule in the quick add and the shared event form.
    assert.match(validator, /url\.protocol === "https:"/);
    assert.doesNotMatch(validator, /urlValidator\(\s*"recordingUrl"/);
    const strictRecordingUses =
      validator.match(/httpsUrlValidator\(\s*"recordingUrl"/g) || [];
    assert.equal(
      strictRecordingUses.length,
      2,
      "create and update validators must both enforce HTTPS recording URLs",
    );

    const eventUtils = readText(
      repoRoot,
      "client/src/features/events/eventUtils.js",
    );
    assert.match(eventUtils, /isHttpsRecordingUrl/);
    assert.match(eventUtils, /url\.protocol === "https:"/);

    const quickAdd = readText(
      repoRoot,
      "client/src/features/events/RecordingQuickAdd.jsx",
    );
    assert.match(quickAdd, /isHttpsRecordingUrl/);
    assert.doesNotMatch(
      quickAdd,
      /http:\/\//,
      "RecordingQuickAdd must not accept plain http:// recording URLs",
    );

    const formUtils = readText(
      repoRoot,
      "client/src/features/events/eventFormUtils.js",
    );
    assert.match(formUtils, /isHttpsRecordingUrl\(recordingUrl\)/);

    // Behavioral proof at the enforcement point: run the real update
    // validator chains against mock requests. express-validator is a server
    // dependency installed before the evals run in CI; the client helper
    // cannot be imported here (Vite-only imports), so the server chains are
    // the executable assertion that http:// and malformed values are rejected
    // while https:// is accepted.
    const serverRequire = createRequire(
      path.join(repoRoot, "server/package.json"),
    );
    const { validationResult } = serverRequire("express-validator");
    const validatorModule = await importRepoModule(
      repoRoot,
      "server/src/modules/events/event.validator.js",
    );
    const recordingErrorPaths = async (recordingUrl) => {
      const req = { body: { recordingUrl } };
      for (const chain of validatorModule.updateEventValidator) {
        await chain.run(req);
      }
      return validationResult(req)
        .array()
        .map((error) => error.path);
    };
    for (const rejected of [
      "http://example.com/rec",
      "not-a-url",
      "ftp://example.com/rec",
      "example.com/rec",
    ]) {
      const paths = await recordingErrorPaths(rejected);
      assert.ok(
        paths.includes("recordingUrl"),
        `update validator must reject recordingUrl "${rejected}", got ${JSON.stringify(paths)}`,
      );
    }
    const acceptedPaths = await recordingErrorPaths(
      "https://example.com/rec",
    );
    assert.ok(
      !acceptedPaths.includes("recordingUrl"),
      `update validator must accept an https recordingUrl, got ${JSON.stringify(acceptedPaths)}`,
    );

    // Truthful copy: recording error messages and the provider guide must
    // never claim plain http:// recording links are accepted. ("https://"
    // does not contain the literal "http://".)
    for (const language of ["en", "de", "ar"]) {
      const providerModule = await importRepoModule(
        repoRoot,
        `client/src/i18n/locales/${language}/provider.js`,
      );
      const provider = providerModule.default || providerModule;
      for (const key of [
        "provider.events.recordingUrlInvalid",
        "provider.events.validation.recording",
        "provider.docs.events.s7Text",
      ]) {
        const value = provider[key];
        assert.ok(
          typeof value === "string" && value.length > 0,
          `${language} is missing ${key}`,
        );
        assert.doesNotMatch(
          value,
          /http:\/\//,
          `${language}/${key} still claims http:// recording links are accepted`,
        );
      }
      const adminModule = await importRepoModule(
        repoRoot,
        `client/src/i18n/locales/${language}/admin.js`,
      );
      const admin = adminModule.default || adminModule;
      const adminRecording = admin["admin.events.validation.recording"];
      assert.ok(
        typeof adminRecording === "string" && adminRecording.length > 0,
        `${language} is missing admin.events.validation.recording`,
      );
      assert.doesNotMatch(
        adminRecording,
        /http:\/\//,
        `${language}/admin.events.validation.recording still claims http:// recording links are accepted`,
      );
    }
  },

  async "service-profile-guards"(repoRoot) {
    const specs = [
      "client/e2e/service-profile-roles-states.spec.js",
      "client/e2e/service-profile-reviews.spec.js",
      "client/e2e/service-profile-booking.spec.js",
      "client/e2e/service-profile-consent-chrome.spec.js",
      "client/e2e/service-profile-copy.spec.js",
    ];
    assertFilesExist(repoRoot, specs, "service profile E2E specs");
    for (const spec of specs) {
      const stat = fs.statSync(path.join(repoRoot, spec));
      assert.ok(stat.size > 500, `${spec} looks empty`);
    }

    const requiredKeys = [
      "service.profile.ownerBanner",
      "service.profile.ownerWorkspace",
      "service.profile.adminPreview",
      "service.profile.clientOnlyNote",
      "service.profile.accountError",
      "service.profile.bookingStepsTitle",
      "service.profile.bookingStepProtect",
      "service.profile.bookingStepAccept",
      "service.profile.bookingStepConfirm",
      "service.profile.termsLink",
      "service.profile.requirementsTitle",
      "service.profile.formatLabel",
      "service.profile.specialisationLabel",
      "service.profile.providerView",
      "service.profile.messageProviderOrder",
      "service.profile.reviewsTitle",
      "service.profile.loadErrorBody",
      "service.profile.browseServices",
      "service.booking.signInKeep",
      "service.booking.selectedOptionAria",
      "service.booking.changeOption",
      "service.booking.optionSheetTitle",
      "service.booking.panelAria",
      "service.booking.checkingAccess",
      "service.booking.accessCheckError",
      "service.booking.deliveryLabel",
      "service.review.listUnavailable",
    ];
    const forbiddenServiceCopy =
      /(?:\bescrow\b|treuhand|الضمان|\(s\)|\bday\(s\)|Tag\(en\)|Internal server error|Improper Role|Providers cannot start an enquiry)/i;
    for (const language of ["en", "de", "ar"]) {
      const serviceModule = await importRepoModule(
        repoRoot,
        `client/src/i18n/locales/${language}/service.js`,
      );
      const serviceMessages = serviceModule.default || serviceModule;
      const publicModule = await importRepoModule(
        repoRoot,
        `client/src/i18n/locales/${language}/public.js`,
      );
      const publicMessages = publicModule.default || publicModule;
      for (const key of requiredKeys) {
        assert.ok(
          typeof serviceMessages[key] === "string" &&
            serviceMessages[key].trim().length > 0,
          `${language}/service copy is missing ${key}`,
        );
      }
      assert.equal(
        serviceMessages["service.profile.bookingStepProtect"],
        publicMessages["public.trust.protectedBody"],
        `${language}/service protected-payment wording must match public.trust.protectedBody`,
      );
      const offenders = Object.entries(serviceMessages).filter(
        ([key, value]) =>
          /^service\.(?:profile|booking|review)\./.test(key) &&
          typeof value === "string" &&
          forbiddenServiceCopy.test(value),
      );
      assert.equal(
        offenders.length,
        0,
        `${language}/service profile copy contains forbidden or untranslated text: ${offenders
          .slice(0, 5)
          .map(([key]) => key)
          .join(", ")}`,
      );
    }

    const serviceProfile = readText(
      repoRoot,
      "client/src/features/service/serviceProfile/ServiceProfile.jsx",
    );
    assert.match(serviceProfile, /id="main-content"/);
    assert.match(serviceProfile, /FooterSection/);
    assert.match(serviceProfile, /service\.profile\.ownerBanner/);
    assert.match(serviceProfile, /localizeCategoryLabel/);
    const booking = readText(
      repoRoot,
      "client/src/features/service/serviceProfile/BookingSidebar.jsx",
    );
    assert.match(booking, /useSearchParams/);
    assert.match(booking, /service\.profile\.bookingStepsTitle/);
    assert.match(booking, /service\.booking\.optionSheetTitle/);
    assert.match(booking, /service\.booking\.changeOption/);
    const reviews = readText(
      repoRoot,
      "client/src/features/service/serviceProfile/ReviewComponent.jsx",
    );
    assert.match(reviews, /service\.profile\.reviewsTitle/);
    assert.match(reviews, /service\.review\.listUnavailable/);
    const consent = readText(
      repoRoot,
      "client/src/features/analytics/components/ConsentBanner.jsx",
    );
    assert.ok(
      consent.includes("^\\/service\\/[^/]+\\/?$"),
      "ConsentBanner must scope the mobile offset to /service/:id (with optional trailing slash)",
    );
    assert.match(
      consent,
      /bottom-\[calc\(\d+px\+0\.75rem\+env\(safe-area-inset-bottom\)\)\]/,
      "ConsentBanner must offset above the mobile booking bar on service routes",
    );
    const apiHelpers = readText(repoRoot, "client/src/api/clientUserApis.js");
    assert.match(apiHelpers, /owned-service/);

    const serviceServices = readText(
      repoRoot,
      "server/src/modules/service/service.services.js",
    );
    assert.match(serviceServices, /getActiveReviewSummary/);
    const reviewController = readText(
      repoRoot,
      "server/src/modules/review/review.controller.js",
    );
    assert.match(
      reviewController,
      /recomputeServiceReviewAggregates/,
      "Review writes must recompute service aggregates from active rows",
    );
    const ordersRoutes = readText(
      repoRoot,
      "server/src/modules/order/orders.routes.js",
    );
    const ownedRouteIndex = ordersRoutes.indexOf(
      '"/client/owned-service/:serviceId"',
    );
    const orderDetailRouteIndex = ordersRoutes.indexOf('"/client/:orderId"');
    assert.ok(ownedRouteIndex >= 0, "owned-service route is missing");
    assert.ok(
      ownedRouteIndex < orderDetailRouteIndex,
      "owned-service route must be registered before /client/:orderId",
    );
    assertFilesExist(
      repoRoot,
      [
        "server/src/database/migrations/versions/0013_recompute_service_review_aggregates.js",
        "server/tests/routes/ownedService.e2e.test.js",
        "server/tests/routes/serviceProfileAggregates.e2e.test.js",
      ],
      "service profile server guards",
    );
    const devSeed = readText(
      repoRoot,
      "server/src/database/seeds/devAccounts.seed.js",
    );
    assert.ok(
      !/rating:\s*def\.rating\s*\?\?/.test(devSeed),
      "devAccounts seed must not hard-code arbitrary service ratings",
    );
    assert.match(devSeed, /recomputeServiceReviewAggregates/);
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
