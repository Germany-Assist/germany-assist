import { describe, it, beforeEach, afterEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import sinon from "sinon";

import { app } from "../../src/app.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import bcryptUtil from "../../src/utils/bcrypt.util.js";
import jwtUtils from "../../src/middlewares/jwt.middleware.js";
import permissionServices from "../../src/modules/permission/permission.services.js";
import { roleTemplates } from "../../src/database/templates.js";
import emailQueue from "../../src/jobs/queues/email.queue.js";
import notificationQueue from "../../src/jobs/queues/notification.queue.js";

/**
 * E2E: admin hiring marketplace oversight (ADR 0017).
 *
 * Covers the /admin/hiring router (overview, job-post oversight + moderation,
 * audit-logged candidate search/360, introductions pipeline without
 * employerNotes, super_admin hire notes, employer value report) and the
 * ADR 0017 D3 invite-centre extensions (bulk invites, personalised message,
 * auto-verify on accept).
 */

const PASSWORD = "Employer@2026";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createAdmin({ email, role = "admin" }) {
  const user = await db.User.create(
    {
      firstName: "Ada",
      lastName: "Admin",
      email,
      password: bcryptUtil.hashPassword(PASSWORD),
      isVerified: true,
      UserRole: { role, relatedType: "admin", relatedId: null },
    },
    { include: [db.UserRole] },
  );
  if (role !== "super_admin") {
    await permissionServices.initPermissions(user.id, roleTemplates.admin);
  }
  return { user, token: tokenFor(user, { role }) };
}

async function createEmployer({ email = "employer@hiring-e2e.test", companyName = "MunichTech GmbH" } = {}) {
  const user = await db.User.create(
    {
      firstName: "Elena",
      lastName: "Employer",
      email,
      password: bcryptUtil.hashPassword(PASSWORD),
      isVerified: true,
      UserRole: { role: "employer_root", relatedType: "EmployerProfile", relatedId: null },
    },
    { include: [db.UserRole] },
  );
  const profile = await db.EmployerProfile.create({
    userId: user.id,
    companyName,
    city: "Munich",
    industry: "Software",
    isVerified: true,
  });
  await user.UserRole.update({ relatedId: profile.id, relatedType: "EmployerProfile" });
  await permissionServices.initPermissions(user.id, roleTemplates.employer_root);
  return {
    user,
    profile,
    token: tokenFor(user, {
      role: "employer_root",
      relatedType: "EmployerProfile",
      relatedId: profile.id,
    }),
  };
}

async function createClient({ email, openToWork = false, city = "Berlin", background = "skilled_worker" }) {
  const user = await db.User.create(
    {
      firstName: "Clara",
      lastName: "Client",
      email,
      password: bcryptUtil.hashPassword(PASSWORD),
      isVerified: true,
      UserRole: { role: "client", relatedType: "client", relatedId: null },
    },
    { include: [db.UserRole] },
  );
  const profile = await db.UserProfile.create({
    userId: user.id,
    city,
    background,
    readiness: "ready_to_apply",
    germanLevel: "b1",
    englishLevel: "c1",
    nationality: "Egypt",
    objective: "work",
    openToWork,
    openToWorkSince: openToWork ? new Date() : null,
  });
  return { user, profile, token: tokenFor(user, { role: "client" }) };
}

async function createJobPost(employer, overrides = {}) {
  const res = await request(app)
    .post("/api/employer/job-posts")
    .set(auth(employer.token))
    .send({
      title: "Backend Engineer",
      description: "Build our platform.",
      employmentType: "full_time",
      location: "Munich",
      status: "active",
      ...overrides,
    });
  assert.equal(res.status, 201);
  return res.body;
}

async function createIntroduction(employer, candidate, jobPostId = null, overrides = {}) {
  const res = await request(app)
    .post("/api/employer/introductions")
    .set(auth(employer.token))
    .send({
      candidateUserId: candidate.user.id,
      jobPostId,
      source: "contact_request",
      message: "We would love to talk.",
      ...overrides,
    });
  assert.equal(res.status, 201);
  return res.body;
}

const auth = (token) => ({ Authorization: `Bearer ${token}` });

let emailStub;
let notificationStub;

beforeEach(async () => {
  await initDatabase(false);
  emailStub = sinon.stub(emailQueue, "add").resolves();
  notificationStub = sinon.stub(notificationQueue, "add").resolves();
});

afterEach(() => {
  sinon.restore();
});

after(async () => {
  await sequelize.close();
});

describe("E2E: admin hiring marketplace (ADR 0017)", () => {
  it("blocks non-admins from every /admin/hiring endpoint", async () => {
    const client = await createClient({ email: "client@hiring-e2e.test" });
    const employer = await createEmployer({ email: "employer@hiring-e2e.test" });

    for (const token of [client.token, employer.token]) {
      const overview = await request(app).get("/api/admin/hiring/overview").set(auth(token));
      assert.equal(overview.status, 403);
      const jobPosts = await request(app).get("/api/admin/hiring/job-posts").set(auth(token));
      assert.equal(jobPosts.status, 403);
      const candidates = await request(app).get("/api/admin/hiring/candidates").set(auth(token));
      assert.equal(candidates.status, 403);
      const introductions = await request(app).get("/api/admin/hiring/introductions").set(auth(token));
      assert.equal(introductions.status, 403);
      const valueReport = await request(app)
        .get("/api/admin/hiring/employers/1/value-report")
        .set(auth(token));
      assert.equal(valueReport.status, 403);
    }

    const anonymous = await request(app).get("/api/admin/hiring/overview");
    assert.equal(anonymous.status, 401);
  });

  it("overview returns marketplace metrics, the funnel and recent activity", async () => {
    const admin = await createAdmin({ email: "admin@hiring-e2e.test" });
    const employer = await createEmployer({ email: "employer@hiring-e2e.test" });
    const candidate = await createClient({ email: "candidate@hiring-e2e.test", openToWork: true });
    const jobPost = await createJobPost(employer);
    await createIntroduction(employer, candidate, jobPost.id);

    const res = await request(app)
      .get("/api/admin/hiring/overview")
      .set(auth(admin.token));
    assert.equal(res.status, 200);
    assert.equal(res.body.metrics.activeEmployers, 1);
    assert.equal(res.body.metrics.activeJobPosts, 1);
    assert.equal(res.body.metrics.optedInCandidates, 1);
    assert.equal(res.body.funnel.total, 1);
    assert.equal(res.body.funnel.sent, 1);
    assert.equal(typeof res.body.funnel.hireRate, "number");
    assert.ok(Array.isArray(res.body.recentActivity));
    assert.ok(
      res.body.recentActivity.some((a) => a.type === "job_post_created"),
      "recent activity includes the job post",
    );
    assert.ok(
      res.body.recentActivity.some((a) => a.type === "introduction"),
      "recent activity includes the introduction",
    );
  });

  it("admins see all job posts across employers and can moderate without deleting", async () => {
    const admin = await createAdmin({ email: "admin@hiring-e2e.test" });
    const employerA = await createEmployer({ email: "a@hiring-e2e.test", companyName: "Alpha GmbH" });
    const employerB = await createEmployer({ email: "b@hiring-e2e.test", companyName: "Beta GmbH" });
    const postA = await createJobPost(employerA, { title: "Alpha role" });
    await createJobPost(employerB, { title: "Beta role" });

    const list = await request(app)
      .get("/api/admin/hiring/job-posts")
      .set(auth(admin.token));
    assert.equal(list.status, 200);
    assert.equal(list.body.data.length, 2, "both employers' posts are visible");
    assert.ok(list.body.data.every((p) => p.employer?.companyName));

    const filtered = await request(app)
      .get(`/api/admin/hiring/job-posts?employerId=${employerA.profile.id}`)
      .set(auth(admin.token));
    assert.equal(filtered.body.data.length, 1);
    assert.equal(filtered.body.data[0].employer.companyName, "Alpha GmbH");

    const searched = await request(app)
      .get("/api/admin/hiring/job-posts?search=Beta")
      .set(auth(admin.token));
    assert.equal(searched.body.data.length, 1);

    // Detail includes attached introductions.
    const candidate = await createClient({ email: "candidate@hiring-e2e.test", openToWork: true });
    await createIntroduction(employerA, candidate, postA.id);
    const detail = await request(app)
      .get(`/api/admin/hiring/job-posts/${postA.id}`)
      .set(auth(admin.token));
    assert.equal(detail.status, 200);
    assert.equal(detail.body.introductions.length, 1);
    assert.equal(detail.body.introductions[0].candidate.name, "Clara Client");

    // Moderate: flag with a note, then pause, then close. No delete exists.
    const flagged = await request(app)
      .put(`/api/admin/hiring/job-posts/${postA.id}/moderate`)
      .set(auth(admin.token))
      .send({ action: "flag", note: "Salary range looks off" });
    assert.equal(flagged.status, 200);
    assert.equal(flagged.body.moderatedStatus, "flagged");
    assert.equal(flagged.body.moderationNote, "Salary range looks off");
    assert.equal(flagged.body.status, "active", "flagging does not change employer-visible status");

    const paused = await request(app)
      .put(`/api/admin/hiring/job-posts/${postA.id}/moderate`)
      .set(auth(admin.token))
      .send({ action: "pause" });
    assert.equal(paused.status, 200);
    assert.equal(paused.body.status, "paused");

    const closed = await request(app)
      .put(`/api/admin/hiring/job-posts/${postA.id}/moderate`)
      .set(auth(admin.token))
      .send({ action: "close" });
    assert.equal(closed.status, 200);
    assert.equal(closed.body.status, "closed");

    const repause = await request(app)
      .put(`/api/admin/hiring/job-posts/${postA.id}/moderate`)
      .set(auth(admin.token))
      .send({ action: "pause" });
    assert.equal(repause.status, 409, "closed posts cannot be paused");

    const unflagged = await request(app)
      .put(`/api/admin/hiring/job-posts/${postA.id}/moderate`)
      .set(auth(admin.token))
      .send({ action: "unflag" });
    assert.equal(unflagged.status, 200);
    assert.equal(unflagged.body.moderatedStatus, "none");
    assert.equal(unflagged.body.moderationNote, null);

    const invalid = await request(app)
      .put(`/api/admin/hiring/job-posts/${postA.id}/moderate`)
      .set(auth(admin.token))
      .send({ action: "delete" });
    assert.equal(invalid.status, 422, "no delete moderation action exists");

    // Moderation is audit-logged.
    const logs = await db.AuditLog.findAll({
      where: { action: "admin.job_post_flag" },
    });
    assert.equal(logs.length, 1);
    assert.equal(Number(logs[0].actorId), admin.user.id);

    // The employer's own view reflects the moderation status change.
    const employerView = await request(app)
      .get("/api/employer/job-posts")
      .set(auth(employerA.token));
    assert.equal(employerView.body.data[0].status, "closed");
  });

  it("admin candidate search covers only the opted-in pool and is audit-logged", async () => {
    const admin = await createAdmin({ email: "admin@hiring-e2e.test" });
    const optedIn = await createClient({ email: "optin@hiring-e2e.test", openToWork: true });
    await createClient({ email: "optout@hiring-e2e.test", openToWork: false });

    const res = await request(app)
      .get("/api/admin/hiring/candidates")
      .set(auth(admin.token));
    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 1, "non-opted-in clients are hidden from admins too");
    assert.equal(res.body.data[0].id, optedIn.user.id);
    assert.equal(res.body.data[0].email, undefined, "no contact details on this surface");
    assert.equal(res.body.data[0].phoneNumber, undefined);

    const searchLogs = await db.AuditLog.findAll({
      where: { action: "admin.candidate_search" },
    });
    assert.equal(searchLogs.length, 1, "the search is audit-logged");
    assert.equal(Number(searchLogs[0].actorId), admin.user.id);
  });

  it("admin candidate search supports the contacted-by-N-employers filter before pagination", async () => {
    const admin = await createAdmin({ email: "admin@hiring-e2e.test" });
    const employerA = await createEmployer({ email: "a@hiring-e2e.test", companyName: "Alpha GmbH" });
    const employerB = await createEmployer({ email: "b@hiring-e2e.test", companyName: "Beta GmbH" });
    const popular = await createClient({ email: "popular@hiring-e2e.test", openToWork: true });
    const quiet = await createClient({ email: "quiet@hiring-e2e.test", openToWork: true });
    await createIntroduction(employerA, popular);
    await createIntroduction(employerB, popular);
    await createIntroduction(employerA, quiet);

    const all = await request(app)
      .get("/api/admin/hiring/candidates")
      .set(auth(admin.token));
    assert.equal(all.body.data.length, 2);
    const popularRow = all.body.data.find((c) => c.id === popular.user.id);
    assert.equal(popularRow.distinctEmployersCount, 2, "per-candidate employer count attached");

    const filtered = await request(app)
      .get("/api/admin/hiring/candidates?minIntroductions=2")
      .set(auth(admin.token));
    assert.equal(filtered.status, 200);
    assert.equal(filtered.body.data.length, 1, "only the candidate contacted by 2 employers");
    assert.equal(filtered.body.data[0].id, popular.user.id);
    assert.equal(filtered.body.meta.total, 1, "meta.total reflects the filter");

    const none = await request(app)
      .get("/api/admin/hiring/candidates?minIntroductions=5")
      .set(auth(admin.token));
    assert.equal(none.body.data.length, 0);
    assert.equal(none.body.meta.total, 0);

    const invalid = await request(app)
      .get("/api/admin/hiring/candidates?minIntroductions=abc")
      .set(auth(admin.token));
    assert.equal(invalid.status, 422);
  });

  it("candidate 360° returns the minimised profile plus introduction history and logs the view", async () => {
    const admin = await createAdmin({ email: "admin@hiring-e2e.test" });
    const employer = await createEmployer({ email: "employer@hiring-e2e.test" });
    const candidate = await createClient({ email: "candidate@hiring-e2e.test", openToWork: true });
    const jobPost = await createJobPost(employer);
    await createIntroduction(employer, candidate, jobPost.id);

    const res = await request(app)
      .get(`/api/admin/hiring/candidates/${candidate.user.id}`)
      .set(auth(admin.token));
    assert.equal(res.status, 200);
    assert.equal(res.body.candidate.id, candidate.user.id);
    assert.equal(res.body.candidate.city, "Berlin");
    assert.equal(res.body.candidate.email, undefined, "minimised DTO — no email");
    assert.equal(res.body.introductions.length, 1);
    assert.equal(res.body.introductions[0].employer.companyName, "MunichTech GmbH");
    assert.equal(res.body.introductions[0].jobPost.title, "Backend Engineer");
    assert.equal(res.body.introductions[0].employerNotes, undefined, "employer notes stay private");

    const viewLogs = await db.AuditLog.findAll({
      where: { action: "admin.candidate_profile_viewed" },
    });
    assert.equal(viewLogs.length, 1, "every profile open is audit-logged");
    assert.equal(Number(viewLogs[0].entityId), candidate.user.id, "target user id recorded");
    assert.equal(Number(viewLogs[0].actorId), admin.user.id);

    // Non-opted-in candidates are not reachable through this surface.
    const optedOut = await createClient({ email: "optout@hiring-e2e.test", openToWork: false });
    const hidden = await request(app)
      .get(`/api/admin/hiring/candidates/${optedOut.user.id}`)
      .set(auth(admin.token));
    assert.equal(hidden.status, 404);
  });

  it("admin introductions pipeline lists every introduction without employerNotes", async () => {
    const admin = await createAdmin({ email: "admin@hiring-e2e.test" });
    const employer = await createEmployer({ email: "employer@hiring-e2e.test" });
    const candidate = await createClient({ email: "candidate@hiring-e2e.test", openToWork: true });
    const jobPost = await createJobPost(employer);
    const introduction = await createIntroduction(employer, candidate, jobPost.id);

    // The candidate accepts the contact request (employers cannot move
    // sent -> accepted themselves), then the employer advances the pipeline.
    const accepted = await request(app)
      .post(`/api/client/opportunity-requests/${introduction.id}/accept`)
      .set(auth(candidate.token));
    assert.equal(accepted.status, 200);
    await request(app)
      .put(`/api/employer/introductions/${introduction.id}`)
      .set(auth(employer.token))
      .send({ status: "in_conversation" });
    await request(app)
      .put(`/api/employer/introductions/${introduction.id}`)
      .set(auth(employer.token))
      .send({ status: "hired", employerNotes: "Signed offer — private" });

    const list = await request(app)
      .get("/api/admin/hiring/introductions")
      .set(auth(admin.token));
    assert.equal(list.status, 200);
    assert.equal(list.body.data.length, 1);
    assert.equal(list.body.data[0].status, "hired");
    assert.equal(list.body.data[0].employer.companyName, "MunichTech GmbH");
    assert.equal(list.body.data[0].candidate.name, "Clara Client");
    assert.equal(list.body.data[0].employerNotes, undefined, "employerNotes never leave the employer");
    assert.equal(list.body.statusCounts.hired, 1, "funnel chips carry truthful counts");

    const hiredOnly = await request(app)
      .get("/api/admin/hiring/introductions?status=hired")
      .set(auth(admin.token));
    assert.equal(hiredOnly.body.data.length, 1);

    const detail = await request(app)
      .get(`/api/admin/hiring/introductions/${introduction.id}`)
      .set(auth(admin.token));
    assert.equal(detail.status, 200);
    assert.equal(detail.body.status, "hired");
    assert.equal(detail.body.employerNotes, undefined);
    assert.ok("conversationId" in detail.body, "thread link field present");
    assert.equal(detail.body.feeStatus, "none", "no payment is enforced");
  });

  it("hire notes are super_admin-only and audit-logged", async () => {
    const admin = await createAdmin({ email: "admin@hiring-e2e.test" });
    const superAdmin = await createAdmin({ email: "super@hiring-e2e.test", role: "super_admin" });
    const employer = await createEmployer({ email: "employer@hiring-e2e.test" });
    const candidate = await createClient({ email: "candidate@hiring-e2e.test", openToWork: true });
    const introduction = await createIntroduction(employer, candidate);

    const forbidden = await request(app)
      .post(`/api/admin/hiring/introductions/${introduction.id}/notes`)
      .set(auth(admin.token))
      .send({ note: "verified with employer by phone" });
    assert.equal(forbidden.status, 403, "plain admins cannot annotate hires");

    const created = await request(app)
      .post(`/api/admin/hiring/introductions/${introduction.id}/notes`)
      .set(auth(superAdmin.token))
      .send({ note: "verified with employer by phone" });
    assert.equal(created.status, 201);
    assert.equal(created.body.adminNote, "verified with employer by phone");

    const empty = await request(app)
      .post(`/api/admin/hiring/introductions/${introduction.id}/notes`)
      .set(auth(superAdmin.token))
      .send({ note: "" });
    assert.equal(empty.status, 422);

    const logs = await db.AuditLog.findAll({
      where: { action: "admin.introduction_note_added" },
    });
    assert.equal(logs.length, 1);
    assert.equal(Number(logs[0].actorId), superAdmin.user.id);
  });

  it("employer value report aggregates presence value from existing data", async () => {
    const admin = await createAdmin({ email: "admin@hiring-e2e.test" });
    const employer = await createEmployer({ email: "employer@hiring-e2e.test" });
    const candidateA = await createClient({ email: "a@hiring-e2e.test", openToWork: true });
    const candidateB = await createClient({ email: "b@hiring-e2e.test", openToWork: true });
    const jobPost = await createJobPost(employer);
    await createIntroduction(employer, candidateA, jobPost.id);
    await createIntroduction(employer, candidateB, jobPost.id);

    const res = await request(app)
      .get(`/api/admin/hiring/employers/${employer.profile.id}/value-report`)
      .set(auth(admin.token));
    assert.equal(res.status, 200);
    assert.equal(res.body.employer.companyName, "MunichTech GmbH");
    assert.equal(res.body.metrics.totalJobPosts, 1);
    assert.equal(res.body.metrics.activeJobPosts, 1);
    assert.equal(res.body.metrics.candidatesReached, 2);
    assert.equal(res.body.metrics.totalIntroductions, 2);
    assert.equal(res.body.metrics.hires, 0);
    assert.equal(typeof res.body.metrics.responseRate, "number");
    assert.ok(
      res.body.metrics.timeToFirstIntroductionDays !== undefined,
      "time-to-first-introduction is reported",
    );

    const missing = await request(app)
      .get("/api/admin/hiring/employers/99999/value-report")
      .set(auth(admin.token));
    assert.equal(missing.status, 404);
  });

  it("invite centre: bulk create returns per-row results and stores the personalised message", async () => {
    const admin = await createAdmin({ email: "admin@hiring-e2e.test" });
    const existing = await createClient({ email: "taken@hiring-e2e.test" });

    const res = await request(app)
      .post("/api/admin/employer-invites")
      .set(auth(admin.token))
      .send({
        emails: ["new1@hiring-e2e.test", "taken@hiring-e2e.test", "new1@hiring-e2e.test", "new2@hiring-e2e.test"],
        companyName: "Bulk GmbH",
        personalisedMessage: "We met at the Berlin hiring meetup.",
      });
    assert.equal(res.status, 201);
    const results = res.body.results;
    assert.equal(results.length, 3, "duplicate emails inside the request are de-duplicated");
    const created = results.filter((r) => r.status === "created");
    const skipped = results.filter((r) => r.status === "skipped-duplicate");
    assert.equal(created.length, 2);
    assert.equal(skipped.length, 1);
    assert.equal(skipped[0].email, existing.user.email);
    assert.ok(created.every((r) => r.signupUrl?.includes("/join/employer/")));

    const invite = await db.EmployerInvite.findOne({
      where: { email: "new1@hiring-e2e.test" },
    });
    assert.equal(invite.personalisedMessage, "We met at the Berlin hiring meetup.");
    assert.equal(invite.autoVerify, true, "auto-verify defaults to on");

    // The personalised message is rendered into the invite email.
    const mailCall = emailStub.getCalls().find((c) =>
      String(c.args[1]?.to || "").includes("new1@hiring-e2e.test"),
    );
    assert.ok(mailCall, "invite email queued");
    assert.ok(
      String(mailCall.args[1].html).includes("We met at the Berlin hiring meetup."),
      "personalised note rendered in the email",
    );

    const bulkLogs = await db.AuditLog.findAll({
      where: { action: "employer.invite_bulk_created" },
    });
    assert.equal(bulkLogs.length, 1);

    // Validation: empty list and missing company name are rejected.
    const emptyList = await request(app)
      .post("/api/admin/employer-invites")
      .set(auth(admin.token))
      .send({ emails: [], companyName: "Bulk GmbH" });
    assert.equal(emptyList.status, 422);

    const noCompany = await request(app)
      .post("/api/admin/employer-invites")
      .set(auth(admin.token))
      .send({ emails: ["x@hiring-e2e.test"] });
    assert.equal(noCompany.status, 422);
  });

  it("invite centre: single create still works and auto-verify on accept verifies the employer", async () => {
    const admin = await createAdmin({ email: "admin@hiring-e2e.test" });

    // Default (autoVerify on): accepting verifies the profile via admin_invite.
    const created = await request(app)
      .post("/api/admin/employer-invites")
      .set(auth(admin.token))
      .send({ email: "verify-me@hiring-e2e.test", companyName: "Verified GmbH" });
    assert.equal(created.status, 201);
    assert.equal(created.body.autoVerify, true);
    const token = created.body.signupUrl.split("/join/employer/")[1];

    const accepted = await request(app)
      .post(`/api/employer-invites/${token}/accept`)
      .send({ firstName: "Nina", lastName: "New", password: PASSWORD });
    assert.equal(accepted.status, 201);

    const profile = await db.EmployerProfile.findOne({
      where: { companyName: "Verified GmbH" },
    });
    assert.equal(profile.isVerified, true, "admin invite counts as verification");
    assert.equal(profile.verifiedVia, "admin_invite");
    assert.equal(profile.verifiedByUserId, admin.user.id);
    assert.ok(profile.verifiedAt);

    // Opted out (autoVerify false): the profile stays unverified.
    const created2 = await request(app)
      .post("/api/admin/employer-invites")
      .set(auth(admin.token))
      .send({ email: "no-verify@hiring-e2e.test", companyName: "Unverified GmbH", autoVerify: false });
    assert.equal(created2.status, 201);
    assert.equal(created2.body.autoVerify, false);
    const token2 = created2.body.signupUrl.split("/join/employer/")[1];
    const accepted2 = await request(app)
      .post(`/api/employer-invites/${token2}/accept`)
      .send({ firstName: "Noah", lastName: "New", password: PASSWORD });
    assert.equal(accepted2.status, 201);
    const profile2 = await db.EmployerProfile.findOne({
      where: { companyName: "Unverified GmbH" },
    });
    assert.equal(profile2.isVerified, false);
    assert.equal(profile2.verifiedVia, null);
  });

  it("invite centre: list marks past-expiry pending invites as expired", async () => {
    const admin = await createAdmin({ email: "admin@hiring-e2e.test" });
    const created = await request(app)
      .post("/api/admin/employer-invites")
      .set(auth(admin.token))
      .send({ email: "expiring@hiring-e2e.test", companyName: "Expiring GmbH" });
    assert.equal(created.status, 201);

    const invite = await db.EmployerInvite.findOne({
      where: { email: "expiring@hiring-e2e.test" },
    });
    await invite.update({ expiresAt: new Date(Date.now() - 1000) });

    const list = await request(app)
      .get("/api/admin/employer-invites")
      .set(auth(admin.token));
    assert.equal(list.status, 200);
    const row = list.body.data.find((i) => i.email === "expiring@hiring-e2e.test");
    assert.equal(row.status, "expired", "status funnel stays truthful");
  });
});
