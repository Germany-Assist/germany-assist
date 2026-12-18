import { Op } from "sequelize";
import db from "../../database/index.js";
import { sequelize } from "../../configs/database.js";
import { AppError } from "../../utils/error.class.js";
import { AUDIT_LOGS_CONSTANTS } from "../../configs/constants.js";
import auditLogsRepository from "../auditLogs/auditLogs.repository.js";
import { candidateDto, fullName, CANDIDATE_INCLUDE } from "./employer.services.js";

/**
 * Admin hiring marketplace oversight (ADR 0017). Every function here is
 * reachable only through the adminHiringRouter, which is mounted at
 * /admin/hiring and gated to admin/super_admin in the controller.
 *
 * Privacy rules that bind this module (ADR 0017 §7, security ADR 0007):
 * - Candidate search and profile views cover the same opted-in
 *   (openToWork = true) pool employers see — enforced server-side here.
 * - The candidate DTO is the same minimised DTO employers see; email/phone
 *   are never exposed on this surface.
 * - Every candidate search and every candidate profile open is audit-logged.
 * - Introduction payloads never include employerNotes (private to the
 *   employer, ADR 0017 §7.5 / Q4).
 * - Moderation is status-level only; admins never delete employer data.
 */

const INTRODUCTION_STATUSES = ["sent", "accepted", "declined", "in_conversation", "hired", "closed"];
const JOB_POST_STATUSES = ["draft", "active", "paused", "closed"];

const pageParams = (query = {}) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 20));
  return { page, limit, offset: (page - 1) * limit };
};

const meta = (page, limit, count) => ({
  page,
  totalPages: Math.max(1, Math.ceil(count / limit)),
  total: count,
});

// ---------------------------------------------------------------------------
// Overview (D5/D6) — funnel metrics + recent activity
// ---------------------------------------------------------------------------

export async function adminGetOverview() {
  const monthAgo = new Date();
  monthAgo.setDate(monthAgo.getDate() - 30);

  const [
    employerProfiles,
    activeJobPosts,
    totalJobPosts,
    optedInCandidates,
    introductions,
    recentIntroductions,
    recentJobPosts,
    recentInvites,
  ] = await Promise.all([
    db.EmployerProfile.findAll({ attributes: ["id", "isVerified"] }),
    db.JobPost.count({ where: { status: "active" } }),
    db.JobPost.count(),
    db.User.count({
      include: [
        {
          model: db.UserRole,
          required: true,
          where: { role: "client", isActive: true },
          attributes: [],
        },
        {
          model: db.UserProfile,
          required: true,
          where: { openToWork: true },
          attributes: [],
        },
      ],
      distinct: true,
    }),
    db.Introduction.findAll({ attributes: ["status", "createdAt"] }),
    db.Introduction.findAll({
      order: [["createdAt", "DESC"]],
      limit: 8,
      include: [
        { model: db.User, as: "candidate", attributes: ["id", "firstName", "lastName"] },
        { model: db.EmployerProfile, as: "employerProfile", attributes: ["id", "companyName"] },
        { model: db.JobPost, as: "jobPost", attributes: ["id", "title"], required: false },
      ],
    }),
    db.JobPost.findAll({
      order: [["createdAt", "DESC"]],
      limit: 8,
      include: [
        { model: db.EmployerProfile, as: "employerProfile", attributes: ["id", "companyName"] },
      ],
    }),
    db.EmployerInvite.findAll({
      where: { status: "accepted" },
      order: [["acceptedAt", "DESC"]],
      limit: 8,
      attributes: ["id", "email", "companyName", "acceptedAt"],
    }),
  ]);

  const countBy = (statuses) => introductions.filter((r) => statuses.includes(r.status)).length;
  const inLast30Days = (row) => new Date(row.createdAt) >= monthAgo;
  const funnel = {
    sent: countBy(["sent"]),
    accepted: countBy(["accepted"]),
    inConversation: countBy(["in_conversation"]),
    hired: countBy(["hired"]),
    declined: countBy(["declined"]),
    closed: countBy(["closed"]),
    total: introductions.length,
  };
  // Conversion percentages over every introduction that reached each stage.
  // `reachedAccepted` counts everything past "sent" (accepted, in_conversation,
  // hired, closed-after-accept); declined is a response but not a conversion.
  const reachedAccepted = introductions.filter((r) =>
    ["accepted", "in_conversation", "hired"].includes(r.status),
  ).length;
  const reachedConversation = introductions.filter((r) =>
    ["in_conversation", "hired"].includes(r.status),
  ).length;
  const denominator = Math.max(1, introductions.length);

  const recentActivity = [
    ...recentInvites.map((invite) => ({
      type: "invite_accepted",
      at: invite.acceptedAt || invite.createdAt,
      companyName: invite.companyName,
    })),
    ...recentJobPosts.map((post) => ({
      type: "job_post_created",
      at: post.createdAt,
      title: post.title,
      companyName: post.employerProfile?.companyName || null,
    })),
    ...recentIntroductions.map((row) => ({
      type: row.status === "hired" ? "hired" : "introduction",
      at: row.createdAt,
      status: row.status,
      candidateName: fullName(row.candidate),
      companyName: row.employerProfile?.companyName || null,
      jobPostTitle: row.jobPost?.title || null,
    })),
  ]
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, 12);

  return {
    metrics: {
      activeEmployers: employerProfiles.length,
      verifiedEmployers: employerProfiles.filter((p) => p.isVerified).length,
      activeJobPosts,
      totalJobPosts,
      optedInCandidates,
      introductionsLast30Days: introductions.filter(inLast30Days).length,
      hiresLast30Days: introductions.filter((r) => r.status === "hired" && inLast30Days(r)).length,
    },
    funnel: {
      ...funnel,
      // Pricing-evidence conversions (ADR 0017 §6.3): share of all
      // introductions that reached each stage.
      acceptRate: Math.round((reachedAccepted / denominator) * 100),
      conversationRate: Math.round((reachedConversation / denominator) * 100),
      hireRate: Math.round((funnel.hired / denominator) * 100),
    },
    recentActivity,
  };
}

