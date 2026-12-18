import { Op } from "sequelize";
import {
  daysAgo,
  destroyRows,
  isBefore,
  isLegalHold,
  normalizeDestroyCount,
  toDateOnly,
  zeroCounts,
} from "./retention.helpers.js";

export const SENSITIVE_CATEGORIES = Object.freeze([
  "verification_credentials",
  "call_recordings",
  "support_reports",
  "event_content",
  "unverified_accounts",
]);

function idSet(rows) {
  return new Set(
    rows
      .map((row) => row?.id)
      .filter((id) => id !== undefined && id !== null)
      .map(String),
  );
}

async function purgeVerificationCredentials({
  models,
  config,
  now,
  dryRun,
  deleteObject,
}) {
  const cutoff = daysAgo(now, config.verificationDocsDays);
  const requests = await models.VerificationRequest.findAll({
    where: {
      status: { [Op.in]: ["approved", "rejected"] },
      updatedAt: { [Op.lt]: cutoff },
    },
  });
  const decidedOld = requests.filter(
    (request) =>
      ["approved", "rejected"].includes(request.status) &&
      isBefore(request.updatedAt ?? request.createdAt, cutoff),
  );
  if (!decidedOld.length) return zeroCounts();

  const requestIds = decidedOld
    .map((request) => request.id)
    .filter((id) => id !== undefined && id !== null);
  if (!requestIds.length) return zeroCounts();
  const requestIdSet = new Set(requestIds.map(String));
  const heldRequestIds = new Set(
    decidedOld
      .filter((request) => isLegalHold(request))
      .map((request) => String(request.id)),
  );

  const links = await models.VerificationRequestAsset.findAll({
    where: { verificationRequestId: { [Op.in]: requestIds } },
  });
  const relevantLinks = links.filter((link) =>
    requestIdSet.has(String(link.verificationRequestId)),
  );
  if (!relevantLinks.length) return zeroCounts();

  const heldAssetIds = new Set();
  for (const link of relevantLinks) {
    if (heldRequestIds.has(String(link.verificationRequestId))) {
      heldAssetIds.add(String(link.assetId));
    }
  }
  const assetIds = [
    ...new Set(
      relevantLinks
        .map((link) => link.assetId)
        .filter((id) => id !== undefined && id !== null)
        .map(String),
    ),
  ];
  const assets = await models.Asset.findAll({
    where: { id: { [Op.in]: assetIds } },
  });
  const assetById = new Map(assets.map((asset) => [String(asset.id), asset]));

  const targetAssets = [];
  let skipped = 0;
  for (const assetId of assetIds) {
    const asset = assetById.get(assetId);
    if (!asset) continue;
    if (heldAssetIds.has(assetId)) {
      skipped += 1;
      continue;
    }
    targetAssets.push(asset);
  }
  const found = targetAssets.length + skipped;
  let deleted = 0;

  if (!dryRun) {
    for (const asset of targetAssets) {
      const keySource = asset.key || asset.url || "";
      if (asset.isLocal !== false && keySource) {
        await deleteObject(keySource);
      }
      await models.VerificationRequestAsset.destroy({
        where: { assetId: asset.id },
        force: true,
      });
      const result = await models.Asset.destroy({
        where: { id: asset.id },
        force: true,
      });
      deleted += normalizeDestroyCount(result, 1);
    }
  }
  return { ...zeroCounts(), found, deleted, skipped };
}

