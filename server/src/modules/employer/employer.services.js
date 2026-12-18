import crypto from "node:crypto";
import { Op } from "sequelize";
import db from "../../database/index.js";
import { sequelize } from "../../configs/database.js";
import { roleTemplates } from "../../database/templates.js";
import jwtUtils from "../../middlewares/jwt.middleware.js";
import bcryptUtil from "../../utils/bcrypt.util.js";
import { AppError } from "../../utils/error.class.js";
import { errorLogger } from "../../utils/loggers.js";
import { maskContactInfo } from "../../utils/contactMask.util.js";
import { generateDownloadUrl, stableDisplayImageUrl } from "../../configs/s3Configs.js";
import { FRONTEND_URL } from "../../configs/serverConfig.js";
import { AUDIT_LOGS_CONSTANTS } from "../../configs/constants.js";
import auditLogsRepository from "../auditLogs/auditLogs.repository.js";
import authServices from "../auth/auth.service.js";
import permissionServices from "../permission/permission.services.js";
import chatServices from "../chat/chat.services.js";
import emailQueue from "../../jobs/queues/email.queue.js";
import employerInviteTemplate from "../../services/email/templates/employerInviteTemplate.js";

const EMPLOYER_ROLES = ["employer_root", "employer_rep"];
const ADMIN_ROLES = ["admin", "super_admin"];
const INVITE_TTL_DAYS = 7;

const generateToken = () => crypto.randomBytes(32).toString("hex");
const hashToken = (token) =>
  crypto.createHash("sha256").update(String(token)).digest("hex");
const buildJoinLink = (token) =>
  `${String(FRONTEND_URL || "").replace(/\/$/, "")}/join/employer/${token}`;

const fullName = (user) =>
  [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim() || null;

// Exported for the admin hiring oversight services (ADR 0017), which reuse
// the exact same minimised candidate DTO employers see (ADR 0017 §7.4).
export { fullName };

// ---------------------------------------------------------------------------
// Employer profile resolution
// ---------------------------------------------------------------------------

/**
 * Resolve the EmployerProfile for any employer user (root or rep) through the
 * UserRole link (relatedType "EmployerProfile", relatedId -> profile id). Reps
 * share their root's company profile.
 */
export async function getEmployerProfileForUser(userId) {
  const userRole = await db.UserRole.findOne({
    where: { userId, isActive: true, relatedType: "EmployerProfile" },
  });
  if (!userRole || !userRole.relatedId) {
    throw new AppError(404, "Employer profile not found", true, "Employer profile not found");
  }
  const profile = await db.EmployerProfile.findByPk(userRole.relatedId);
  if (!profile) {
    throw new AppError(404, "Employer profile not found", true, "Employer profile not found");
  }
  return profile;
}

// ---------------------------------------------------------------------------
// Invites (admin -> employer_root, employer_root -> employer_rep)
// ---------------------------------------------------------------------------

async function sendInviteEmail({ invite, inviter, token, roleLabel }) {
  const link = buildJoinLink(token);
  const html = employerInviteTemplate({
    inviteLink: link,
    companyName: invite.companyName,
    inviterName: fullName(inviter),
    roleLabel,
    expiresAt: invite.expiresAt,
    personalisedMessage: invite.personalisedMessage || null,
  });
  await emailQueue.add("sendEmail", {
    to: invite.email,
    subject: `You're invited to hire on Germany Assist — ${invite.companyName}`,
    html,
  });
  return link;
}

// The inviter's role decides the invite kind (admin -> new employer_root,
// employer_root -> team rep), so always load it with the invite.
const INVITER_INCLUDE = {
  model: db.User,
  as: "invitedBy",
  attributes: ["id", "firstName", "lastName", "email"],
  include: [{ model: db.UserRole, attributes: ["role"] }],
};

const inviteDto = (invite, { signupUrl = null } = {}) => ({
  id: invite.id,
  email: invite.email,
  companyName: invite.companyName,
  status: invite.status,
  expiresAt: invite.expiresAt,
  acceptedAt: invite.acceptedAt,
  lastSentAt: invite.lastSentAt,
  createdAt: invite.createdAt,
  invitedBy: invite.invitedBy ? fullName(invite.invitedBy) : null,
  personalisedMessage: invite.personalisedMessage || null,
  autoVerify: invite.autoVerify !== false,
  ...(signupUrl ? { signupUrl } : {}),
});

/**
 * Create an invite. The inviter's role decides the kind: an admin/super_admin
 * invite onboards a new employer_root (a fresh EmployerProfile is created on
 * accept); an employer_root invite onboards an employer_rep linked to the
 * inviter's existing company profile. Only the SHA-256 hash of the raw token is
 * stored; the raw token is returned once.
 *
 * `personalisedMessage` (ADR 0017 D3) is an optional note from the inviting
 * admin rendered in the invite email. `autoVerify` (ADR 0016 D1, landed
 * together with ADR 0017) defaults to true: accepting an admin invite verifies
 * the employer profile.
 */
export async function createInvite(
  { email, companyName, personalisedMessage = null, autoVerify = true },
  inviter,
) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!normalizedEmail) {
    throw new AppError(422, "Email is required", true, "Email is required");
  }
  const inviterRole = inviter?.UserRole?.role || inviter?.role;
  const isAdminInvite = ADMIN_ROLES.includes(inviterRole);
  const isEmployerInvite = inviterRole === "employer_root";
  if (!isAdminInvite && !isEmployerInvite) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }

  let resolvedCompanyName = String(companyName || "").trim();
  let inviterProfile = null;
  if (isEmployerInvite) {
    inviterProfile = await getEmployerProfileForUser(inviter.id);
    if (!resolvedCompanyName) resolvedCompanyName = inviterProfile.companyName;
  }
  if (!resolvedCompanyName) {
    throw new AppError(422, "Company name is required", true, "Company name is required");
  }

  const existingUser = await db.User.findOne({
    where: { email: normalizedEmail },
    attributes: ["id"],
  });
  if (existingUser) {
    throw new AppError(409, "User already exists", true, "Email already in use");
  }
  const existingPending = await db.EmployerInvite.findOne({
    where: { email: normalizedEmail, status: "pending" },
  });
  if (existingPending) {
    throw new AppError(409, "Invite already pending", true, "An invite is already pending for this email");
  }

  const rawToken = generateToken();
  const invite = await db.EmployerInvite.create({
    email: normalizedEmail,
    tokenHash: hashToken(rawToken),
    companyName: resolvedCompanyName,
    status: "pending",
    invitedByUserId: inviter.id,
    expiresAt: new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000),
    lastSentAt: new Date(),
    personalisedMessage: personalisedMessage ? String(personalisedMessage).trim() || null : null,
    // Team invites (employer_root -> rep) never auto-verify a company; the
    // flag only matters for admin invites that onboard a new employer_root.
    autoVerify: isAdminInvite ? autoVerify !== false : false,
  });

  const roleLabel = isAdminInvite ? "Employer" : "Team member";
  const signupUrl = await sendInviteEmail({
    invite,
    inviter,
    token: rawToken,
    roleLabel,
  });

  await auditLogsRepository.createNewLogRecord({
    action: isAdminInvite ? "employer.invite_created" : "employer.team_invite_created",
    reason: "Employer invite generated",
    entityType: "EmployerInvite",
    entityId: invite.id,
    newValue: { id: invite.id, email: invite.email, companyName: invite.companyName },
    actorType: isAdminInvite ? AUDIT_LOGS_CONSTANTS.ACTOR_ADMIN : AUDIT_LOGS_CONSTANTS.ACTOR_PROVIDER,
    actorId: inviter.id,
  });

  return { ...inviteDto(invite), signupUrl };
}