// ---------------------------------------------------------------------------
// Job post oversight (D1)
// ---------------------------------------------------------------------------

const adminJobPostDto = (row) => ({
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
  moderatedStatus: row.moderatedStatus,
  moderationNote: row.moderationNote || null,
  viewsCount: row.viewsCount,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
  employer: row.employerProfile
    ? {
        id: row.employerProfile.id,
        companyName: row.employerProfile.companyName,
        city: row.employerProfile.city || null,
        industry: row.employerProfile.industry || null,
        isVerified: Boolean(row.employerProfile.isVerified),
      }
    : null,
});

const JOB_POST_INCLUDE = [
  {
    model: db.EmployerProfile,
    as: "employerProfile",
    attributes: ["id", "companyName", "city", "industry", "isVerified"],
  },
];

export async function adminListJobPosts(query = {}) {
  const { status, employerId, search } = query;
  const { page, limit, offset } = pageParams(query);
  const where = {};
  if (status && status !== "all") {
    if (!JOB_POST_STATUSES.includes(status)) {
      throw new AppError(422, "Invalid status filter", true, "Invalid status filter");
    }
    where.status = status;
  }
  if (employerId) {
    const id = Number(employerId);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(422, "Invalid employer id", true, "Invalid employer id");
    }
    where.employerProfileId = id;
  }
  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    where[Op.or] = [
      { title: { [Op.iLike]: term } },
      { description: { [Op.iLike]: term } },
    ];
  }

  const { rows, count } = await db.JobPost.findAndCountAll({
    where,
    include: JOB_POST_INCLUDE.map((inc) => ({ ...inc })),
    order: [["createdAt", "DESC"]],
    limit,
    offset,
    distinct: true,
  });

  // Introduction counts per post (one extra aggregate query, not per row).
  const counts = await db.Introduction.findAll({
    where: { jobPostId: { [Op.ne]: null } },
    attributes: ["jobPostId"],
  });
  const countMap = counts.reduce((acc, row) => {
    acc[row.jobPostId] = (acc[row.jobPostId] || 0) + 1;
    return acc;
  }, {});

  return {
    data: rows.map((row) => ({
      ...adminJobPostDto(row),
      introductionsCount: countMap[row.id] || 0,
    })),
    meta: meta(page, limit, count),
  };
}