async function purgeCallRecordings({
  models,
  config,
  now,
  dryRun,
  deleteObject,
}) {
  const cutoff = daysAgo(now, config.callRecordingDays);
  const rows = await models.CallRecording.findAll({
    where: { createdAt: { [Op.lt]: cutoff } },
  });
  const candidates = rows.filter((row) => isBefore(row.createdAt, cutoff));
  if (!candidates.length) return zeroCounts();

  const callIds = [
    ...new Set(
      candidates
        .map((row) => row.callId)
        .filter((id) => id !== undefined && id !== null),
    ),
  ];
  let calls = [];
  if (models.Call && callIds.length) {
    calls = await models.Call.findAll({
      where: { id: { [Op.in]: callIds } },
    });
  }
  const callById = new Map(calls.map((call) => [String(call.id), call]));
  const orderIds = [
    ...new Set(
      calls
        .map((call) => call.orderId)
        .filter((id) => id !== undefined && id !== null),
    ),
  ];

  const openDisputeOrderIds = new Set();
  if (models.Dispute && orderIds.length) {
    const disputes = await models.Dispute.findAll({
      where: {
        orderId: { [Op.in]: orderIds },
        status: { [Op.in]: ["open", "in_review"] },
      },
    });
    for (const dispute of disputes) {
      if (
        dispute &&
        ["open", "in_review"].includes(dispute.status) &&
        dispute.orderId !== undefined &&
        dispute.orderId !== null
      ) {
        openDisputeOrderIds.add(String(dispute.orderId));
      }
    }
  }

  const targets = [];
  let skipped = 0;
  for (const recording of candidates) {
    const call = callById.get(String(recording.callId));
    const onDispute =
      call &&
      call.orderId !== undefined &&
      call.orderId !== null &&
      openDisputeOrderIds.has(String(call.orderId));
    if (isLegalHold(recording) || isLegalHold(call) || onDispute) {
      skipped += 1;
      continue;
    }
    targets.push(recording);
  }

  let deleted = 0;
  if (!dryRun) {
    for (const recording of targets) {
      if (recording.key) await deleteObject(recording.key);
      const result = await models.CallRecording.destroy({
        where: { id: recording.id },
        force: true,
      });
      deleted += normalizeDestroyCount(result, 1);
    }
  }
  return { ...zeroCounts(), found: candidates.length, deleted, skipped };
}

async function purgeSupportReports({ models, config, now, dryRun }) {
  const cutoff = daysAgo(now, config.supportReportDays);
  const rows = await models.SupportReport.findAll({
    where: {
      status: "resolved",
      [Op.or]: [
        { resolvedAt: { [Op.lt]: cutoff } },
        { resolvedAt: null, updatedAt: { [Op.lt]: cutoff } },
      ],
    },
  });
  const targets = rows.filter(
    (row) =>
      row.status === "resolved" &&
      isBefore(row.resolvedAt ?? row.updatedAt ?? row.createdAt, cutoff),
  );
  const deleted = await destroyRows(models.SupportReport, targets, {
    dryRun,
    force: false,
  });
  return { ...zeroCounts(), found: targets.length, deleted };
}

async function purgeEventContent({ models, config, now, dryRun }) {
  const cutoff = daysAgo(now, config.eventContentDays);
  const cutoffDay = toDateOnly(cutoff);
  const events = await models.ProviderEvent.findAll({
    where: { eventDate: { [Op.lt]: cutoffDay } },
  });
  const oldEvents = events.filter((event) => {
    const day = toDateOnly(event.eventDate);
    return Boolean(day && cutoffDay && day < cutoffDay);
  });
  const oldEventIds = oldEvents
    .map((event) => event.id)
    .filter((id) => id !== undefined && id !== null);
  if (!oldEventIds.length) return zeroCounts();
  const oldIdSet = new Set(oldEventIds.map(String));

  const registrations = await models.EventRegistration.findAll({
    where: { eventId: { [Op.in]: oldEventIds } },
  });
  const targetRegistrations = registrations.filter((row) =>
    oldIdSet.has(String(row.eventId)),
  );

  const comments = await models.Comment.findAll({
    where: { eventId: { [Op.in]: oldEventIds } },
  });
  const targetComments = comments.filter(
    (row) =>
      row.eventId !== undefined &&
      row.eventId !== null &&
      oldIdSet.has(String(row.eventId)),
  );

  const deletedRegistrations = await destroyRows(
    models.EventRegistration,
    targetRegistrations,
    { dryRun, force: true },
  );
  const deletedComments = await destroyRows(models.Comment, targetComments, {
    dryRun,
    force: true,
  });

  return {
    ...zeroCounts(),
    found: targetRegistrations.length + targetComments.length,
    deleted: deletedRegistrations + deletedComments,
  };
}

