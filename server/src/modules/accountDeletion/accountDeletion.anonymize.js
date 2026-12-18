import { Op, literal } from "sequelize";
import db from "../../database/index.js";
import { sequelize } from "../../configs/database.js";
import { deleteFromS3WithVersions } from "../../configs/s3Configs.js";
import { AppError } from "../../utils/error.class.js";
import { errorLogger } from "../../utils/loggers.js";

const PROVIDER_ROLES = ["service_provider_root", "service_provider_rep"];

const ANONYMIZED_FIRST_NAME = "Deleted";
const ANONYMIZED_LAST_NAME = "user";
const REDACTED_MARKER = "[removed]";

const escapeLike = (value) => String(value).replace(/[\\%_]/g, "\\$&");

function chunk(list, size) {
  const out = [];
  for (let index = 0; index < list.length; index += size) {
    out.push(list.slice(index, index + size));
  }
  return out;
}

function uniqueNumericIds(values = []) {
  return [
    ...new Set(
      values
        .map((value) => Number(value))
        .filter((value) => Number.isInteger(value) && value > 0),
    ),
  ];
}

function addS3Key(keys, value) {
  if (typeof value === "string" && value.trim()) {
    keys.add(value.trim());
  }
}

function collectMessageAttachmentKeys(message, keys) {
  const attachments = Array.isArray(message?.attachments)
    ? message.attachments
    : [];
  for (const attachment of attachments) {
    if (attachment && typeof attachment === "object") {
      addS3Key(keys, attachment.key || attachment.url);
    }
  }
}

function scrubMessage(message, userId, keys) {
  if (!message || typeof message !== "object") return message;
  if (Number(message.senderId) !== Number(userId)) return message;
  collectMessageAttachmentKeys(message, keys);
  const next = { ...message };
  for (const field of ["body", "text", "content", "message", "caption"]) {
    if (Object.prototype.hasOwnProperty.call(next, field)) {
      next[field] = REDACTED_MARKER;
    }
  }
  if (Object.prototype.hasOwnProperty.call(next, "attachments")) {
    next.attachments = [];
  }
  if (next.sender && typeof next.sender === "object") {
    next.sender = {
      ...next.sender,
      name: "Deleted user",
      firstName: null,
      lastName: null,
      email: null,
      phone: null,
      phoneNumber: null,
      avatar: null,
      image: null,
      profilePicture: null,
    };
  } else if (typeof next.sender === "string") {
    next.sender = "Deleted user";
  }
  if (Object.prototype.hasOwnProperty.call(next, "senderName")) {
    next.senderName = "Deleted user";
  }
  if (Object.prototype.hasOwnProperty.call(next, "senderEmail")) {
    next.senderEmail = null;
  }
  if (Object.prototype.hasOwnProperty.call(next, "senderFirstName")) {
    next.senderFirstName = null;
  }
  if (Object.prototype.hasOwnProperty.call(next, "senderLastName")) {
    next.senderLastName = null;
  }
  if (Object.prototype.hasOwnProperty.call(next, "senderImage")) {
    next.senderImage = null;
  }
  return next;
}

/**
 * Collect S3 keys from an attachment list and replace the list with [].
 */
function clearAttachmentList(value, keys) {
  if (Array.isArray(value)) {
    for (const item of value) {
      if (item && typeof item === "object") {
        addS3Key(keys, item.key || item.url);
      }
    }
  }
  return [];
}

/**
 * Recursively collect S3 keys from attachment JSON (disputes/history) and
 * replace attachment arrays with empty arrays so names/keys do not survive.
 */
const REDACTABLE_TEXT_KEY_SUFFIX =
  /(?:body|text|content|message|caption|description|note|response|reason)$/i;

function redactTextFields(value) {
  if (Array.isArray(value)) return value.map(redactTextFields);
  if (!value || typeof value !== "object") return value;
  const next = {};
  for (const [key, child] of Object.entries(value)) {
    if (
      REDACTABLE_TEXT_KEY_SUFFIX.test(key) &&
      typeof child === "string"
    ) {
      next[key] = REDACTED_MARKER;
    } else if (child && typeof child === "object") {
      next[key] = redactTextFields(child);
    } else {
      next[key] = child;
    }
  }
  return next;
}