export async function adminGetJobPost(jobPostId) {
  const row = await db.JobPost.findByPk(jobPostId, {
    include: JOB_POST_INCLUDE.map((inc) => ({ ...inc })),
  });
  if (!row) throw new AppError(404, "Job post not found", true, "Job post not found");
  const introductions = await db.Introduction.findAll({
    where: { jobPostId: row.id },
    order: [["createdAt", "DESC"]],
    include: [
      { model: db.User, as: "candidate", attributes: ["id", "firstName", "lastName"] },
    ],
  });
  return {
    ...adminJobPostDto(row),
    introductions: introductions.map((intro) => ({
      id: intro.id,
      status: intro.status,
      source: intro.source,
      createdAt: intro.createdAt,
      updatedAt: intro.updatedAt,
      candidate: intro.candidate
        ? { id: intro.candidate.id, name: fullName(intro.candidate) }
        : null,
    })),
  };
}

const MODERATION_ACTIONS = ["pause", "close", "flag", "unflag"];

/**
 * Moderate a job post (ADR 0017 D1). Status-level only — admins never delete
 * employer data. pause/close move the employer-visible status; flag/unflag
 * toggle the admin-only moderatedStatus overlay with an optional note.
 * Flagging does not notify the employer in Phase 1 (§7.6).
 */
export async function adminModerateJobPost(jobPostId, { action, note = null } = {}, actor) {
  if (!MODERATION_ACTIONS.includes(action)) {
    throw new AppError(422, "Invalid moderation action", true, "Invalid moderation action");
  }
  const jobPost = await db.JobPost.findByPk(jobPostId);
  if (!jobPost) throw new AppError(404, "Job post not found", true, "Job post not found");

  const oldValue = { status: jobPost.status, moderatedStatus: jobPost.moderatedStatus };
  const changes = {};
  if (action === "pause") {
    if (jobPost.status === "closed") {
      throw new AppError(409, "Closed job posts cannot be paused", true, "Closed job posts cannot be paused");
    }
    changes.status = "paused";
  } else if (action === "close") {
    changes.status = "closed";
  } else if (action === "flag") {
    changes.moderatedStatus = "flagged";
    changes.moderationNote = note ? String(note).trim() || null : jobPost.moderationNote;
  } else if (action === "unflag") {
    changes.moderatedStatus = "none";
    changes.moderationNote = null;
  }
  await jobPost.update(changes);

  await auditLogsRepository.createNewLogRecord({
    action: `admin.job_post_${action}`,
    reason: "Admin job post moderation",
    entityType: "JobPost",
    // entityId is an INTEGER column; the UUID lives in the JSONB values.
    entityId: null,
    oldValue: { id: jobPost.id, ...oldValue },
    newValue: {
      id: jobPost.id,
      status: jobPost.status,
      moderatedStatus: jobPost.moderatedStatus,
      ...(action === "flag" && jobPost.moderationNote
        ? { moderationNote: jobPost.moderationNote }
        : {}),
    },
    actorType: AUDIT_LOGS_CONSTANTS.ACTOR_ADMIN,
    actorId: actor.id,
  });

  const full = await db.JobPost.findByPk(jobPost.id, {
    include: JOB_POST_INCLUDE.map((inc) => ({ ...inc })),
  });
  return adminJobPostDto(full);
}

// ---------------------------------------------------------------------------
// Candidate oversight (D4) — same opted-in pool as employers, audit-logged
// ---------------------------------------------------------------------------

/**
 * Admin candidate search over the opted-in pool. Same filters and same
 * server-side openToWork enforcement as the employer portal, plus the
 * admin-only `minIntroductions` filter (ADR 0017 §3.2.4). Every search is
 * audit-logged.
 */