/**
 * Bulk invite creation (ADR 0017 D3 invite centre). Creates one invite per
 * email and returns a per-row result list so the admin sees exactly what
 * happened: created (with the one-time signup link), skipped-duplicate
 * (user already exists or a pending invite is already open) or failed.
 * Only admin/super_admin inviters reach this path (controller gate).
 */
export async function adminBulkCreateInvites(
  { emails = [], companyName, personalisedMessage = null, autoVerify = true },
  inviter,
) {
  const inviterRole = inviter?.UserRole?.role || inviter?.role;
  if (!ADMIN_ROLES.includes(inviterRole)) {
    throw new AppError(403, "Forbidden", true, "Forbidden");
  }
  const list = (Array.isArray(emails) ? emails : [])
    .map((entry) => String(entry || "").trim().toLowerCase())
    .filter(Boolean);
  // De-duplicate within the request itself; the first occurrence wins.
  const uniqueEmails = [...new Set(list)];
  if (uniqueEmails.length === 0) {
    throw new AppError(422, "At least one email is required", true, "At least one email is required");
  }
  if (uniqueEmails.length > 100) {
    throw new AppError(422, "Too many emails", true, "Invite at most 100 employers at once");
  }
  if (!String(companyName || "").trim()) {
    throw new AppError(422, "Company name is required", true, "Company name is required");
  }

  const results = [];
  for (const email of uniqueEmails) {
    try {
      const created = await createInvite(
        { email, companyName, personalisedMessage, autoVerify },
        inviter,
      );
      results.push({ email, status: "created", inviteId: created.id, signupUrl: created.signupUrl });
    } catch (error) {
      if (error instanceof AppError && error.httpCode === 409) {
        results.push({ email, status: "skipped-duplicate", reason: error.publicMessage || error.message });
      } else if (error instanceof AppError && error.httpCode === 422) {
        results.push({ email, status: "failed", reason: error.publicMessage || error.message });
      } else {
        throw error;
      }
    }
  }

  await auditLogsRepository.createNewLogRecord({
    action: "employer.invite_bulk_created",
    reason: "Bulk employer invites generated",
    entityType: "EmployerInvite",
    entityId: null,
    newValue: {
      requested: uniqueEmails.length,
      created: results.filter((r) => r.status === "created").length,
      skipped: results.filter((r) => r.status === "skipped-duplicate").length,
      failed: results.filter((r) => r.status === "failed").length,
    },
    actorType: AUDIT_LOGS_CONSTANTS.ACTOR_ADMIN,
    actorId: inviter.id,
  });

  return { results };
}

/**
 * List invites for the admin invite centre. Pending invites past their expiry
 * are marked "expired" lazily first so the status funnel stays truthful
 * (ADR 0017 D3 expiry management).
 */
export async function adminListInvites() {
  await db.EmployerInvite.update(
    { status: "expired" },
    { where: { status: "pending", expiresAt: { [Op.lt]: new Date() } } },
  );
  const invites = await db.EmployerInvite.findAll({
    order: [["createdAt", "DESC"]],
    include: [INVITER_INCLUDE],
  });
  return invites.map((invite) => inviteDto(invite));
}