// ADR 0016 D4 / ADR 0011 review: models whose presence means an account holds
// business, financial, safety or content data. Such accounts are skipped by
// the stale-signup purge and left to the full account-deletion flow instead of
// a hard delete. Each entry is [model name, user foreign-key attribute]: most
// models key the user as `userId`, but some key it differently
// (SupportReport.reporterUserId, Introduction.candidateUserId,
// AffiliateCommission.clientUserId, ...); querying a wrong attribute would
// throw at runtime against real models, so the completeness test in
// server/tests/utils/retention.test.js enumerates every user-FK association
// and *UserId attribute of the real models and asserts each one is either
// guarded here, deleted as a dependent, or handled in the deletion shape.
//
// Review assessments (fail-closed: anything reachable by a plain client-role
// account is guarded; role-restricted FKs are guarded too, defense in depth):
// - Introduction.candidateUserId: candidates are client-role users
//   (openToWork) and can hold contact_request introductions with no chat.
// - AffiliateCommission.clientUserId: the purchasing client; preserves the
//   statutory commission trail.
// - SafetySignal.actorUserId/subjectUserId: clients can be signal actors or
//   subjects; the trust & safety trail must survive.
// - JobPost.createdByUserId / ProviderEvent.createdByUserId: employer/
//   provider-only FKs (role guard already covers them) — guarded anyway.
// - EmployerInvite/ProviderTeamInvite invitedBy/acceptedByUserId and
//   AffiliateInvite.createdByAdminId / ProviderTypeRequest.reviewedBy /
//   EmployerProfile.verifiedByUserId: employer/provider/admin-only FKs —
//   guarded anyway. (verifiedByUserId was caught by the completeness test's
//   real-model enumeration after source greps missed it.)
// Assessed and intentionally NOT queried (documented exemptions):
// - AuditLog.actorId is polymorphic (actorType + actorId, no FK constraint);
//   the full account-deletion flow also retains audit rows, so this purge is
//   consistent by not guarding on it.
// - Event.userActorId/providerActorId share one legacy polymorphic actor_id
//   column whose actorType enum (admin/service_provider) excludes clients.
// - StripeEvent has no user-FK column; userId lives in its JSON payload
//   metadata, which the operational stripe-payload retention category purges.
export const UNVERIFIED_ACCOUNT_GUARD_MODELS = Object.freeze([
  ["Order", "userId"],
  ["Dispute", "userId"],
  ["Review", "userId"],
  ["Service", "userId"],
  ["Variant", "userId"],
  ["Comment", "userId"],
  ["EventRegistration", "userId"],
  ["SupportReport", "reporterUserId"],
  ["AccountDeletionRequest", "userId"],
  ["CreditReservation", "userId"],
  ["Invoice", "userId"],
  ["LedgerEntry", "userId"],
  ["CallRecording", "userId"],
  ["EmployerProfile", "userId"],
  ["EmployerProfile", "verifiedByUserId"],
  ["AffiliateProfile", "userId"],
  ["UserTwoFactorSetting", "userId"],
  ["Introduction", "candidateUserId"],
  ["AffiliateCommission", "clientUserId"],
  ["SafetySignal", "actorUserId"],
  ["SafetySignal", "subjectUserId"],
  ["JobPost", "createdByUserId"],
  ["ProviderEvent", "createdByUserId"],
  ["EmployerInvite", "invitedByUserId"],
  ["EmployerInvite", "acceptedByUserId"],
  ["ProviderTeamInvite", "invitedByUserId"],
  ["ProviderTeamInvite", "acceptedByUserId"],
  ["AffiliateInvite", "createdByAdminId"],
  ["ProviderTypeRequest", "reviewedBy"],
]);