function stripAttachmentArrays(value, keys) {
  if (Array.isArray(value)) {
    return value.map((item) => stripAttachmentArrays(item, keys));
  }
  if (!value || typeof value !== "object") return value;
  const next = {};
  for (const [key, child] of Object.entries(value)) {
    if (
      Array.isArray(child) &&
      (key === "attachments" || key.endsWith("Attachments"))
    ) {
      next[key] = clearAttachmentList(child, keys);
    } else if (child && typeof child === "object") {
      next[key] = stripAttachmentArrays(child, keys);
    } else {
      next[key] = child;
    }
  }
  return next;
}

async function deleteStoredObjects(keys) {
  let deleted = 0;
  let failed = 0;
  for (const key of keys) {
    try {
      await deleteFromS3WithVersions(key);
      deleted += 1;
    } catch (error) {
      failed += 1;
      errorLogger("account deletion S3 object cleanup failed", {
        errorName: error?.name || "Error",
      });
    }
  }
  return { deleted, failed };
}

/**
 * Anonymize a user and erase personal data across the data map while keeping
 * financial/statutory records attached to the internal user id.
 *
 * Returns counts only (never PII) so callers can log/audit the erasure without
 * exposing personal data. When `transaction` is supplied the caller owns
 * commit/rollback; S3 deletions happen before database mutations and are
 * idempotent so a retry after a crash is safe.
 */