export async function revokeInvite(inviteId, actor) {
  const invite = await db.EmployerInvite.findByPk(inviteId);
  if (!invite) throw new AppError(404, "Invite not found", true, "Invite not found");
  if (invite.status !== "pending") {
    throw new AppError(409, "Only pending invites can be revoked", true, "Invite is not pending");
  }
  await invite.update({ status: "revoked" });
  await auditLogsRepository.createNewLogRecord({
    action: "employer.invite_revoked",
    reason: "Employer invite revoked",
    entityType: "EmployerInvite",
    entityId: invite.id,
    oldValue: { status: "pending" },
    newValue: { status: "revoked" },
    actorType: AUDIT_LOGS_CONSTANTS.ACTOR_ADMIN,
    actorId: actor.id,
  });
  return { id: invite.id, status: invite.status };
}

export async function resendInvite(inviteId, actor) {
  const invite = await db.EmployerInvite.findByPk(inviteId, {
    include: [INVITER_INCLUDE],
  });
  if (!invite) throw new AppError(404, "Invite not found", true, "Invite not found");
  if (invite.status !== "pending") {
    throw new AppError(409, "Only pending invites can be resent", true, "Invite is not pending");
  }
  // Rotate the token so old links stop working, then resend.
  const rawToken = generateToken();
  await invite.update({
    tokenHash: hashToken(rawToken),
    lastSentAt: new Date(),
    expiresAt: new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000),
  });
  const inviterRole = invite.invitedBy?.UserRole?.role;
  const roleLabel = ADMIN_ROLES.includes(inviterRole) ? "Employer" : "Team member";
  const signupUrl = await sendInviteEmail({
    invite,
    inviter: invite.invitedBy,
    token: rawToken,
    roleLabel,
  });
  return { ...inviteDto(invite), signupUrl };
}

// ---------------------------------------------------------------------------
// Public invite validation + accept
// ---------------------------------------------------------------------------

/**
 * Resolve a raw invite token to a pending, unexpired invite. Marks an expired
 * pending invite as "expired" lazily so the status stays truthful.
 */
export async function getInviteByToken(rawToken) {
  if (typeof rawToken !== "string" || !rawToken.trim()) return null;
  const invite = await db.EmployerInvite.findOne({
    where: { tokenHash: hashToken(rawToken.trim()) },
    include: [INVITER_INCLUDE],
  });
  if (!invite) return null;
  if (invite.status === "pending" && invite.expiresAt && new Date(invite.expiresAt) < new Date()) {
    await invite.update({ status: "expired" });
    return null;
  }
  if (invite.status !== "pending") return null;
  return invite;
}

export async function validateInviteToken(rawToken) {
  const invite = await getInviteByToken(rawToken);
  if (!invite) return { valid: false };
  const inviterRole = invite.invitedBy?.UserRole?.role;
  return {
    valid: true,
    email: invite.email,
    companyName: invite.companyName,
    // "employer" for an admin invite (new company), "team" for a rep invite.
    kind: ADMIN_ROLES.includes(inviterRole) ? "employer" : "team",
    expiresAt: invite.expiresAt,
  };
}

/**
 * Accept an invite: create the User + UserRole (+ EmployerProfile for a new
 * employer_root), mark the invite accepted, send the verification email and
 * return a session. The inviter's role decides whether this onboards a new
 * employer_root or an employer_rep linked to the inviter's company.
 */