export async function adminSearchCandidates(query = {}, actor) {
  const {
    search,
    background,
    germanLevel,
    englishLevel,
    city,
    readiness,
    nationality,
    objective,
    minIntroductions,
  } = query;
  const { page, limit, offset } = pageParams({ ...query, limit: query.limit || 12 });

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

  // Admin-only filter: candidates contacted by at least N distinct employers
  // (ADR 0017 §3.2.4). Applied BEFORE pagination so meta.total stays truthful.
  let minEmployers = 0;
  if (minIntroductions !== undefined && minIntroductions !== "") {
    const min = Number(minIntroductions);
    if (!Number.isInteger(min) || min < 0) {
      throw new AppError(422, "Invalid minIntroductions filter", true, "Invalid minIntroductions filter");
    }
    minEmployers = min;
  }
  if (minEmployers > 0) {
    const [qualifying] = await sequelize.query(
      `SELECT candidate_user_id FROM introductions
        GROUP BY candidate_user_id
        HAVING COUNT(DISTINCT employer_profile_id) >= $1`,
      { bind: [minEmployers] },
    );
    const ids = qualifying.map((row) => row.candidate_user_id);
    // Op.in with an empty list matches nothing — an honest empty result.
    userWhere.id = { [Op.in]: ids };
  }

  const { rows, count } = await db.User.findAndCountAll({
    where: userWhere,
    include: [
      { ...CANDIDATE_INCLUDE[0] },
      { ...CANDIDATE_INCLUDE[1], where: profileWhere },
      { ...CANDIDATE_INCLUDE[2] },
    ],
    order: [["createdAt", "DESC"]],
    limit,
    offset,
    distinct: true,
  });

  const data = await Promise.all(rows.map((user) => candidateDto(user)));

  // Attach how many distinct employers have contacted each candidate on this
  // page (trust & safety context, D4) — one grouped query, not per row.
  if (data.length > 0) {
    const ids = data.map((c) => c.id);
    const [countRows] = await sequelize.query(
      `SELECT candidate_user_id, COUNT(DISTINCT employer_profile_id)::int AS employers
         FROM introductions
        WHERE candidate_user_id = ANY($1)
        GROUP BY candidate_user_id`,
      { bind: [ids] },
    );
    const countMap = new Map(countRows.map((row) => [row.candidate_user_id, row.employers]));
    for (const candidate of data) {
      candidate.distinctEmployersCount = countMap.get(candidate.id) || 0;
    }
  }

  await auditLogsRepository.createNewLogRecord({
    action: "admin.candidate_search",
    reason: "Admin searched the opted-in candidate pool",
    entityType: "User",
    entityId: null,
    newValue: {
      filters: {
        search: search || null,
        background: background || null,
        city: city || null,
        readiness: readiness || null,
        minIntroductions: minIntroductions || null,
      },
      resultsOnPage: data.length,
    },
    actorType: AUDIT_LOGS_CONSTANTS.ACTOR_ADMIN,
    actorId: actor.id,
  });

  return { data, meta: meta(page, limit, count) };
}

/**
 * Candidate 360° (ADR 0017 §3.2.5): the same minimised profile DTO employers
 * see plus every introduction involving this candidate (trust & safety view).
 * Read-only — no candidate data is mutated from this surface. Every profile
 * open is audit-logged with the target user id (§7.3).
 *
 * The openToWork = true rule applies to admins exactly as it does to
 * employers (ADR 0017 anti-goals); non-opted-in profiles stay reachable only
 * through the existing user directory with its own access controls.
 */
export async function adminGetCandidate(candidateId, actor) {
  const id = Number(candidateId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(422, "Invalid candidate id", true, "Invalid candidate id");
  }
  const candidate = await db.User.findByPk(id, {
    include: CANDIDATE_INCLUDE.map((inc) => ({ ...inc })),
  });
  // Uniform 404 when the candidate does not exist or has not opted in — no
  // enumeration signal on this surface (security ADR 0007 addendum).
  if (!candidate) {
    throw new AppError(404, "Candidate not found", true, "Candidate not found");
  }

  const introductions = await db.Introduction.findAll({
    where: { candidateUserId: id },
    order: [["createdAt", "DESC"]],
    include: [
      {
        model: db.EmployerProfile,
        as: "employerProfile",
        attributes: ["id", "companyName", "city", "industry"],
      },
      { model: db.JobPost, as: "jobPost", attributes: ["id", "title"], required: false },
    ],
  });

  await auditLogsRepository.createNewLogRecord({
    action: "admin.candidate_profile_viewed",
    reason: "Admin opened a candidate 360° profile",
    entityType: "User",
    entityId: id,
    newValue: { candidateUserId: id, introductionsCount: introductions.length },
    actorType: AUDIT_LOGS_CONSTANTS.ACTOR_ADMIN,
    actorId: actor.id,
  });

  return {
    candidate: await candidateDto(candidate),
    introductions: introductions.map((row) => ({
      id: row.id,
      status: row.status,
      source: row.source,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      employer: row.employerProfile
        ? {
            id: row.employerProfile.id,
            companyName: row.employerProfile.companyName,
            city: row.employerProfile.city || null,
            industry: row.employerProfile.industry || null,
          }
        : null,
      jobPost: row.jobPost ? { id: row.jobPost.id, title: row.jobPost.title } : null,
    })),
  };
}

