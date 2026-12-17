import assert from "node:assert/strict";
import {
  assertFilesExist,
  importRepoModule,
  readText,
} from "../lib/checkUtils.mjs";

/**
 * Contract check for the account deletion grace-period flow.
 * Fast, deterministic and DB-free: verifies the fixed 14-day window,
 * server-side precondition enforcement, anonymization worker, admin-only
 * dashboard/route/notification wiring, truthful locale copy and test coverage.
 */
export const accountDeletionChecks = {
  async "account-deletion-grace-period"(repoRoot) {
    assertFilesExist(
      repoRoot,
      [
        "server/src/database/migrations/versions/0015_account_deletion_requests.js",
        "server/src/database/models/accountDeletionRequest.js",
        "server/src/modules/accountDeletion/accountDeletion.constants.js",
        "server/src/modules/accountDeletion/accountDeletion.service.js",
        "server/src/modules/accountDeletion/accountDeletion.controller.js",
        "server/src/modules/accountDeletion/accountDeletion.routes.js",
        "server/src/modules/accountDeletion/accountDeletion.validators.js",
        "server/src/cron/accountDeletion.cron.js",
        "server/src/services/email/templates/accountDeletionEmailTemplates.js",
        "client/src/features/profile/AccountDeletionSection.jsx",
        "client/src/features/profile/AccountDeletionBanner.jsx",
        "client/src/features/Dashboard/tabs/admin/AdminAccountDeletions.jsx",
        "client/src/features/Dashboard/tabs/admin/AdminAccountDeletionDetail.jsx",
        "client/src/api/accountDeletionApi.js",
        "client/src/api/adminAccountDeletionApi.js",
        "server/tests/routes/accountDeletion.e2e.test.js",
        "client/e2e/account-deletion.spec.js",
      ],
      "account deletion files",
    );

    const constants = await importRepoModule(
      repoRoot,
      "server/src/modules/accountDeletion/accountDeletion.constants.js",
    );
    assert.equal(constants.ACCOUNT_DELETION_GRACE_PERIOD_DAYS, 14);
    assert.equal(constants.ACCOUNT_DELETION_GRACE_PERIOD_HOURS, 336);
    assert.equal(constants.ACCOUNT_DELETION_REMINDER_HOURS, 48);
    assert.deepEqual(constants.ACCOUNT_DELETION_STATUSES, [
      "scheduled",
      "blocked",
      "cancelled",
      "completed",
    ]);
    assert.deepEqual(constants.ACCOUNT_DELETION_REASON_CATEGORIES, [
      "no_longer_needed",
      "privacy_concern",
      "too_expensive",
      "switched_service",
      "other",
    ]);

    const service = readText(
      repoRoot,
      "server/src/modules/accountDeletion/accountDeletion.service.js",
    );
    assert.match(
      service,
      /ACCOUNT_DELETION_GRACE_PERIOD_HOURS \* 60 \* 60 \* 1000/,
      "scheduledFor must use the fixed 336-hour grace constant",
    );
    assert.match(service, /export async function computeBlockers/);
    assert.match(service, /export async function submitAccountDeletion/);
    const anonymizeModule = readText(
      repoRoot,
      "server/src/modules/accountDeletion/accountDeletion.anonymize.js",
    );
    assert.match(
      `${service}\n${anonymizeModule}`,
      /export async function anonymizeAccount/,
      "account deletion must export an anonymizeAccount implementation",
    );
    assert.match(service, /export async function processDueDeletions/);
    assert.match(service, /export async function sendDeletionReminders/);
    assert.match(
      service,
      /error\.blockers = Array\.from\(blockers\)/,
      "submit must reject with the server-side blocker list",
    );
    assert.match(
      service,
      /ACCOUNT_DELETION_ADMIN_URL/,
      "admin notifications must link to the account-deletions dashboard",
    );
    assert.match(service, /category:\s*["']account["']/);
    assert.match(service, /tag:\s*["']account_deletion["']/);
    assert.match(service, /password/);
    assert.match(service, /emailCode/);
    assert.match(service, /totpCode/);
    assert.match(service, /confirmationPhrase/);
    assert.match(
      `${service}\n${anonymizeModule}`,
      /deleted-\$\{/,
      "anonymization must use a deleted-<id>@deleted.invalid email",
    );
    assert.match(`${service}\n${anonymizeModule}`, /tokenVersion/);
    // Admin actions must never shorten the grace period or execute deletion.
    assert.ok(
      !/POST\s*\/[^\n]*approve/i.test(service),
      "admins must not be able to approve deletion",
    );

    const controller = readText(
      repoRoot,
      "server/src/modules/accountDeletion/accountDeletion.controller.js",
    );
    assert.match(controller, /ADMIN_ROLES/);
    assert.match(
      controller,
      /error\.httpCode \|\| 409/,
      "blocker responses must return 409 by default",
    );

    const routes = readText(
      repoRoot,
      "server/src/modules/accountDeletion/accountDeletion.routes.js",
    );
    for (const endpoint of [
      '"/precheck"',
      '"/reauth-code"',
      '"/cancel"',
      '"/:id/cancel"',
      '"/:id/note"',
    ]) {
      assert.ok(
        routes.includes(endpoint),
        `missing account deletion route ${endpoint}`,
      );
    }
    assert.match(routes, /userAccountDeletionRouter\.get/);
    assert.match(routes, /userAccountDeletionRouter\.post/);
    assert.match(routes, /adminAccountDeletionRouter\.get/);
    assert.match(routes, /adminAccountDeletionRouter\.post/);
    const appRoutes = readText(repoRoot, "server/src/routes/index.routes.js");
    assert.match(appRoutes, /\.use\("\/user\/account-deletion"/);
    assert.match(appRoutes, /\.use\("\/admin\/account-deletions"/);

    const migration = readText(
      repoRoot,
      "server/src/database/migrations/versions/0015_account_deletion_requests.js",
    );
    assert.match(migration, /is_deactivated/);
    assert.match(migration, /is_final_balance/);
    assert.match(migration, /account_deletion_requests/);
    assert.match(migration, /UNIQUE INDEX/);
    assert.match(migration, /status IN \('scheduled', 'blocked'\)/);
    assert.match(migration, /reason_category/);
    assert.match(migration, /scheduled_for/);
    assert.match(migration, /admin_note/);

    const cron = readText(repoRoot, "server/src/cron/accountDeletion.cron.js");
    assert.match(cron, /cron\.schedule\("0 0 \* \* \* \*"/);
    assert.match(cron, /processDueDeletions/);
    assert.match(cron, /sendDeletionReminders/);
    const cronIndex = readText(repoRoot, "server/src/cron/index.js");
    assert.match(cronIndex, /accountDeletionCron/);

    const notifUtil = readText(
      repoRoot,
      "server/src/utils/notification.util.js",
    );
    assert.match(notifUtil, /NOTIFICATION_CATEGORIES[\s\S]*"account"/);
    const notifServices = readText(
      repoRoot,
      "server/src/modules/notification/notification.services.js",
    );
    assert.match(notifServices, /"account-deletions"/);
    assert.match(notifServices, /ADMIN_DASHBOARD_TABS/);
    assert.match(notifServices, /SUPER_ADMIN_DASHBOARD_TABS/);

    const payoutServices = readText(
      repoRoot,
      "server/src/modules/payouts/payout.services.js",
    );
    assert.match(payoutServices, /isFinalBalance/);
    assert.match(
      payoutServices,
      /AccountDeletionRequest/,
      "final-balance withdrawal must be gated on an active deletion request",
    );
    assert.match(payoutServices, /computeBlockers/);

    const jwt = readText(repoRoot, "server/src/middlewares/jwt.middleware.js");
    assert.match(jwt, /isDeactivated/);
    assert.match(jwt, /\/api\/user\/account-deletion\/cancel/);

    const routesConfig = readText(
      repoRoot,
      "client/src/config/routesConfig.js",
    );
    assert.match(
      routesConfig,
      /path:\s*"account-deletions"[\s\S]{0,260}roles:\s*\[\s*"admin",\s*"super_admin"\s*\]/,
      "/dashboard/account-deletions must be admin/super_admin only",
    );
    assert.match(routesConfig, /AdminAccountDeletions/);
    assert.match(routesConfig, /AdminAccountDeletionDetail/);

    const navConfig = readText(
      repoRoot,
      "client/src/features/dashboard-shell/navConfig.js",
    );
    assert.match(navConfig, /"Account deletions"/);

    const clientProfile = readText(
      repoRoot,
      "client/src/features/Dashboard/tabs/client/ClientProfile.jsx",
    );
    assert.match(clientProfile, /AccountDeletionSection/);
    const providerProfile = readText(
      repoRoot,
      "client/src/features/updatedDashboard/pages/Profile.jsx",
    );
    assert.match(providerProfile, /AccountDeletionSection/);
    const adminProfile = readText(
      repoRoot,
      "client/src/features/Dashboard/tabs/admin/AdminProfile.jsx",
    );
    assert.match(adminProfile, /AccountDeletionSection/);
    const clientLayout = readText(
      repoRoot,
      "client/src/pages/DashboardPage.jsx",
    );
    assert.match(clientLayout, /AccountDeletionBanner/);
    const providerLayout = readText(
      repoRoot,
      "client/src/features/updatedDashboard/UpdatedDashboardLayout.jsx",
    );
    assert.match(providerLayout, /AccountDeletionBanner/);

    const adminDocs = readText(
      repoRoot,
      "client/src/features/documentation/adminDocs.js",
    );
    assert.match(adminDocs, /account-deletions/);
    const adminDocsKeys = readText(
      repoRoot,
      "client/src/i18n/locales/en/admin.js",
    );
    assert.match(adminDocsKeys, /admin\.docs\.accountDeletions\.title/);
    assert.match(adminDocsKeys, /admin\.accountDeletions\./);

    for (const language of ["en", "de", "ar"]) {
      const locale = await importRepoModule(
        repoRoot,
        `client/src/i18n/locales/${language}/accountDeletion.js`,
      );
      const messages = locale.default || locale;
      assert.ok(
        Object.keys(messages).length >= 80,
        `${language} account deletion copy is incomplete`,
      );
      const copy = Object.values(messages).join(" ").toLowerCase();
      assert.ok(
        copy.includes("14"),
        `${language} copy must state the 14-day grace period`,
      );
      assert.ok(
        !/gdpr compliant|fully compliant|instantly erased|deleted immediately and permanently/.test(
          copy,
        ),
        `${language} copy must not claim instant/complete erasure or GDPR compliance`,
      );
      assert.ok(
        Object.prototype.hasOwnProperty.call(
          messages,
          "accountDeletion.reason.sensitiveWarning",
        ),
        `${language} copy must warn users not to include unnecessary sensitive details`,
      );
    }
    const enCopy = readText(
      repoRoot,
      "client/src/i18n/locales/en/accountDeletion.js",
    );
    assert.match(enCopy, /DELETE MY ACCOUNT/);
    const deCopy = readText(
      repoRoot,
      "client/src/i18n/locales/de/accountDeletion.js",
    );
    assert.match(deCopy, /MEIN KONTO LÖSCHEN/);
    const arCopy = readText(
      repoRoot,
      "client/src/i18n/locales/ar/accountDeletion.js",
    );
    assert.match(arCopy, /حذف حسابي/);

    const finalBalanceApi = readText(
      repoRoot,
      "client/src/api/accountDeletionApi.js",
    );
    assert.match(finalBalanceApi, /isFinalBalance:\s*true/);

    const serverTest = readText(
      repoRoot,
      "server/tests/routes/accountDeletion.e2e.test.js",
    );
    assert.match(serverTest, /processDueDeletions/);
    assert.match(serverTest, /anonymizeAccount|deleted-\$\{/);
    assert.match(serverTest, /409/);
    assert.match(serverTest, /admin\/account-deletions/);

    const browserSpec = readText(
      repoRoot,
      "client/e2e/account-deletion.spec.js",
    );
    assert.match(browserSpec, /account-deletion|accountDeletion|Danger zone/);
    assert.match(browserSpec, /dashboard\/account-deletions/);
  },
};