// Dependent rows a never-verified signup can hold, deleted before the user
// row itself. Order matters: dependents first, the user row last. Every entry
// is queried by its `userId` attribute (asserted by the completeness test).
export const UNVERIFIED_ACCOUNT_DEPENDENT_MODELS = Object.freeze([
  "UserPermission",
  "Token",
  "Notification",
  "Favorite",
  "PathProgress",
  "AnalyticsConsent",
  "AnalyticsEvent",
  "AnalyticsSession",
  "Subscriber",
  "UserProfile",
]);

// Models with user foreign keys that this purge handles explicitly in its
// deletion shape instead of the guard list (exported for the completeness
// test): the User row itself, UserRole (role check + explicit destroy), Chat
// (participants JSONB guard — no user-FK column), VerificationRequest and
// VerificationRequestAsset, Asset and UserAsset (S3 objects + rows + links).
export const UNVERIFIED_ACCOUNT_SHAPE_MODELS = Object.freeze([
  "User",
  "UserRole",
  "Chat",
  "VerificationRequest",
  "VerificationRequestAsset",
  "Asset",
  "UserAsset",
]);

/**
 * ADR 0016 D4 / ADR 0011: hard-delete stale never-verified accounts (default
 * 30 days).
 *
 * Only plain `client` accounts with no business, financial, safety or content
 * rows are eligible — anything else is skipped and left to the manual
 * account-deletion flow. Account-level legal holds are honoured (skipped),
 * consistent with the other sensitive purges. All finds run with
 * paranoid: false so soft-deleted rows still protect (guards) or are
 * hard-deleted with their account (dependents/shape). Runs as a sensitive
 * category: dry-run until RETENTION_SENSITIVE_ENABLED=true
 * (privacy-by-design gate sign-off).
 */
