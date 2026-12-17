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

export const SENSITIVE_PURGES = Object.freeze({
  verification_credentials: purgeVerificationCredentials,
  call_recordings: purgeCallRecordings,
  support_reports: purgeSupportReports,
  event_content: purgeEventContent,
});