export async function acceptInvite({
  token,
  firstName,
  lastName,
  password,
  companyName,
  about,
  website,
  city,
  industry,
}) {
  const invite = await getInviteByToken(token);
  if (!invite) {
    throw new AppError(410, "Invite is not valid", true, "This invitation is not valid, has expired, or was already used.");
  }
  const normalizedEmail = invite.email;
  const existing = await db.User.findOne({ where: { email: normalizedEmail }, attributes: ["id"] });
  if (existing) {
    throw new AppError(409, "User already exists", false, "Email already in use");
  }
  if (!password || String(password).length < 8) {
    throw new AppError(422, "Password is required", true, "Password must be at least 8 characters");
  }

  const inviterRole = invite.invitedBy?.UserRole?.role;
  const isAdminInvite = ADMIN_ROLES.includes(inviterRole);

  const t = await sequelize.transaction();
  try {
    const hashedPassword = await bcryptUtil.hashPasswordAsync(password);
    let role;
    let createdUser;

    if (isAdminInvite) {
      // New employer_root: create the company profile, then link the role.
      role = "employer_root";
      const user = await db.User.create(
        {
          firstName: firstName || null,
          lastName: lastName || null,
          email: normalizedEmail,
          password: hashedPassword,
          isVerified: false,
          UserRole: { role, relatedType: "EmployerProfile", relatedId: null },
        },
        { transaction: t, include: [{ model: db.UserRole }] },
      );
      // ADR 0016 D1 (landed together with ADR 0017): an admin invite counts as
      // verification when the invite carries autoVerify — the admin has already
      // vetted the employer by choosing to invite them.
      const autoVerify = isAdminInvite && invite.autoVerify !== false;
      const profile = await db.EmployerProfile.create(
        {
          userId: user.id,
          companyName: String(companyName || invite.companyName).trim(),
          about: about || null,
          website: website || null,
          city: city || null,
          industry: industry || null,
          ...(autoVerify
            ? {
                isVerified: true,
                verifiedVia: "admin_invite",
                verifiedByUserId: invite.invitedByUserId,
                verifiedAt: new Date(),
              }
            : {}),
        },
        { transaction: t },
      );
      await user.UserRole.update(
        { relatedId: profile.id, relatedType: "EmployerProfile" },
        { transaction: t },
      );
      await permissionServices.initPermissions(user.id, roleTemplates.employer_root, t);
      createdUser = user;
    } else {
      // employer_root team invite: create an employer_rep linked to the
      // inviter's existing company profile.
      role = "employer_rep";
      const inviterProfile = await getEmployerProfileForUser(invite.invitedByUserId);
      const user = await db.User.create(
        {
          firstName: firstName || null,
          lastName: lastName || null,
          email: normalizedEmail,
          password: hashedPassword,
          isVerified: false,
          UserRole: {
            role,
            relatedType: "EmployerProfile",
            relatedId: inviterProfile.id,
          },
        },
        { transaction: t, include: [{ model: db.UserRole }] },
      );
      await permissionServices.initPermissions(user.id, roleTemplates.employer_rep, t);
      createdUser = user;
    }

    await invite.update(
      { status: "accepted", acceptedAt: new Date(), acceptedByUserId: createdUser.id },
      { transaction: t },
    );
    await t.commit();

    await authServices.sendVerificationEmail(normalizedEmail, createdUser.id);

    const freshUser = await db.User.findByPk(createdUser.id, {
      include: [{ model: db.UserRole }],
    });
    const { accessToken, refreshToken } = jwtUtils.generateTokens(freshUser);
    return {
      user: {
        id: freshUser.id,
        email: freshUser.email,
        firstName: freshUser.firstName,
        lastName: freshUser.lastName,
        role,
      },
      accessToken,
      refreshToken,
    };
  } catch (error) {
    if (!t.finished) await t.rollback();
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Employer portal — overview + profile
// ---------------------------------------------------------------------------

export async function getOverview(userId) {
  const profile = await getEmployerProfileForUser(userId);
  const [jobPosts, introductions, recent] = await Promise.all([
    db.JobPost.findAll({
      where: { employerProfileId: profile.id },
      attributes: ["status"],
    }),
    db.Introduction.findAll({
      where: { employerProfileId: profile.id },
      attributes: ["status"],
    }),
    db.Introduction.findAll({
      where: { employerProfileId: profile.id },
      order: [["createdAt", "DESC"]],
      limit: 5,
      include: [
        { model: db.User, as: "candidate", attributes: ["id", "firstName", "lastName"] },
        { model: db.JobPost, as: "jobPost", attributes: ["id", "title"], required: false },
      ],
    }),
  ]);
  const countBy = (rows, statuses) => rows.filter((r) => statuses.includes(r.status)).length;
  return {
    profile: { companyName: profile.companyName, isVerified: profile.isVerified },
    stats: {
      activeJobPosts: countBy(jobPosts, ["active"]),
      totalJobPosts: jobPosts.length,
      introductionsSent: countBy(introductions, ["sent"]),
      inConversation: countBy(introductions, ["accepted", "in_conversation"]),
      hired: countBy(introductions, ["hired"]),
      totalIntroductions: introductions.length,
    },
    recentIntroductions: recent.map((row) => introductionDto(row)),
  };
}

const profileDto = (profile) => ({
  id: profile.id,
  companyName: profile.companyName,
  about: profile.about,
  website: profile.website,
  logoUrl: profile.logoUrl,
  city: profile.city,
  industry: profile.industry,
  isVerified: profile.isVerified,
  billingStatus: profile.billingStatus,
  planType: profile.planType,
});

export async function getProfile(userId) {
  const profile = await getEmployerProfileForUser(userId);
  return profileDto(profile);
}

export async function updateProfile(userId, data = {}) {
  const profile = await getEmployerProfileForUser(userId);
  const updatable = ["companyName", "about", "website", "logoUrl", "city", "industry"];
  const changes = {};
  for (const key of updatable) {
    if (data[key] !== undefined) changes[key] = data[key];
  }
  if (changes.companyName !== undefined && !String(changes.companyName).trim()) {
    throw new AppError(422, "Company name cannot be empty", true, "Company name cannot be empty");
  }
  await profile.update(changes);
  return profileDto(profile);
}

// ---------------------------------------------------------------------------
// Employer portal — job posts
// ---------------------------------------------------------------------------

const jobPostDto = (row) => ({
  id: row.id,
  title: row.title,
  description: row.description,
  professionCategory: row.professionCategory,
  employmentType: row.employmentType,
  location: row.location,
  salaryMin: row.salaryMin,
  salaryMax: row.salaryMax,
  germanLevelRequired: row.germanLevelRequired,
  englishLevelRequired: row.englishLevelRequired,
  status: row.status,
  viewsCount: row.viewsCount,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

async function getOwnJobPost(userId, jobPostId) {
  const profile = await getEmployerProfileForUser(userId);
  const jobPost = await db.JobPost.findOne({
    where: { id: jobPostId, employerProfileId: profile.id },
  });
  if (!jobPost) throw new AppError(404, "Job post not found", true, "Job post not found");
  return { profile, jobPost };
}

export async function listJobPosts(userId) {
  const profile = await getEmployerProfileForUser(userId);
  const rows = await db.JobPost.findAll({
    where: { employerProfileId: profile.id },
    order: [["createdAt", "DESC"]],
  });
  // Attach introduction counts per post.
  const counts = await db.Introduction.findAll({
    where: { employerProfileId: profile.id, jobPostId: { [Op.ne]: null } },
    attributes: ["jobPostId"],
  });
  const countMap = counts.reduce((acc, row) => {
    acc[row.jobPostId] = (acc[row.jobPostId] || 0) + 1;
    return acc;
  }, {});
  return rows.map((row) => ({
    ...jobPostDto(row),
    introductionsCount: countMap[row.id] || 0,
  }));
}

const JOB_POST_STATUSES = ["draft", "active", "paused", "closed"];
const EMPLOYMENT_TYPES = ["full_time", "part_time", "contract", "internship", "ausbildung"];
const LEVELS = ["none", "a1", "a2", "b1", "b2", "c1", "c2"];

function validateJobPostInput(data, { partial = false } = {}) {
  const out = {};
  if (!partial || data.title !== undefined) {
    if (!String(data.title || "").trim()) {
      throw new AppError(422, "Title is required", true, "Title is required");
    }
    out.title = String(data.title).trim();
  }
  if (!partial || data.description !== undefined) {
    if (!String(data.description || "").trim()) {
      throw new AppError(422, "Description is required", true, "Description is required");
    }
    out.description = String(data.description).trim();
  }
  if (data.professionCategory !== undefined) out.professionCategory = data.professionCategory || null;
  if (data.employmentType !== undefined) {
    if (data.employmentType && !EMPLOYMENT_TYPES.includes(data.employmentType)) {
      throw new AppError(422, "Invalid employment type", true, "Invalid employment type");
    }
    out.employmentType = data.employmentType || null;
  }
  if (data.location !== undefined) out.location = data.location || null;
  if (data.salaryMin !== undefined) out.salaryMin = data.salaryMin === null || data.salaryMin === "" ? null : Number(data.salaryMin);
  if (data.salaryMax !== undefined) out.salaryMax = data.salaryMax === null || data.salaryMax === "" ? null : Number(data.salaryMax);
  if (data.germanLevelRequired !== undefined) {
    if (!LEVELS.includes(data.germanLevelRequired)) {
      throw new AppError(422, "Invalid German level", true, "Invalid German level");
    }
    out.germanLevelRequired = data.germanLevelRequired;
  }
  if (data.englishLevelRequired !== undefined) {
    if (!LEVELS.includes(data.englishLevelRequired)) {
      throw new AppError(422, "Invalid English level", true, "Invalid English level");
    }
    out.englishLevelRequired = data.englishLevelRequired;
  }
  if (data.status !== undefined) {
    if (!JOB_POST_STATUSES.includes(data.status)) {
      throw new AppError(422, "Invalid status", true, "Invalid status");
    }
    out.status = data.status;
  }
  return out;
}

export async function createJobPost(userId, data = {}) {
  const profile = await getEmployerProfileForUser(userId);
  const values = validateJobPostInput(data);
  const jobPost = await db.JobPost.create({
    ...values,
    employerProfileId: profile.id,
    createdByUserId: userId,
    status: values.status || "draft",
  });
  return jobPostDto(jobPost);
}

export async function getJobPost(userId, jobPostId) {
  const { jobPost } = await getOwnJobPost(userId, jobPostId);
  return jobPostDto(jobPost);
}

export async function updateJobPost(userId, jobPostId, data = {}) {
  const { jobPost } = await getOwnJobPost(userId, jobPostId);
  const values = validateJobPostInput(data, { partial: true });
  await jobPost.update(values);
  return jobPostDto(jobPost);
}

export async function deleteJobPost(userId, jobPostId) {
  const { jobPost } = await getOwnJobPost(userId, jobPostId);
  await jobPost.destroy(); // soft delete (paranoid)
  return { id: jobPostId, deleted: true };
}

// ---------------------------------------------------------------------------
// Employer portal — candidate search (opted-in clients only, server-side)
// ---------------------------------------------------------------------------

async function photoUrlFor(user) {
  const pic = user.profilePicture?.[0];
  if (!pic) return null;
  if (pic.isLocal) {
    // Candidate photos are display pictures under the public images/users/
    // prefix: stable /media URL, not a presigned URL that expires in minutes.
    const stable = stableDisplayImageUrl(pic.url);
    if (stable) return stable;
    try {
      return await generateDownloadUrl(pic.url);
    } catch {
      return null;
    }
  }
  return pic.url || null;
}

// Exported for the admin hiring oversight services (ADR 0017), which reuse
// the exact same minimised candidate DTO employers see (ADR 0017 §7.4).
export async function candidateDto(user) {
  const profile = user.UserProfile || {};
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    name: fullName(user),
    photo: await photoUrlFor(user),
    headline: [profile.background, profile.city].filter(Boolean).join(" · ") || null,
    background: profile.background || null,
    objective: profile.objective || null,
    readiness: profile.readiness || null,
    germanLevel: profile.germanLevel || null,
    englishLevel: profile.englishLevel || null,
    city: profile.city || null,
    nationality: profile.nationality || null,
    countryOfResidence: profile.countryOfResidence || null,
    identityVerified: Boolean(user.identityVerified),
    openToWorkSince: profile.openToWorkSince || null,
    // NOTE: email and phone are intentionally never exposed (ADR 0015 §3.3.5).
  };
}

// Exported for the admin hiring oversight services (ADR 0017 D4): admin
// candidate search runs over the exact same opted-in pool with the same
// server-side openToWork enforcement employers see.
export const CANDIDATE_INCLUDE = [
  {
    model: db.UserRole,
    required: true,
    where: { role: "client", isActive: true },
    attributes: ["role"],
  },
  {
    model: db.UserProfile,
    required: true,
    where: { openToWork: true }, // server-side opt-in enforcement (ADR 0015)
  },
  {
    model: db.Asset,
    as: "profilePicture",
    required: false,
    attributes: ["url", "isLocal", "name"],
  },
];

export async function searchCandidates(userId, filters = {}) {
  await getEmployerProfileForUser(userId); // caller must be an employer
  const {
    search,
    background,
    germanLevel,
    englishLevel,
    city,
    readiness,
    nationality,
    objective,
    page = 1,
    limit = 12,
  } = filters;

  const profileWhere = { openToWork: true };
  if (background) profileWhere.background = background;
  if (germanLevel) profileWhere.germanLevel = germanLevel;
  if (englishLevel) profileWhere.englishLevel = englishLevel;
  if (city) profileWhere.city = { [Op.iLike]: `%${String(city).trim()}%` };
  if (readiness) profileWhere.readiness = readiness;
  if (nationality) profileWhere.nationality = nationality;
  if (objective) profileWhere.objective = objective;

  const userWhere = {};
  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    userWhere[Op.or] = [
      { firstName: { [Op.iLike]: term } },
      { lastName: { [Op.iLike]: term } },
      { fullName: { [Op.iLike]: term } },
    ];
  }

  const pageNumber = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(limit) || 12));
  const { rows, count } = await db.User.findAndCountAll({
    where: userWhere,
    include: [
      { ...CANDIDATE_INCLUDE[0] },
      { ...CANDIDATE_INCLUDE[1], where: profileWhere },
      { ...CANDIDATE_INCLUDE[2] },
    ],
    order: [["createdAt", "DESC"]],
    limit: pageSize,
    offset: (pageNumber - 1) * pageSize,
    distinct: true,
  });

  return {
    data: await Promise.all(rows.map((user) => candidateDto(user))),
    meta: {
      page: pageNumber,
      totalPages: Math.max(1, Math.ceil(count / pageSize)),
      total: count,
    },
  };
}