export async function anonymizeAccount(
  userOrId,
  { transaction, now = new Date() } = {},
) {
  if (userOrId && typeof userOrId === "object" && userOrId.deletedAt) {
    return { alreadyAnonymized: true };
  }
  const ownTransaction = !transaction;
  const t = transaction || (await sequelize.transaction());
  const s3Keys = new Set();
  const assetById = new Map();
  const counts = {
    users: 0,
    profiles: 0,
    tokens: 0,
    twoFactorSettings: 0,
    providerSettings: 0,
    providerRows: 0,
    providerTypeRequests: 0,
    assets: 0,
    assetLinks: 0,
    verificationRequests: 0,
    callRecordings: 0,
    calls: 0,
    chats: 0,
    chatMessages: 0,
    comments: 0,
    posts: 0,
    reviewsRetained: 0,
    favorites: 0,
    subscribers: 0,
    eventRegistrations: 0,
    pathProgress: 0,
    notifications: 0,
    providerTeamInvites: 0,
    supportReports: 0,
    analyticsEvents: 0,
    analyticsSessions: 0,
    analyticsConsents: 0,
    disputes: 0,
    invoices: 0,
    s3Objects: 0,
    s3Failures: 0,
  };

  try {
    const numericId =
      typeof userOrId === "object" ? userOrId.id : Number(userOrId);
    const user = await db.User.findByPk(numericId, {
      transaction: t,
      paranoid: false,
      lock: t.LOCK?.UPDATE,
    });
    if (!user) {
      throw new AppError(404, "User not found", true, "User not found");
    }
    if (user.deletedAt) {
      if (ownTransaction) await t.commit();
      return { alreadyAnonymized: true };
    }

    const userId = user.id;
    const originalEmail = user.email;
    const roleRow = await db.UserRole.findOne({
      where: { userId },
      transaction: t,
    });
    const role = roleRow?.role || "client";
    const providerId = PROVIDER_ROLES.includes(role) ? roleRow?.relatedId : null;
    const isProviderRoot = role === "service_provider_root" && Boolean(providerId);

    /* ---------------------------- read & plan ---------------------------- */

    // Directly uploaded assets (avatars, verification files, etc.).
    const addAssetsByIds = async (ids) => {
      const missing = uniqueNumericIds(ids).filter((id) => !assetById.has(id));
      if (missing.length === 0) return;
      for (const part of chunk(missing, 500)) {
        const rows = await db.Asset.findAll({
          where: { id: { [Op.in]: part } },
          paranoid: false,
          transaction: t,
        });
        rows.forEach((row) => assetById.set(Number(row.id), row));
      }
    };

    const directAssets = await db.Asset.findAll({
      where: { userId },
      paranoid: false,
      transaction: t,
    });
    directAssets.forEach((asset) => assetById.set(Number(asset.id), asset));

    const serviceConditions = [{ userId }];
    if (isProviderRoot) serviceConditions.push({ serviceProviderId: providerId });
    const services = await db.Service.findAll({
      where: { [Op.or]: serviceConditions },
      attributes: ["id"],
      paranoid: false,
      transaction: t,
    });
    const serviceIds = uniqueNumericIds(services.map((service) => service.id));

    let timelineIds = [];
    if (serviceIds.length > 0) {
      const timelines = await db.Timeline.findAll({
        where: { serviceId: { [Op.in]: serviceIds } },
        attributes: ["id"],
        paranoid: false,
        transaction: t,
      });
      timelineIds = uniqueNumericIds(timelines.map((timeline) => timeline.id));
    }

    let postIds = [];
    if (timelineIds.length > 0) {
      const posts = await db.Post.findAll({
        where: { timelineId: { [Op.in]: timelineIds } },
        attributes: ["id"],
        paranoid: false,
        transaction: t,
      });
      postIds = uniqueNumericIds(posts.map((post) => post.id));
    }

    const userComments = await db.Comment.findAll({
      where: { userId },
      attributes: ["id"],
      paranoid: false,
      transaction: t,
    });
    const commentIdsSet = new Set(
      userComments.map((comment) => Number(comment.id)),
    );
    if (postIds.length > 0) {
      const postComments = await db.Comment.findAll({
        where: { postId: { [Op.in]: postIds } },
        attributes: ["id"],
        paranoid: false,
        transaction: t,
      });
      postComments.forEach((comment) => commentIdsSet.add(Number(comment.id)));
    }
    const commentIds = [...commentIdsSet].filter(
      (id) => Number.isInteger(id) && id > 0,
    );

    const verificationConditions = [{ userId }];
    if (isProviderRoot) {
      verificationConditions.push({ serviceProviderId: providerId });
    }
    const verificationRequests = await db.VerificationRequest.findAll({
      where: { [Op.or]: verificationConditions },
      attributes: ["id"],
      paranoid: false,
      transaction: t,
    });
    const verificationRequestIds = uniqueNumericIds(
      verificationRequests.map((request) => request.id),
    );

    const joinAssetIds = [];
    if (commentIds.length > 0) {
      const links = await db.CommentAsset.findAll({
        where: { commentId: { [Op.in]: commentIds } },
        attributes: ["assetId"],
        paranoid: false,
        transaction: t,
      });
      joinAssetIds.push(...links.map((link) => link.assetId));
    }
    if (postIds.length > 0) {
      const links = await db.PostAsset.findAll({
        where: { postId: { [Op.in]: postIds } },
        attributes: ["assetId"],
        paranoid: false,
        transaction: t,
      });
      joinAssetIds.push(...links.map((link) => link.assetId));
    }
    if (serviceIds.length > 0) {
      const links = await db.ServiceAsset.findAll({
        where: { serviceId: { [Op.in]: serviceIds } },
        attributes: ["assetId"],
        paranoid: false,
        transaction: t,
      });
      joinAssetIds.push(...links.map((link) => link.assetId));
    }
    if (verificationRequestIds.length > 0) {
      const links = await db.VerificationRequestAsset.findAll({
        where: { verificationRequestId: { [Op.in]: verificationRequestIds } },
        attributes: ["assetId"],
        paranoid: false,
        transaction: t,
      });
      joinAssetIds.push(...links.map((link) => link.assetId));
    }
    const userAssetLinks = await db.UserAsset.findAll({
      where: { userId },
      attributes: ["assetId"],
      paranoid: false,
      transaction: t,
    });
    joinAssetIds.push(...userAssetLinks.map((link) => link.assetId));
    await addAssetsByIds(joinAssetIds);

    for (const asset of assetById.values()) {
      if (asset.isLocal !== false && (asset.url || asset.key)) {
        addS3Key(s3Keys, asset.url || asset.key);
      }
    }

    // Voice calls and recordings involving the user.
    const calls = await db.Call.findAll({
      where: {
        [Op.or]: [
          { participants: { [Op.contains]: [Number(userId)] } },
          { initiatedBy: userId },
          { answeredBy: userId },
          { endedBy: userId },
        ],
      },
      transaction: t,
    });
    const callIds = calls.map((call) => call.id);
    const recordingConditions = [{ userId }];
    if (callIds.length > 0) {
      recordingConditions.push({ callId: { [Op.in]: callIds } });
    }
    const recordings = await db.CallRecording.findAll({
      where: { [Op.or]: recordingConditions },
      transaction: t,
    });
    for (const recording of recordings) {
      addS3Key(s3Keys, recording.key);
    }

    // Chats: scrub the user's messages and remove their participant entry.
    const chats = await db.Chat.findAll({
      where: {
        [Op.or]: [
          { [`participants.${userId}`]: { [Op.ne]: null } },
          literal(
            `EXISTS (SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(conversation) = 'array' THEN conversation ELSE '[]'::jsonb END) AS elem WHERE COALESCE(elem->>'senderId', '') = '${Number(userId)}')`,
          ),
        ],
      },
      transaction: t,
    });
    const chatUpdates = [];
    const chatDeleteIds = [];
    for (const chat of chats) {
      const conversation = Array.isArray(chat.conversation)
        ? chat.conversation
        : [];
      let changed = false;
      let changedMessages = 0;
      const nextConversation = conversation.map((message) => {
        if (
          !message ||
          typeof message !== "object" ||
          Number(message.senderId) !== Number(userId)
        ) {
          return message;
        }
        changed = true;
        changedMessages += 1;
        return scrubMessage(message, userId, s3Keys);
      });
      const participants =
        chat.participants && typeof chat.participants === "object"
          ? { ...chat.participants }
          : {};
      if (Object.prototype.hasOwnProperty.call(participants, String(userId))) {
        delete participants[String(userId)];
        changed = true;
      }
      if (!changed) continue;
      counts.chatMessages += changedMessages;
      if (Object.keys(participants).length === 0) {
        chatDeleteIds.push(chat.id);
      } else {
        chatUpdates.push({ chat, conversation: nextConversation, participants });
      }
    }

    // Dispute evidence attachments: retain the dispute but erase binaries.
    const disputeConditions = [{ userId }];
    if (isProviderRoot) disputeConditions.push({ serviceProviderId: providerId });
    const disputes = await db.Dispute.findAll({
      where: { [Op.or]: disputeConditions },
      transaction: t,
    });
    const disputeUpdates = [];
    for (const dispute of disputes) {
      const nextHistory = redactTextFields(
        stripAttachmentArrays(dispute.history || [], s3Keys),
      );
      const nextClientAttachments = clearAttachmentList(
        dispute.clientAttachments,
        s3Keys,
      );
      const nextProviderAttachments = clearAttachmentList(
        dispute.providerResponseAttachments,
        s3Keys,
      );
      const nextClientResponseAttachments = clearAttachmentList(
        dispute.clientResponseAttachments,
        s3Keys,
      );
      disputeUpdates.push({
        id: dispute.id,
        clientAttachments: nextClientAttachments,
        providerResponseAttachments: nextProviderAttachments,
        clientResponseAttachments: nextClientResponseAttachments,
        description: dispute.description ? REDACTED_MARKER : dispute.description,
        providerResponse: dispute.providerResponse
          ? REDACTED_MARKER
          : dispute.providerResponse,
        clientResponse: dispute.clientResponse
          ? REDACTED_MARKER
          : dispute.clientResponse,
        resolutionNote: dispute.resolutionNote
          ? REDACTED_MARKER
          : dispute.resolutionNote,
        history: nextHistory,
      });
    }

    // Invoices keep their legal amounts and numbering, but the structured
    // billed-to identity must not retain the deleted user's name/email.
    const invoiceUpdates = await db.Invoice.update(
      {
        billedTo: {
          name: "Deleted user",
          email: `deleted-${userId}@deleted.invalid`,
        },
      },
      { where: { userId }, transaction: t },
    );
    counts.invoices = Number(invoiceUpdates?.[0]) || 0;

    // Event registrations by the user (signed-in or same confirmed email).
    const registrationConditions = [{ userId }];
    if (originalEmail) {
      registrationConditions.push({
        email: { [Op.iLike]: escapeLike(originalEmail) },
      });
    }
    const registrations = await db.EventRegistration.findAll({
      where: { [Op.or]: registrationConditions },
      attributes: ["id", "eventId", "status"],
      paranoid: false,
      transaction: t,
    });
    const registrationIds = uniqueNumericIds(
      registrations.map((registration) => registration.id),
    );
    const eventRegistrationCounts = new Map();
    for (const registration of registrations) {
      if (registration.status === "confirmed") {
        const eventId = Number(registration.eventId);
        eventRegistrationCounts.set(
          eventId,
          (eventRegistrationCounts.get(eventId) || 0) + 1,
        );
      }
    }

    // Analytics: collect anonymous ids linked to this account.
    const [consentAnonRows, eventAnonRows, sessionAnonRows] = await Promise.all([
      db.AnalyticsConsent.findAll({
        where: { userId },
        attributes: ["anonymousId"],
        group: ["anonymousId"],
        raw: true,
        transaction: t,
      }),
      db.AnalyticsEvent.findAll({
        where: { userId },
        attributes: ["anonymousId"],
        group: ["anonymousId"],
        raw: true,
        transaction: t,
      }),
      db.AnalyticsSession.findAll({
        where: { userId },
        attributes: ["anonymousId"],
        group: ["anonymousId"],
        raw: true,
        transaction: t,
      }),
    ]);
    const anonymousIds = [
      ...new Set(
        [
          ...consentAnonRows,
          ...eventAnonRows,
          ...sessionAnonRows,
        ]
          .map((row) => row?.anonymousId ?? row?.anonymous_id)
          .filter((value) => typeof value === "string" && value.trim()),
      ),
    ];

    /* ----------------------------- writes ---------------------------- */

    for (const update of chatUpdates) {
      await update.chat.update(
        {
          conversation: update.conversation,
          participants: update.participants,
        },
        { transaction: t, validate: false },
      );
      counts.chats += 1;
    }
    if (chatDeleteIds.length > 0) {
      const destroyed = await db.Chat.destroy({
        where: { id: { [Op.in]: chatDeleteIds } },
        force: true,
        transaction: t,
      });
      counts.chats += Number(destroyed) || 0;
    }

    for (const call of calls) {
      const participants = (Array.isArray(call.participants)
        ? call.participants
        : []
      ).filter((id) => Number(id) !== Number(userId));
      const consent =
        call.consent && typeof call.consent === "object"
          ? { ...call.consent }
          : {};
      delete consent[String(userId)];
      delete consent[Number(userId)];
      await call.update(
        {
          participants,
          consent,
          answeredBy:
            Number(call.answeredBy) === Number(userId)
              ? null
              : call.answeredBy,
          endedBy:
            Number(call.endedBy) === Number(userId) ? null : call.endedBy,
          metadata: null,
        },
        { transaction: t, validate: false },
      );
      counts.calls += 1;
    }
    if (recordings.length > 0) {
      const destroyed = await db.CallRecording.destroy({
        where: { id: { [Op.in]: recordings.map((recording) => recording.id) } },
        force: true,
        transaction: t,
      });
      counts.callRecordings = Number(destroyed) || 0;
    }

    for (const update of disputeUpdates) {
      await db.Dispute.update(
        {
          clientAttachments: update.clientAttachments,
          providerResponseAttachments: update.providerResponseAttachments,
          clientResponseAttachments: update.clientResponseAttachments,
          description: update.description,
          providerResponse: update.providerResponse,
          clientResponse: update.clientResponse,
          resolutionNote: update.resolutionNote,
          history: update.history,
        },
        { where: { id: update.id }, transaction: t },
      );
      counts.disputes += 1;
    }

    for (const [eventId, decrement] of eventRegistrationCounts.entries()) {
      if (!eventId) continue;
      await db.ProviderEvent.update(
        {
          registeredCount: sequelize.literal(
            `GREATEST(COALESCE("registered_count", 0) - ${Number(decrement)}, 0)`,
          ),
        },
        { where: { id: eventId }, transaction: t },
      );
    }
    if (registrationIds.length > 0) {
      const destroyed = await db.EventRegistration.destroy({
        where: { id: { [Op.in]: registrationIds } },
        force: true,
        transaction: t,
      });
      counts.eventRegistrations = Number(destroyed) || 0;
    }

    counts.favorites =
      Number(
        await db.Favorite.destroy({
          where: { userId },
          force: true,
          transaction: t,
        }),
      ) || 0;
    counts.subscribers =
      Number(
        await db.Subscriber.destroy({
          where: { userId },
          force: true,
          transaction: t,
        }),
      ) || 0;
    counts.pathProgress =
      Number(
        await db.PathProgress.destroy({
          where: { userId },
          force: true,
          transaction: t,
        }),
      ) || 0;

    // Support reports: keep the accountability row, redact free text.
    const [supportUpdated] = await db.SupportReport.update(
      {
        subject: "[redacted]",
        message: "[redacted]",
        internalNote: null,
        context: null,
        sourcePath: null,
      },
      { where: { reporterUserId: userId }, transaction: t },
    );
    counts.supportReports = Number(supportUpdated) || 0;

    // Invites: delete team invitations tied to the user or their org. The
    // retired client_invites table was dropped with the affiliate program
    // change (ADR 0014); affiliate invites and profiles are handled below.
    const teamInviteConditions = [
      { invitedByUserId: userId },
      { acceptedByUserId: userId },
    ];
    if (originalEmail) {
      teamInviteConditions.push({
        email: { [Op.iLike]: escapeLike(originalEmail) },
      });
    }
    if (isProviderRoot) {
      teamInviteConditions.push({ serviceProviderId: providerId });
    }
    counts.providerTeamInvites =
      Number(
        await db.ProviderTeamInvite.destroy({
          where: { [Op.or]: teamInviteConditions },
          force: true,
          transaction: t,
        }),
      ) || 0;

    // Affiliate data: bank details (payoutMethod) are PII, so the profile is
    // neutralized and terminated instead of deleted — commission rows are
    // financial records and keep their audit trail. Pending invites addressed
    // to the removed email are revoked.
    const affiliateProfile = await db.AffiliateProfile.findOne({
      where: { userId },
      transaction: t,
    });
    if (affiliateProfile) {
      await affiliateProfile.update(
        { payoutMethod: null, status: "terminated" },
        { transaction: t },
      );
    }
    if (originalEmail) {
      await db.AffiliateInvite.update(
        { status: "revoked" },
        {
          where: {
            email: { [Op.iLike]: escapeLike(originalEmail) },
            status: "pending",
          },
          transaction: t,
        },
      );
    }

    // Notifications for the user (and shared provider inbox when closing org).
    const notificationConditions = [{ userId }];
    if (isProviderRoot) {
      notificationConditions.push({ serviceProviderId: providerId });
    }
    counts.notifications =
      Number(
        await db.Notification.destroy({
          where: { [Op.or]: notificationConditions },
          force: true,
          transaction: t,
        }),
      ) || 0;

    // Analytics events/sessions/consents: delete linked to user or anon ids.
    const analyticsWhere =
      anonymousIds.length > 0
        ? {
            [Op.or]: [
              { userId },
              { anonymousId: { [Op.in]: anonymousIds } },
            ],
          }
        : { userId };
    counts.analyticsEvents =
      Number(
        await db.AnalyticsEvent.destroy({
          where: analyticsWhere,
          force: true,
          transaction: t,
        }),
      ) || 0;
    counts.analyticsSessions =
      Number(
        await db.AnalyticsSession.destroy({
          where: analyticsWhere,
          force: true,
          transaction: t,
        }),
      ) || 0;
    counts.analyticsConsents =
      Number(
        await db.AnalyticsConsent.destroy({
          where: analyticsWhere,
          force: true,
          transaction: t,
        }),
      ) || 0;

    // Community content: comments/posts and their attached assets.
    const assetIds = [...assetById.keys()];
    const deleteByIds = async (Model, field, ids, { force = true } = {}) => {
      let total = 0;
      for (const part of chunk(ids, 500)) {
        const result = await Model.destroy({
          where: { [field]: { [Op.in]: part } },
          force,
          transaction: t,
        });
        total += Number(result) || 0;
      }
      return total;
    };

    if (commentIds.length > 0) {
      counts.assetLinks +=
        (await deleteByIds(db.CommentAsset, "commentId", commentIds)) || 0;
    }
    if (postIds.length > 0) {
      counts.assetLinks +=
        (await deleteByIds(db.PostAsset, "postId", postIds)) || 0;
    }
    if (serviceIds.length > 0) {
      counts.assetLinks +=
        (await deleteByIds(db.ServiceAsset, "serviceId", serviceIds)) || 0;
    }
    if (verificationRequestIds.length > 0) {
      counts.assetLinks +=
        (await deleteByIds(
          db.VerificationRequestAsset,
          "verificationRequestId",
          verificationRequestIds,
        )) || 0;
    }
    counts.assetLinks +=
      (await deleteByIds(db.UserAsset, "userId", [userId])) || 0;
    if (assetIds.length > 0) {
      counts.assetLinks +=
        (await deleteByIds(db.CommentAsset, "assetId", assetIds)) || 0;
      counts.assetLinks +=
        (await deleteByIds(db.PostAsset, "assetId", assetIds)) || 0;
      counts.assetLinks +=
        (await deleteByIds(db.ServiceAsset, "assetId", assetIds)) || 0;
      counts.assetLinks +=
        (await deleteByIds(
          db.VerificationRequestAsset,
          "assetId",
          assetIds,
        )) || 0;
      counts.assetLinks +=
        (await deleteByIds(db.UserAsset, "assetId", assetIds)) || 0;
      counts.assets = await deleteByIds(db.Asset, "id", assetIds);
    }

    if (verificationRequestIds.length > 0) {
      counts.verificationRequests = await deleteByIds(
        db.VerificationRequest,
        "id",
        verificationRequestIds,
      );
    }

    if (commentIds.length > 0) {
      counts.comments = await deleteByIds(db.Comment, "id", commentIds);
    }
    if (postIds.length > 0) {
      counts.posts = await deleteByIds(db.Post, "id", postIds);
    }

    counts.reviewsRetained =
      (await db.Review.count({ where: { userId }, transaction: t })) || 0;

    // Provider org profile/settings when the organisation owner is erased.
    if (isProviderRoot) {
      const [providerUpdated] = await db.ServiceProvider.update(
        {
          name: "Deleted provider",
          about: null,
          email: `deleted-provider-${providerId}@deleted.invalid`,
          phoneNumber: null,
          image: null,
          isVerified: false,
          isAnonymized: true,
          legalName: null,
          registrationNumber: null,
          vatId: null,
          legalAddress: null,
          city: null,
          country: null,
        },
        {
          where: { id: providerId },
          transaction: t,
          validate: false,
        },
      );
      counts.providerRows = Number(providerUpdated) || 0;
      // Type change requests carry the same legal identifiers and document
      // metadata; neutralise them with the organisation profile (review fix:
      // the providerTypeRequests surface had no erasure coverage, so a deleted
      // provider's registry number, VAT ID, address and notes survived).
      const [typeRequestsUpdated] = await db.ProviderTypeRequest.update(
        {
          legalName: "Deleted provider",
          legalAddress: "Deleted",
          registrationNumber: null,
          vatId: null,
          notes: null,
          rejectionReason: null,
          documents: [],
        },
        {
          where: { providerId },
          transaction: t,
          validate: false,
        },
      );
      counts.providerTypeRequests = Number(typeRequestsUpdated) || 0;
      const [providerSettingUpdated] = await db.ProviderSetting.update(
        {
          twoFactorEnabled: false,
          twoFactorMethod: "none",
          twoFactorSecret: null,
          twoFactorRecoveryCodes: null,
          payoutMethod: {},
        },
        {
          where: { serviceProviderId: providerId },
          transaction: t,
        },
      );
      counts.providerSettings = Number(providerSettingUpdated) || 0;
      // Retained withdrawal rows keep their financial fields but must not keep
      // the payout holder name and IBAN suffix.
      await db.Withdrawal.update(
        { destination: "Deleted payout method" },
        {
          where: { serviceProviderId: providerId },
          transaction: t,
        },
      );
    }

    // Retained order/audit rows may embed a full user snapshot in
    // actor_snapshot (often with actor_id null). Keep the financial old/new
    // values but reduce the actor snapshot to a minimal redacted identity.
    await sequelize.query(
      `UPDATE audit_logs
          SET actor_snapshot = jsonb_build_object(
                'id', CAST(:userId AS INTEGER),
                'role', CAST(:role AS TEXT),
                'redacted', true
              )
        WHERE actor_id = CAST(:userId AS BIGINT)
           OR actor_snapshot->>'id' = CAST(:userId AS TEXT)
           OR actor_snapshot->>'userId' = CAST(:userId AS TEXT)`,
      {
        replacements: { userId, role },
        transaction: t,
      },
    );

    counts.twoFactorSettings =
      Number(
        await db.UserTwoFactorSetting.destroy({
          where: { userId },
          force: true,
          transaction: t,
        }),
      ) || 0;

    counts.tokens =
      Number(
        await db.Token.destroy({
          where: { userId },
          force: true,
          transaction: t,
        }),
      ) || 0;

    await db.UserRole.update(
      { isActive: false, deactivatedAt: now },
      { where: { userId }, transaction: t },
    );

    const [profileUpdated] = await db.UserProfile.update(
      {
        nationality: null,
        countryOfResidence: null,
        phoneNumber: null,
        dob: null,
        city: null,
        background: null,
        objective: null,
        readiness: null,
        germanLevel: null,
        englishLevel: null,
      },
      { where: { userId }, transaction: t, validate: false },
    );
    counts.profiles = Number(profileUpdated) || 0;

    await user.update(
      {
        firstName: ANONYMIZED_FIRST_NAME,
        lastName: ANONYMIZED_LAST_NAME,
        email: `deleted-${userId}@deleted.invalid`,
        password: null,
        googleId: null,
        dob: null,
        isVerified: false,
        identityVerified: false,
        identityVerifiedAt: null,
        onboardingCompletedAt: null,
        isDeactivated: true,
        tokenVersion: Number(user.tokenVersion ?? 0) + 1,
        // Referral attribution is personal data, not a financial record:
        // clear it on erasure (ADR 0006 §7). Commission rows keep their own
        // clientUserId snapshot for the statutory audit trail.
        referredByAffiliateId: null,
      },
      { transaction: t, validate: false },
    );
    counts.users = 1;

    // Soft-delete last so foreign keys/history still resolve to the internal id.
    await user.destroy({ transaction: t });

    // Delete private S3 objects after all database writes and before commit.
    // If cleanup fails, the transaction rolls back (keeping asset rows) so the
    // hourly worker retries; repeated S3 deletes are idempotent.
    const s3Result = await deleteStoredObjects(s3Keys);
    counts.s3Objects = s3Result.deleted;
    counts.s3Failures = s3Result.failed;
    if (s3Result.failed > 0) {
      throw new AppError(
        503,
        "Private storage cleanup failed; account deletion will retry",
        true,
        "Account deletion could not finish cleaning private files; it will retry automatically.",
      );
    }

    if (ownTransaction) await t.commit();
    return counts;
  } catch (error) {
    if (ownTransaction && !t.finished) await t.rollback();
    throw error;
  }
}

export default { anonymizeAccount };
