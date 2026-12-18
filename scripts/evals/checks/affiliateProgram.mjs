import assert from "node:assert/strict";
import {
  assertFilesExist,
  readText,
} from "../lib/checkUtils.mjs";

/**
 * Contract check for the affiliate money path (ADR 0014 D3/D5/D7, extended
 * by ADR 0018 D1-D4). Fast, deterministic and DB-free: verifies that
 * commissions are created inside the escrow release transaction with an
 * idempotent per-order guard, clawed back inside the refund transaction,
 * that the ledger kinds, payout threshold and monthly cron stay wired, that
 * the portal serializers stay PII-free (commissions and referrals), that
 * affiliate signup validates input before hashing, that a referred signup
 * queues exactly one PII-free referral_signup notification, and that /r/:code
 * serves Open Graph tags with the branded default image.
 * Behavioral coverage lives in server/tests/routes/affiliateProgram.e2e.test.js.
 */
export const affiliateProgramChecks = {
  async "affiliate-money-path"(repoRoot) {
    assertFilesExist(
      repoRoot,
      [
        "server/src/services/affiliateCommission.service.js",
        "server/src/modules/affiliates/affiliates.services.js",
        "server/src/modules/affiliates/affiliates.routes.js",
        "server/src/cron/affiliatePayout.cron.js",
        "server/src/database/migrations/versions/0021_affiliate_program.js",
        "server/tests/routes/affiliateProgram.e2e.test.js",
      ],
      "affiliate program files",
    );

    // 1. Commission creation is hooked into the release transaction.
    const escrow = readText(repoRoot, "server/src/services/escrow.service.js");
    assert.match(
      escrow,
      /affiliateCommissionService\.createAffiliateCommission\(/,
      "releaseOrderToPayout must create the affiliate commission",
    );
    assert.match(
      escrow,
      /createAffiliateCommission\([\s\S]{0,200}?transaction/,
      "the commission must be created inside the release transaction",
    );

    // 2. Clawback is hooked into the refund transaction.
    const refund = readText(repoRoot, "server/src/services/refund.service.js");
    assert.match(
      refund,
      /affiliateCommissionService\.clawbackAffiliateCommission\(/,
      "refundOrderToClient must claw back the commission",
    );
    assert.match(
      refund,
      /clawbackAffiliateCommission\([\s\S]{0,200}?transaction/,
      "the clawback must run inside the refund transaction",
    );

    // 3. The commission engine keeps its invariants.
    const commission = readText(
      repoRoot,
      "server/src/services/affiliateCommission.service.js",
    );
    assert.match(
      commission,
      /findOrCreate\(\{[\s\S]{0,80}?where: \{ orderId/,
      "commission creation must be idempotent per order (unique orderId guard)",
    );
    assert.match(
      commission,
      /profile\.status !== "active"/,
      "only active affiliates earn new commissions",
    );
    assert.match(
      commission,
      /kind: "affiliate_commission"/,
      "commissions must post an affiliate_commission ledger entry",
    );
    assert.match(
      commission,
      /orderGrossCents/,
      "commissions must snapshot the gross order amount",
    );
    assert.match(
      commission,
      /commissionRate/,
      "commissions must snapshot the rate",
    );

    // 4. Migration keeps the schema guards.
    const migration = readText(
      repoRoot,
      "server/src/database/migrations/versions/0021_affiliate_program.js",
    );
    assert.match(migration, /id: "0021_affiliate_program"/);
    assert.match(
      migration,
      /affiliate_commissions_order_id_unique/,
      "one commission per order must be enforced by a unique index",
    );
    assert.match(
      migration,
      /referred_by_affiliate_id/,
      "users must carry the referral attribution column",
    );
    assert.match(
      migration,
      /affiliate_commission/,
      "the ledger kind enum must include affiliate_commission",
    );
    assert.match(
      migration,
      /affiliate_payout/,
      "the ledger kind enum must include affiliate_payout",
    );

    // 5. Payout threshold and monthly cron stay wired.
    const serverConfig = readText(repoRoot, "server/src/configs/serverConfig.js");
    assert.match(
      serverConfig,
      /AFFILIATE_PAYOUT_MINIMUM_EUR[\s\S]{0,80}?\|\|\s*50/,
      "the EUR 50 payout threshold must stay configured",
    );
    const cron = readText(repoRoot, "server/src/cron/affiliatePayout.cron.js");
    assert.match(cron, /0 9 1 \* \*/, "the payout cron must run monthly on the 1st");
    assert.match(cron, /generateMonthlyPayoutBatches/);
    assert.match(cron, /queueMonthlySummaries/);

    // 6. The portal serializer stays PII-free and IBANs stay masked.
    const services = readText(
      repoRoot,
      "server/src/modules/affiliates/affiliates.services.js",
    );
    assert.match(
      services,
      /serviceTitle/,
      "the portal commission DTO must expose the service title",
    );
    assert.match(
      services,
      /maskIban/,
      "payout method responses must mask the IBAN",
    );
    assert.match(
      services,
      /validateSepaIban/,
      "payout method updates must validate a SEPA-zone IBAN",
    );

    // 7. Affiliate signup validates input before hashing (review fix).
    const authRoutes = readText(repoRoot, "server/src/modules/auth/auth.routes.js");
    assert.match(
      authRoutes,
      /"\/affiliate-signup",[\s\S]{0,200}?affiliateSignupValidators[\s\S]{0,80}?validateExpress/,
      "affiliate signup must mount its validator chain before the controller",
    );
    const authValidators = readText(
      repoRoot,
      "server/src/modules/auth/auth.validators.js",
    );
    assert.match(
      authValidators,
      /affiliateSignupValidators/,
      "the affiliate signup validator chain must exist",
    );

    // 8. ADR 0018 D1: the referrals endpoint exists and its serializer never
    // selects or returns client PII or identifiers.
    const routes = readText(
      repoRoot,
      "server/src/modules/affiliates/affiliates.routes.js",
    );
    assert.match(
      routes,
      /"\/portal\/referrals"[\s\S]{0,120}?authenticateJwt/,
      "the referrals endpoint must sit behind JWT authentication",
    );
    const referralsStart = services.indexOf("export async function listPortalReferrals");
    assert.notEqual(referralsStart, -1, "listPortalReferrals must exist");
    const referralsEnd = services.indexOf("\nexport ", referralsStart + 1);
    const referralsSource = services.slice(
      referralsStart,
      referralsEnd === -1 ? undefined : referralsEnd,
    );
    assert.doesNotMatch(
      referralsSource,
      /email|firstName|lastName/,
      "the referrals serializer must never touch client PII fields",
    );
    assert.doesNotMatch(
      referralsSource,
      /id:\s*user\.id/,
      "the referrals serializer must not expose the referred client's user id",
    );
    assert.match(
      referralsSource,
      /attributes:\s*\[[^\]]*"createdAt"[^\]]*\]/,
      "the referrals query must select only non-PII columns",
    );

    // 9. ADR 0018 D3: exactly one PII-free referral_signup notification per
    // attributed signup, wired constant -> handler -> signup hook.
    const constants = readText(repoRoot, "server/src/configs/constants.js");
    assert.match(
      constants,
      /REFERRAL_SIGNUP:\s*"affiliate\.referral_signup"/,
      "the affiliate.referral_signup event constant must exist",
    );
    const handlersIndex = readText(
      repoRoot,
      "server/src/jobs/processors/notification.handlers/index.js",
    );
    assert.match(
      handlersIndex,
      /affiliate\.referral_signup\.js/,
      "the referral_signup handler must be registered",
    );
    const userServices = readText(
      repoRoot,
      "server/src/modules/user/user.services.js",
    );
    assert.match(
      userServices,
      /NOTIFICATION_EVENTS\.AFFILIATE\.REFERRAL_SIGNUP,[\s\S]{0,120}?\{\s*affiliateProfileId:\s*referredByAffiliateId,?\s*\}/,
      "the signup hook must queue referral_signup with only the affiliateProfileId (no client PII)",
    );

    // 10. ADR 0018 D4: /r/:code serves crawler-readable Open Graph tags with
    // the branded default image; invalid codes fall through to the SPA.
    const appSource = readText(repoRoot, "server/src/app.js");
    assert.match(
      appSource,
      /app\.get\("\/r\/:code",\s*referralSharePreview\)/,
      "the /r/:code share-preview route must be mounted",
    );
    assert.match(appSource, /property="og:title/, "OG title tag must be rendered");
    assert.match(
      appSource,
      /name="twitter:card" content="summary_large_image/,
      "the twitter summary_large_image card must be rendered",
    );
    assert.match(
      appSource,
      /\/og\/referral-default\.png/,
      "the branded default OG image must be referenced",
    );
  },
};