export async function getCandidate(userId, candidateId) {
  await getEmployerProfileForUser(userId);
  const candidate = await db.User.findByPk(candidateId, {
    include: CANDIDATE_INCLUDE.map((inc) => ({ ...inc })),
  });
  // 403 (not 404) when the candidate exists but has not opted in, so the
  // employer gets an honest "not available" rather than a misleading missing.
  if (!candidate) {
    const exists = await db.User.findByPk(candidateId, { attributes: ["id"] });
    if (exists) {
      throw new AppError(403, "Candidate is not available", true, "This candidate is not visible to employers");
    }
    throw new AppError(404, "Candidate not found", true, "Candidate not found");
  }
  return candidateDto(candidate);
}

// ---------------------------------------------------------------------------
// Employer portal — introductions (the monetization anchor)
// ---------------------------------------------------------------------------

const INTRODUCTION_STATUSES = ["sent", "accepted", "declined", "in_conversation", "hired", "closed"];

function introductionDto(row) {
  return {
    id: row.id,
    status: row.status,
    source: row.source,
    message: row.message || null,
    employerNotes: row.employerNotes || null,
    feeAmount: row.feeAmount === null || row.feeAmount === undefined ? null : Number(row.feeAmount),
    feeStatus: row.feeStatus,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    candidate: row.candidate
      ? {
          id: row.candidate.id,
          name: fullName(row.candidate),
          firstName: row.candidate.firstName,
          lastName: row.candidate.lastName,
        }
      : null,
    jobPost: row.jobPost ? { id: row.jobPost.id, title: row.jobPost.title } : null,
  };
}