// ---------------------------------------------------------------------------
// Introductions pipeline (D5/D6)
// ---------------------------------------------------------------------------

// Admin introduction DTO — deliberately excludes employerNotes (ADR 0017
// §7.5: dispute resolution reads the message thread, not private notes).
const adminIntroductionDto = (row) => ({
  id: row.id,
  status: row.status,
  source: row.source,
  message: row.message || null,
  adminNote: row.adminNote || null,
  feeAmount: row.feeAmount === null || row.feeAmount === undefined ? null : Number(row.feeAmount),
  feeStatus: row.feeStatus,
  feeDescription: row.feeDescription || null,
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
  employer: row.employerProfile
    ? {
        id: row.employerProfile.id,
        companyName: row.employerProfile.companyName,
        city: row.employerProfile.city || null,
        isVerified: Boolean(row.employerProfile.isVerified),
      }
    : null,
  jobPost: row.jobPost ? { id: row.jobPost.id, title: row.jobPost.title } : null,
});

const ADMIN_INTRODUCTION_INCLUDE = [
  { model: db.User, as: "candidate", attributes: ["id", "firstName", "lastName"] },
  {
    model: db.EmployerProfile,
    as: "employerProfile",
    attributes: ["id", "companyName", "city", "isVerified", "userId"],
  },
  { model: db.JobPost, as: "jobPost", attributes: ["id", "title"], required: false },
];

export async function adminListIntroductions(query = {}) {
  const { status, employerId, candidateId } = query;
  const { page, limit, offset } = pageParams(query);
  const where = {};
  if (status && status !== "all") {
    if (!INTRODUCTION_STATUSES.includes(status)) {
      throw new AppError(422, "Invalid status filter", true, "Invalid status filter");
    }
    where.status = status;
  }
  if (employerId) {
    const id = Number(employerId);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(422, "Invalid employer id", true, "Invalid employer id");
    }
    where.employerProfileId = id;
  }
  if (candidateId) {
    const id = Number(candidateId);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(422, "Invalid candidate id", true, "Invalid candidate id");
    }
    where.candidateUserId = id;
  }

  const { rows, count } = await db.Introduction.findAndCountAll({
    where,
    include: ADMIN_INTRODUCTION_INCLUDE.map((inc) => ({ ...inc })),
    order: [["createdAt", "DESC"]],
    limit,
    offset,
    distinct: true,
  });

  // Status funnel counts over the whole pipeline (not just this page), so the
  // filter chips carry truthful totals.
  const statusRows = await db.Introduction.findAll({
    attributes: ["status"],
    ...(Object.keys(where).length > 0 ? { where } : {}),
  });
  const statusCounts = statusRows.reduce((acc, row) => {
    acc[row.status] = (acc[row.status] || 0) + 1;
    return acc;
  }, {});

  return {
    data: rows.map((row) => adminIntroductionDto(row)),
    meta: meta(page, limit, count),
    statusCounts,
  };
}

/**
 * Introduction detail for dispute resolution. Returns the full record minus
 * employerNotes, both parties' summaries, and the existing chat thread id
 * when one exists (read-only lookup — this never creates a conversation).
 */
export async function adminGetIntroduction(introductionId) {
  const row = await db.Introduction.findByPk(introductionId, {
    include: ADMIN_INTRODUCTION_INCLUDE.map((inc) => ({ ...inc })),
  });
  if (!row) {
    throw new AppError(404, "Introduction not found", true, "Introduction not found");
  }

  // Read-only thread lookup: a general-context chat that includes the
  // candidate and the employer's root account as participants.
  let conversationId = null;
  const employerUserId = row.employerProfile?.userId;
  if (employerUserId && row.candidateUserId) {
    const chat = await db.Chat.findOne({
      where: {
        context: "general",
        orderId: null,
        serviceId: null,
        timelineId: null,
        [Op.and]: [
          { [`participants.${employerUserId}`]: { [Op.ne]: null } },
          { [`participants.${row.candidateUserId}`]: { [Op.ne]: null } },
        ],
      },
      attributes: ["id"],
    });
    conversationId = chat?.id || null;
  }

  return {
    ...adminIntroductionDto(row),
    candidateUserId: row.candidateUserId,
    employerProfileId: row.employerProfileId,
    conversationId,
  };
}