async function purgeUnverifiedAccounts({
  models,
  config,
  now,
  dryRun,
  deleteObject,
}) {
  const cutoff = daysAgo(now, config.unverifiedAccountDays);
  const users = await models.User.findAll({
    where: { isVerified: false, createdAt: { [Op.lt]: cutoff } },
    paranoid: false,
  });
  // Defensive JS-side filter (the sweep also runs against simple model
  // doubles in tests): stale, never verified, not already deleted.
  const stale = users.filter(
    (user) =>
      user &&
      user.isVerified === false &&
      !user.deletedAt &&
      isBefore(user.createdAt, cutoff),
  );
  if (!stale.length) return zeroCounts();

  const targets = [];
  let skipped = 0;
  for (const user of stale) {
    const userId = user.id;
    const sameUser = (row) =>
      row && String(row.userId) === String(userId);

    // ADR 0011 review decision: an account-level legal hold skips the purge,
    // consistent with the verification_credentials and call_recordings
    // sensitive purges (isLegalHold reads the row flags/metadata
    // defensively). Fail-closed: a held account is never hard-deleted here.
    if (isLegalHold(user)) {
      skipped += 1;
      continue;
    }

    // Only plain client accounts are eligible; business and admin roles go
    // through the manual account-deletion flow.
    const roleRows = (
      await models.UserRole.findAll({ where: { userId }, paranoid: false })
    ).filter(sameUser);
    if (roleRows.length !== 1 || roleRows[0].role !== "client") {
      skipped += 1;
      continue;
    }

    let hasProtectedData = false;
    for (const [name, fk] of UNVERIFIED_ACCOUNT_GUARD_MODELS) {
      const model = models[name];
      // Fail-closed (ADR 0011 review): a guard model missing from the models
      // object is a programming error — abort the category loudly instead of
      // silently skipping the guard and purging protected accounts. The
      // completeness test asserts every guard model exists in the real db.
      if (!model) {
        throw new Error(`unverified_accounts guard model ${name} is missing`);
      }
      // paranoid: false — ADR 0011 review: guard queries must see
      // soft-deleted rows too, so a soft-deleted protected row (e.g. an
      // order) still skips the account instead of being orphaned.
      const rows = await model.findAll({
        where: { [fk]: userId },
        paranoid: false,
      });
      if (rows.some((row) => row && String(row[fk]) === String(userId))) {
        hasProtectedData = true;
        break;
      }
    }
    // Chat threads store participants as a JSONB map keyed by user id.
    if (!hasProtectedData && models.Chat) {
      const chats = await models.Chat.findAll({
        where: { [`participants.${userId}`]: { [Op.ne]: null } },
        paranoid: false,
      });
      if (
        chats.some(
          (chat) =>
            chat?.participants && chat.participants[String(userId)] != null,
        )
      ) {
        hasProtectedData = true;
      }
    }
    if (hasProtectedData) {
      skipped += 1;
      continue;
    }
    targets.push(user);
  }

  let deleted = 0;
  if (!dryRun) {
    for (const user of targets) {
      const userId = user.id;
      const sameUser = (row) => row && String(row.userId) === String(userId);

      for (const name of UNVERIFIED_ACCOUNT_DEPENDENT_MODELS) {
        const model = models[name];
        // Fail-closed: a missing dependent model would orphan its rows on the
        // user hard delete — abort the category instead of skipping it.
        if (!model) {
          throw new Error(`unverified_accounts dependent model ${name} is missing`);
        }
        // paranoid: false — soft-deleted dependents (e.g. UserProfile) must
        // be found so the force:true destroy hard-deletes them too; otherwise
        // they would be orphaned by the user hard delete.
        const rows = (
          await model.findAll({ where: { userId }, paranoid: false })
        ).filter(sameUser);
        await destroyRows(model, rows, { dryRun: false, force: true });
      }

      // Signup verification requests and their asset links first, so no
      // junction row can outlive the asset row it references (same order as
      // the full account-deletion flow).
      const requests = (
        await models.VerificationRequest.findAll({
          where: { userId },
          paranoid: false,
        })
      ).filter(sameUser);
      for (const request of requests) {
        if (models.VerificationRequestAsset) {
          await models.VerificationRequestAsset.destroy({
            where: { verificationRequestId: request.id },
            force: true,
          });
        }
        await models.VerificationRequest.destroy({
          where: { id: request.id },
          force: true,
        });
      }

      // Profile images and signup documents: remove the stored objects, the
      // user-asset links and the asset rows. Upload pipelines key every Asset
      // row by userId, so verification documents are covered here too.
      const assets = (
        await models.Asset.findAll({ where: { userId }, paranoid: false })
      ).filter(sameUser);
      for (const asset of assets) {
        const keySource = asset.key || asset.url || "";
        if (asset.isLocal !== false && keySource) {
          await deleteObject(keySource);
        }
        if (models.UserAsset) {
          await models.UserAsset.destroy({
            where: { assetId: asset.id },
            force: true,
          });
        }
        await models.Asset.destroy({ where: { id: asset.id }, force: true });
      }

      await destroyRows(
        models.UserRole,
        (
          await models.UserRole.findAll({ where: { userId }, paranoid: false })
        ).filter(sameUser),
        { dryRun: false, force: true },
      );
      const result = await models.User.destroy({
        where: { id: userId },
        force: true,
      });
      deleted += normalizeDestroyCount(result, 1);
    }
  }

  return { ...zeroCounts(), found: stale.length, deleted, skipped };
}

export const SENSITIVE_PURGES = Object.freeze({
  verification_credentials: purgeVerificationCredentials,
  call_recordings: purgeCallRecordings,
  support_reports: purgeSupportReports,
  event_content: purgeEventContent,
  unverified_accounts: purgeUnverifiedAccounts,
});