const INTRODUCTION_INCLUDE = [
  { model: db.User, as: "candidate", attributes: ["id", "firstName", "lastName"] },
  { model: db.JobPost, as: "jobPost", attributes: ["id", "title"], required: false },
];

export async function listIntroductions(userId, { status, page = 1, limit = 20 } = {}) {
  const profile = await getEmployerProfileForUser(userId);
  const where = { employerProfileId: profile.id };
  if (status && status !== "all") {
    if (!INTRODUCTION_STATUSES.includes(status)) {
      throw new AppError(422, "Invalid status filter", true, "Invalid status filter");
    }
    where.status = status;
  }
  const pageNumber = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(limit) || 20));
  const { rows, count } = await db.Introduction.findAndCountAll({
    where,
    order: [["createdAt", "DESC"]],
    limit: pageSize,
    offset: (pageNumber - 1) * pageSize,
    include: INTRODUCTION_INCLUDE.map((inc) => ({ ...inc })),
  });
  return {
    data: rows.map((row) => introductionDto(row)),
    meta: {
      page: pageNumber,
      totalPages: Math.max(1, Math.ceil(count / pageSize)),
      total: count,
    },
  };
}

/**
 * Create an introduction. Two sources (ADR 0015 §1):
 * - contact_request: structured interest request, status "sent"; the candidate
 *   accepts/declines before a chat opens.
 * - direct_message: opens a chat immediately, status "in_conversation".
 * The initial message is contact-masked so off-platform contact details never
 * land in the record.
 */