/**
 * Super_admin oversight note on an introduction/hire (ADR 0017 §3.2.6) — the
 * seed of the future invoicing workflow. Notes are admin-only and never
 * returned to the employer or candidate.
 */
export async function adminAddIntroductionNote(introductionId, { note } = {}, actor) {
  if (!note || !String(note).trim()) {
    throw new AppError(422, "Note is required", true, "Note is required");
  }
  const introduction = await db.Introduction.findByPk(introductionId);
  if (!introduction) {
    throw new AppError(404, "Introduction not found", true, "Introduction not found");
  }
  const oldNote = introduction.adminNote || null;
  await introduction.update({ adminNote: String(note).trim() });

  await auditLogsRepository.createNewLogRecord({
    action: "admin.introduction_note_added",
    reason: "Super admin annotated an introduction",
    entityType: "Introduction",
    entityId: null,
    oldValue: { id: introduction.id, adminNote: oldNote },
    newValue: { id: introduction.id, adminNote: introduction.adminNote },
    actorType: AUDIT_LOGS_CONSTANTS.ACTOR_ADMIN,
    actorId: actor.id,
  });

  const full = await db.Introduction.findByPk(introduction.id, {
    include: ADMIN_INTRODUCTION_INCLUDE.map((inc) => ({ ...inc })),
  });
  return adminIntroductionDto(full);
}

// ---------------------------------------------------------------------------
// Employer value report (D6 §6.2)
// ---------------------------------------------------------------------------

/**
 * Per-employer value aggregate: what the employer gets from presence on the
 * platform. All numbers are aggregates over existing tables — no new
 * persistence (ADR 0017 §4.2). Used by GA staff in renewal/upsell
 * conversations; no payment is enforced.
 */
export async function adminGetEmployerValueReport(employerId) {
  const id = Number(employerId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(422, "Invalid employer id", true, "Invalid employer id");
  }
  const profile = await db.EmployerProfile.findByPk(id);
  if (!profile) {
    throw new AppError(404, "Employer profile not found", true, "Employer profile not found");
  }

  const [jobPosts, introductions] = await Promise.all([
    db.JobPost.findAll({
      where: { employerProfileId: id },
      attributes: ["id", "status", "createdAt"],
    }),
    db.Introduction.findAll({
      where: { employerProfileId: id },
      attributes: ["candidateUserId", "status", "createdAt"],
      order: [["createdAt", "ASC"]],
    }),
  ]);

  const distinctCandidates = new Set(introductions.map((r) => r.candidateUserId));
  const responded = introductions.filter((r) => r.status !== "sent").length;
  const conversationsOpened = introductions.filter((r) =>
    ["in_conversation", "hired"].includes(r.status),
  ).length;
  const hires = introductions.filter((r) => r.status === "hired").length;
  const firstIntroduction = introductions[0] || null;
  const timeToFirstIntroductionDays =
    firstIntroduction && profile.createdAt
      ? Math.max(
          0,
          Math.round(
            (new Date(firstIntroduction.createdAt) - new Date(profile.createdAt)) /
              (24 * 60 * 60 * 1000),
          ),
        )
      : null;

  return {
    employer: {
      id: profile.id,
      companyName: profile.companyName,
      city: profile.city || null,
      industry: profile.industry || null,
      isVerified: Boolean(profile.isVerified),
      verifiedVia: profile.verifiedVia || null,
      memberSince: profile.createdAt,
    },
    metrics: {
      totalJobPosts: jobPosts.length,
      activeJobPosts: jobPosts.filter((p) => p.status === "active").length,
      candidatesReached: distinctCandidates.size,
      totalIntroductions: introductions.length,
      // Share of introductions that moved past "sent" (the candidate
      // responded or the pipeline advanced).
      responseRate:
        introductions.length > 0
          ? Math.round((responded / introductions.length) * 100)
          : 0,
      conversationsOpened,
      hires,
      timeToFirstIntroductionDays,
    },
  };
}

const adminHiringServices = {
  adminGetOverview,
  adminListJobPosts,
  adminGetJobPost,
  adminModerateJobPost,
  adminSearchCandidates,
  adminGetCandidate,
  adminListIntroductions,
  adminGetIntroduction,
  adminAddIntroductionNote,
  adminGetEmployerValueReport,
};

export default adminHiringServices;