export async function createIntroduction(userId, data = {}) {
  const profile = await getEmployerProfileForUser(userId);
  const { candidateUserId, jobPostId = null, source, message = "" } = data;
  if (!["contact_request", "direct_message"].includes(source)) {
    throw new AppError(422, "Invalid source", true, "Invalid source");
  }
  const candidateId = Number(candidateUserId);
  if (!Number.isInteger(candidateId) || candidateId <= 0) {
    throw new AppError(422, "Invalid candidate", true, "Invalid candidate");
  }

  // Candidate must be an opted-in client (server-side, never client-side).
  const candidate = await db.User.findByPk(candidateId, {
    include: [
      { model: db.UserRole, required: true, where: { role: "client", isActive: true } },
      { model: db.UserProfile, required: true, where: { openToWork: true } },
    ],
  });
  if (!candidate) {
    throw new AppError(403, "Candidate is not available", true, "This candidate is not visible to employers");
  }

  // A job post reference must be one of the employer's own ACTIVE posts.
  let jobPost = null;
  if (jobPostId) {
    jobPost = await db.JobPost.findOne({
      where: { id: jobPostId, employerProfileId: profile.id, status: "active" },
    });
    if (!jobPost) {
      throw new AppError(422, "Invalid job post", true, "Job post must be one of your active posts");
    }
  }

  // Contact masking on the initial message (monetization + privacy control).
  const masked = maskContactInfo(String(message || ""));

  // One active introduction per employer+candidate pair keeps the pipeline
  // honest — no duplicate reach-outs to the same candidate.
  const existing = await db.Introduction.findOne({
    where: {
      employerProfileId: profile.id,
      candidateUserId: candidateId,
      status: { [Op.in]: ["sent", "accepted", "in_conversation", "hired"] },
    },
  });
  if (existing) {
    throw new AppError(409, "Introduction already exists", true, "You already have an active introduction with this candidate");
  }

  const introduction = await db.Introduction.create({
    employerProfileId: profile.id,
    candidateUserId: candidateId,
    jobPostId: jobPost ? jobPost.id : null,
    source,
    status: source === "direct_message" ? "in_conversation" : "sent",
    message: masked.text || null,
  });

  // Direct messages open a chat thread immediately through the existing chat
  // system (contact masking already runs in sendMessage).
  let conversation = null;
  if (source === "direct_message") {
    conversation = await chatServices.startEmployerCandidateConversation(userId, candidateId);
  }

  const full = await db.Introduction.findByPk(introduction.id, {
    include: INTRODUCTION_INCLUDE.map((inc) => ({ ...inc })),
  });
  return { ...introductionDto(full), conversationId: conversation?.id || null };
}

// Employer-allowed status transitions (candidate-driven ones are separate).
const EMPLOYER_TRANSITIONS = {
  sent: [], // awaiting the candidate
  accepted: ["in_conversation", "closed"],
  in_conversation: ["hired", "closed"],
  hired: ["closed"],
  declined: ["closed"],
  closed: [],
};

export async function updateIntroduction(userId, introductionId, data = {}) {
  const profile = await getEmployerProfileForUser(userId);
  const introduction = await db.Introduction.findOne({
    where: { id: introductionId, employerProfileId: profile.id },
  });
  if (!introduction) {
    throw new AppError(404, "Introduction not found", true, "Introduction not found");
  }
  const changes = {};
  if (data.status !== undefined) {
    if (!INTRODUCTION_STATUSES.includes(data.status)) {
      throw new AppError(422, "Invalid status", true, "Invalid status");
    }
    const allowed = EMPLOYER_TRANSITIONS[introduction.status] || [];
    if (data.status !== introduction.status && !allowed.includes(data.status)) {
      throw new AppError(
        409,
        "Invalid status transition",
        true,
        `Cannot move an introduction from ${introduction.status} to ${data.status}`,
      );
    }
    changes.status = data.status;
  }
  if (data.employerNotes !== undefined) {
    changes.employerNotes = data.employerNotes || null;
  }
  await introduction.update(changes);

  // Opening the conversation from an accepted request creates the chat thread.
  let conversation = null;
  if (changes.status === "in_conversation" && introduction.source === "contact_request") {
    conversation = await chatServices.startEmployerCandidateConversation(userId, introduction.candidateUserId);
  }

  const full = await db.Introduction.findByPk(introduction.id, {
    include: INTRODUCTION_INCLUDE.map((inc) => ({ ...inc })),
  });
  return { ...introductionDto(full), conversationId: conversation?.id || null };
}

// ---------------------------------------------------------------------------
// Employer portal — team (employer_root only)
// ---------------------------------------------------------------------------

export async function listTeam(userId) {
  const profile = await getEmployerProfileForUser(userId);
  const roles = await db.UserRole.findAll({
    where: {
      relatedId: profile.id,
      relatedType: "EmployerProfile",
      role: { [Op.in]: EMPLOYER_ROLES },
    },
    include: [{ model: db.User, attributes: ["id", "firstName", "lastName", "email", "isVerified"] }],
    order: [["createdAt", "ASC"]],
  });
  return roles.map((role) => ({
    userId: role.userId,
    role: role.role,
    isActive: role.isActive,
    name: fullName(role.User),
    email: role.User?.email || null,
    isVerified: Boolean(role.User?.isVerified),
    createdAt: role.createdAt,
  }));
}

export async function revokeTeamMember(userId, targetUserId) {
  const profile = await getEmployerProfileForUser(userId);
  const targetId = Number(targetUserId);
  if (!Number.isInteger(targetId) || targetId <= 0) {
    throw new AppError(422, "Invalid user id", true, "Invalid user id");
  }
  if (targetId === Number(userId)) {
    throw new AppError(422, "Cannot revoke yourself", true, "You cannot revoke your own access");
  }
  const role = await db.UserRole.findOne({
    where: {
      userId: targetId,
      relatedId: profile.id,
      relatedType: "EmployerProfile",
      role: "employer_rep",
    },
  });
  if (!role) {
    throw new AppError(404, "Team member not found", true, "Team member not found");
  }
  await role.update({ isActive: false, deactivatedAt: new Date() });
  await auditLogsRepository.createNewLogRecord({
    action: "employer.team_member_revoked",
    reason: "Employer team member access revoked",
    entityType: "UserRole",
    entityId: role.id,
    oldValue: { isActive: true },
    newValue: { isActive: false },
    actorType: AUDIT_LOGS_CONSTANTS.ACTOR_PROVIDER,
    actorId: userId,
  });
  return { userId: targetId, isActive: false };
}

// ---------------------------------------------------------------------------
// Candidate side (client) — open-to-work + opportunity requests
// ---------------------------------------------------------------------------

export async function setOpenToWork(userId, openToWork) {
  if (typeof openToWork !== "boolean") {
    throw new AppError(422, "openToWork must be a boolean", true, "openToWork must be a boolean");
  }
  const profile = await db.UserProfile.findOne({ where: { userId } });
  if (!profile) {
    throw new AppError(404, "Profile not found", true, "Profile not found");
  }
  await profile.update({
    openToWork,
    // ADR 0015 review L5: never destroy the opt-in timestamp on opt-out — it is
    // analytics data (ADR §4.1). Only set it when opting in.
    ...(openToWork ? { openToWorkSince: profile.openToWorkSince || new Date() } : {}),
  });
  return { openToWork: profile.openToWork, openToWorkSince: profile.openToWorkSince };
}

export async function listOpportunityRequests(userId) {
  const rows = await db.Introduction.findAll({
    where: {
      candidateUserId: userId,
      source: "contact_request",
      status: { [Op.in]: ["sent", "accepted", "declined"] },
    },
    order: [["createdAt", "DESC"]],
    include: [
      {
        model: db.EmployerProfile,
        as: "employerProfile",
        attributes: ["id", "companyName", "logoUrl", "city", "industry"],
      },
      { model: db.JobPost, as: "jobPost", attributes: ["id", "title"], required: false },
    ],
  });
  return rows.map((row) => ({
    id: row.id,
    status: row.status,
    message: row.message || null,
    createdAt: row.createdAt,
    employer: row.employerProfile
      ? {
          id: row.employerProfile.id,
          companyName: row.employerProfile.companyName,
          logoUrl: row.employerProfile.logoUrl,
          city: row.employerProfile.city,
          industry: row.employerProfile.industry,
        }
      : null,
    jobPost: row.jobPost ? { id: row.jobPost.id, title: row.jobPost.title } : null,
  }));
}

async function getOwnOpportunityRequest(userId, introductionId) {
  const introduction = await db.Introduction.findOne({
    where: { id: introductionId, candidateUserId: userId, source: "contact_request" },
  });
  if (!introduction) {
    throw new AppError(404, "Request not found", true, "Request not found");
  }
  return introduction;
}

export async function acceptOpportunityRequest(userId, introductionId) {
  const introduction = await getOwnOpportunityRequest(userId, introductionId);
  if (introduction.status !== "sent") {
    throw new AppError(409, "Request already handled", true, "This request has already been handled");
  }
  await introduction.update({ status: "accepted" });
  // Accepting opens the chat thread through the existing chat system. The
  // employer side of the thread is the company root account (profile.userId).
  const profile = await db.EmployerProfile.findByPk(introduction.employerProfileId);
  const conversation = await chatServices.startEmployerCandidateConversation(
    profile.userId,
    userId,
  );
  return { id: introduction.id, status: introduction.status, conversationId: conversation?.id || null };
}

export async function declineOpportunityRequest(userId, introductionId) {
  const introduction = await getOwnOpportunityRequest(userId, introductionId);
  if (introduction.status !== "sent") {
    throw new AppError(409, "Request already handled", true, "This request has already been handled");
  }
  await introduction.update({ status: "declined" });
  return { id: introduction.id, status: introduction.status };
}

const employerServices = {
  getEmployerProfileForUser,
  createInvite,
  adminBulkCreateInvites,
  adminListInvites,
  revokeInvite,
  resendInvite,
  getInviteByToken,
  validateInviteToken,
  acceptInvite,
  getOverview,
  getProfile,
  updateProfile,
  listJobPosts,
  createJobPost,
  getJobPost,
  updateJobPost,
  deleteJobPost,
  searchCandidates,
  getCandidate,
  listIntroductions,
  createIntroduction,
  updateIntroduction,
  listTeam,
  revokeTeamMember,
  setOpenToWork,
  listOpportunityRequests,
  acceptOpportunityRequest,
  declineOpportunityRequest,
};

export default employerServices;
