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

async function createEmployer({ email = "employer@e2e.test", companyName = "MunichTech GmbH" } = {}) {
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

describe("E2E: employer portal (ADR 0015)", () => {
  it("admin creates an invite, the token validates, and accept onboards an employer_root", async () => {
    const admin = await createAdmin({ email: "admin@employer-e2e.test" });

    const created = await request(app)
      .post("/api/admin/employer-invites")
      .set(auth(admin.token))
      .send({ email: "new.employer@e2e.test", companyName: "Berlin Labs GmbH" });
    assert.equal(created.status, 201);
    assert.ok(created.body.signupUrl.includes("/join/employer/"), "returns a join link");
    assert.equal(created.body.status, "pending");
    assert.ok(emailStub.calledOnce, "invite email queued");

    const token = created.body.signupUrl.split("/join/employer/")[1];

    const invalid = await request(app).get("/api/employer-invites/not-a-real-token");
    assert.equal(invalid.status, 200);
    assert.equal(invalid.body.valid, false);

    const valid = await request(app).get(`/api/employer-invites/${token}`);
    assert.equal(valid.status, 200);
    assert.equal(valid.body.valid, true);
    assert.equal(valid.body.email, "new.employer@e2e.test");
    assert.equal(valid.body.companyName, "Berlin Labs GmbH");
    assert.equal(valid.body.kind, "employer");

    const accepted = await request(app)
      .post(`/api/employer-invites/${token}/accept`)
      .send({ firstName: "Nina", lastName: "New", password: PASSWORD, city: "Berlin" });
    assert.equal(accepted.status, 201);
    assert.equal(accepted.body.user.role, "employer_root");
    // ADR 0016: invite acceptance creates an unverified account and returns
    // no session — the invitee verifies their email, then signs in.
    assert.equal(accepted.body.accessToken, undefined);

    // The invite is now spent and can not be reused.
    const reused = await request(app).get(`/api/employer-invites/${token}`);
    assert.equal(reused.body.valid, false);

    // ADR 0016: login is blocked until the email is verified.
    const blockedLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: "new.employer@e2e.test", password: PASSWORD });
    assert.equal(blockedLogin.status, 403);
    assert.equal(blockedLogin.body.code, "EMAIL_NOT_VERIFIED");

    // After verification the employer can sign in and read their profile.
    await db.User.update(
      { isVerified: true },
      { where: { email: "new.employer@e2e.test" } },
    );
    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: "new.employer@e2e.test", password: PASSWORD });
    assert.equal(login.status, 200, JSON.stringify(login.body));
    const profile = await request(app)
      .get("/api/employer/profile")
      .set(auth(login.body.accessToken));
    assert.equal(profile.status, 200, JSON.stringify(profile.body));
  });

  it("blocks non-admins from invite management and non-employers from the portal", async () => {
    const client = await createClient({ email: "client@employer-e2e.test" });
    const employer = await createEmployer({ email: "employer@employer-e2e.test" });

    const clientCreateInvite = await request(app)
      .post("/api/admin/employer-invites")
      .set(auth(client.token))
      .send({ email: "x@e2e.test", companyName: "X" });
    assert.equal(clientCreateInvite.status, 403);

    const employerCreateInvite = await request(app)
      .post("/api/admin/employer-invites")
      .set(auth(employer.token))
      .send({ email: "x@e2e.test", companyName: "X" });
    assert.equal(employerCreateInvite.status, 403);

    const clientPortal = await request(app)
      .get("/api/employer/overview")
      .set(auth(client.token));
    assert.equal(clientPortal.status, 403);

    const anonymous = await request(app).get("/api/employer/overview");
    assert.equal(anonymous.status, 401);
  });

  it("employer manages job posts through their statuses", async () => {
    const employer = await createEmployer();

    const created = await request(app)
      .post("/api/employer/job-posts")
      .set(auth(employer.token))
      .send({
        title: "Backend Engineer",
        description: "Build our platform.",
        employmentType: "full_time",
        location: "Munich",
        germanLevelRequired: "b1",
        status: "active",
      });
    assert.equal(created.status, 201);
    assert.equal(created.body.status, "active");
    const jobPostId = created.body.id;

    const list = await request(app).get("/api/employer/job-posts").set(auth(employer.token));
    assert.equal(list.status, 200);
    assert.equal(list.body.data.length, 1);

    const paused = await request(app)
      .put(`/api/employer/job-posts/${jobPostId}`)
      .set(auth(employer.token))
      .send({ status: "paused" });
    assert.equal(paused.status, 200);
    assert.equal(paused.body.status, "paused");

    const removed = await request(app)
      .delete(`/api/employer/job-posts/${jobPostId}`)
      .set(auth(employer.token));
    assert.equal(removed.status, 200);

    const afterDelete = await request(app).get("/api/employer/job-posts").set(auth(employer.token));
    assert.equal(afterDelete.body.data.length, 0);
  });

  it("candidate search only ever returns opted-in clients, enforced server-side", async () => {
    const employer = await createEmployer();
    const optedIn = await createClient({ email: "optin@e2e.test", openToWork: true, city: "Berlin" });
    await createClient({ email: "optout@e2e.test", openToWork: false, city: "Berlin" });

    const results = await request(app)
      .get("/api/employer/candidates")
      .set(auth(employer.token));
    assert.equal(results.status, 200);
    const ids = results.body.data.map((c) => c.id);
    assert.ok(ids.includes(optedIn.user.id), "opted-in client appears");
    assert.equal(results.body.data.length, 1, "non-opted-in client is hidden");
    // Never exposes contact details.
    assert.equal(results.body.data[0].email, undefined);
    assert.equal(results.body.data[0].phoneNumber, undefined);

    // Filter by city.
    const filtered = await request(app)
      .get("/api/employer/candidates?city=Hamburg")
      .set(auth(employer.token));
    assert.equal(filtered.body.data.length, 0);

    // Detail: opted-in works, non-opted-in is 403.
    const detail = await request(app)
      .get(`/api/employer/candidates/${optedIn.user.id}`)
      .set(auth(employer.token));
    assert.equal(detail.status, 200);
    assert.equal(detail.body.city, "Berlin");

    const optedOut = await db.User.findOne({ where: { email: "optout@e2e.test" } });
    const forbidden = await request(app)
      .get(`/api/employer/candidates/${optedOut.id}`)
      .set(auth(employer.token));
    assert.equal(forbidden.status, 403);
  });

  it("client toggles openToWork and it takes effect immediately", async () => {
    const employer = await createEmployer();
    const client = await createClient({ email: "toggle@e2e.test", openToWork: false });

    let results = await request(app).get("/api/employer/candidates").set(auth(employer.token));
    assert.equal(results.body.data.length, 0);

    const on = await request(app)
      .put("/api/client/profile/open-to-work")
      .set(auth(client.token))
      .send({ openToWork: true });
    assert.equal(on.status, 200);
    assert.equal(on.body.openToWork, true);
    assert.ok(on.body.openToWorkSince, "opt-in timestamp recorded");

    results = await request(app).get("/api/employer/candidates").set(auth(employer.token));
    assert.equal(results.body.data.length, 1, "visible immediately after opt-in");

    const off = await request(app)
      .put("/api/client/profile/open-to-work")
      .set(auth(client.token))
      .send({ openToWork: false });
    assert.equal(off.body.openToWork, false);

    results = await request(app).get("/api/employer/candidates").set(auth(employer.token));
    assert.equal(results.body.data.length, 0, "hidden immediately after opt-out");
  });

  it("contact request flows: employer sends, candidate accepts, chat opens, employer marks hired", async () => {
    const employer = await createEmployer();
    const client = await createClient({ email: "candidate@e2e.test", openToWork: true });

    const jobPost = await request(app)
      .post("/api/employer/job-posts")
      .set(auth(employer.token))
      .send({ title: "Data Engineer", description: "Work on data.", status: "active" });

    // Contact masking strips contact details from the initial message.
    const created = await request(app)
      .post("/api/employer/introductions")
      .set(auth(employer.token))
      .send({
        candidateUserId: client.user.id,
        jobPostId: jobPost.body.id,
        source: "contact_request",
        message: "Reach me at elena@munichtech.dev or +49 89 123456",
      });
    assert.equal(created.status, 201);
    assert.equal(created.body.status, "sent");
    assert.ok(!created.body.message.includes("elena@munichtech.dev"), "email masked");
    assert.ok(created.body.message.includes("[email hidden]"), "mask placeholder present");

    // Candidate sees the opportunity request.
    const inbox = await request(app)
      .get("/api/client/opportunity-requests")
      .set(auth(client.token));
    assert.equal(inbox.status, 200);
    assert.equal(inbox.body.data.length, 1);
    assert.equal(inbox.body.data[0].employer.companyName, "MunichTech GmbH");

    // Candidate accepts -> status accepted and a chat thread opens.
    const accept = await request(app)
      .post(`/api/client/opportunity-requests/${created.body.id}/accept`)
      .set(auth(client.token));
    assert.equal(accept.status, 200);
    assert.equal(accept.body.status, "accepted");
    assert.ok(accept.body.conversationId, "chat thread opened");

    // Employer moves it to in_conversation then hired (the success-fee trigger).
    const inConv = await request(app)
      .put(`/api/employer/introductions/${created.body.id}`)
      .set(auth(employer.token))
      .send({ status: "in_conversation" });
    assert.equal(inConv.status, 200);
    assert.equal(inConv.body.status, "in_conversation");

    const hired = await request(app)
      .put(`/api/employer/introductions/${created.body.id}`)
      .set(auth(employer.token))
      .send({ status: "hired", employerNotes: "Signed offer" });
    assert.equal(hired.status, 200);
    assert.equal(hired.body.status, "hired");
    assert.equal(hired.body.employerNotes, "Signed offer");

    // Invalid transition is rejected (hired -> sent is not allowed).
    const invalid = await request(app)
      .put(`/api/employer/introductions/${created.body.id}`)
      .set(auth(employer.token))
      .send({ status: "sent" });
    assert.equal(invalid.status, 409);
  });

  it("candidate can decline a request and direct messages open a conversation", async () => {
    const employer = await createEmployer();
    const client = await createClient({ email: "decline@e2e.test", openToWork: true });

    const request1 = await request(app)
      .post("/api/employer/introductions")
      .set(auth(employer.token))
      .send({ candidateUserId: client.user.id, source: "contact_request", message: "Interesting?" });
    assert.equal(request1.status, 201);

    const decline = await request(app)
      .post(`/api/client/opportunity-requests/${request1.body.id}/decline`)
      .set(auth(client.token));
    assert.equal(decline.status, 200);
    assert.equal(decline.body.status, "declined");

    // A direct message to a different opted-in candidate opens a conversation.
    const client2 = await createClient({ email: "direct@e2e.test", openToWork: true });
    const dm = await request(app)
      .post("/api/employer/introductions")
      .set(auth(employer.token))
      .send({ candidateUserId: client2.user.id, source: "direct_message", message: "Hi!" });
    assert.equal(dm.status, 201);
    assert.equal(dm.body.status, "in_conversation");
    assert.ok(dm.body.conversationId, "direct message opens a chat");

    // Direct message to a non-opted-in client is refused.
    const optedOut = await createClient({ email: "no-dm@e2e.test", openToWork: false });
    const refused = await request(app)
      .post("/api/employer/introductions")
      .set(auth(employer.token))
      .send({ candidateUserId: optedOut.user.id, source: "direct_message", message: "Hi" });
    assert.equal(refused.status, 403);
  });

  it("employer threads never serialize contact data (email/phone) to either party (ADR 0015 §1/§3.3.5)", async () => {
    const employer = await createEmployer({ email: "employer@priv-e2e.test" });
    const client = await createClient({ email: "candidate@priv-e2e.test", openToWork: true });

    // Recursively assert no contact-data keys appear anywhere in a payload.
    const assertNoContactFields = (node, path = "root") => {
      if (node === null || typeof node !== "object") return;
      for (const [key, value] of Object.entries(node)) {
        assert.ok(
          key !== "email" && key !== "phone",
          `${path}.${key} must not be serialized in an employer thread`,
        );
        assertNoContactFields(value, `${path}.${key}`);
      }
    };
    const assertNoContact = (payload, label) => {
      const raw = JSON.stringify(payload);
      assert.ok(!raw.includes("employer@priv-e2e.test"), `${label}: employer email leaked`);
      assert.ok(!raw.includes("candidate@priv-e2e.test"), `${label}: candidate email leaked`);
      assertNoContactFields(payload, label);
    };

    // Open a direct-message thread (employer -> candidate).
    const dm = await request(app)
      .post("/api/employer/introductions")
      .set(auth(employer.token))
      .send({ candidateUserId: client.user.id, source: "direct_message", message: "Hello" });
    assert.equal(dm.status, 201);
    const conversationId = dm.body.conversationId;
    assert.ok(conversationId, "direct message opens a chat thread");

    // Employer sends a chat message; the response sender must carry no contact data.
    const sent = await request(app)
      .post(`/api/chat/conversations/${conversationId}/messages`)
      .set(auth(employer.token))
      .send({ body: "Hi candidate" });
    assert.equal(sent.status, 201);
    assertNoContact(sent.body, "send response");

    // Employer lists and reads the thread.
    const employerList = await request(app)
      .get("/api/chat/conversations")
      .set(auth(employer.token));
    assert.equal(employerList.status, 200);
    assertNoContact(employerList.body, "employer list");

    const employerGet = await request(app)
      .get(`/api/chat/conversations/${conversationId}`)
      .set(auth(employer.token));
    assert.equal(employerGet.status, 200);
    assertNoContact(employerGet.body, "employer get");
    // Identity (name/role) is still exposed — only contact fields are stripped,
    // so this assertion is not vacuous.
    assert.equal(employerGet.body.participants.length, 1);
    assert.equal(employerGet.body.participants[0].name, "Clara Client");
    assert.ok(!("email" in employerGet.body.participants[0]));

    // Candidate lists and reads the same thread — the employer's email must not leak either.
    const clientList = await request(app)
      .get("/api/chat/conversations")
      .set(auth(client.token));
    assert.equal(clientList.status, 200);
    assertNoContact(clientList.body, "candidate list");

    const clientGet = await request(app)
      .get(`/api/chat/conversations/${conversationId}`)
      .set(auth(client.token));
    assert.equal(clientGet.status, 200);
    assertNoContact(clientGet.body, "candidate get");
    // The candidate sees the employer's identity but never the employer's email.
    assert.equal(clientGet.body.participants.length, 1);
    assert.equal(clientGet.body.participants[0].name, "Elena Employer");
    assert.ok(!("email" in clientGet.body.participants[0]));
  });

  it("employer_root invites a rep, lists the team and revokes access", async () => {
    const employer = await createEmployer();

    const invite = await request(app)
      .post("/api/employer/team/invite")
      .set(auth(employer.token))
      .send({ email: "rep@e2e.test" });
    assert.equal(invite.status, 201);
    const token = invite.body.signupUrl.split("/join/employer/")[1];

    // The rep invite validates as a "team" invite.
    const valid = await request(app).get(`/api/employer-invites/${token}`);
    assert.equal(valid.body.valid, true);
    assert.equal(valid.body.kind, "team");

    // Accept onboards an employer_rep linked to the same company profile.
    const accepted = await request(app)
      .post(`/api/employer-invites/${token}/accept`)
      .send({ firstName: "Rep", lastName: "Member", password: PASSWORD });
    assert.equal(accepted.status, 201);
    assert.equal(accepted.body.user.role, "employer_rep");
    // ADR 0016: no session at invite acceptance.
    assert.equal(accepted.body.accessToken, undefined);

    const team = await request(app).get("/api/employer/team").set(auth(employer.token));
    assert.equal(team.status, 200);
    assert.equal(team.body.data.length, 2, "root + rep");

    const repUser = await db.User.findOne({ where: { email: "rep@e2e.test" } });
    // Verify the rep's email so the portal guard (which requires isVerified)
    // allows the "before" state — isolating the membership-revocation behaviour
    // this test targets (ADR 0015 review M1) from the email-verification gate.
    await db.User.update({ isVerified: true }, { where: { id: repUser.id } });
    // ADR 0016: the session comes from login after verification, not from the
    // invite acceptance.
    const repLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: "rep@e2e.test", password: PASSWORD });
    assert.equal(repLogin.status, 200, JSON.stringify(repLogin.body));
    const repToken = repLogin.body.accessToken;
    assert.ok(repToken, "rep session created");

    // Before revocation the rep can use the portal and chat.
    const repOverviewBefore = await request(app)
      .get("/api/employer/overview")
      .set(auth(repToken));
    assert.equal(repOverviewBefore.status, 200);
    const repChatBefore = await request(app)
      .get("/api/chat/conversations")
      .set(auth(repToken));
    assert.equal(repChatBefore.status, 200);

    const revoked = await request(app)
      .delete(`/api/employer/team/${repUser.id}`)
      .set(auth(employer.token));
    assert.equal(revoked.status, 200);
    assert.equal(revoked.body.isActive, false);

    // ADR 0015 review M1: revocation takes effect immediately on every route,
    // including chat (which only uses authenticateJwt) — not at token expiry.
    const repOverviewAfter = await request(app)
      .get("/api/employer/overview")
      .set(auth(repToken));
    assert.equal(repOverviewAfter.status, 403);
    const repChatAfter = await request(app)
      .get("/api/chat/conversations")
      .set(auth(repToken));
    assert.equal(repChatAfter.status, 403);
  });

  it("rep-sent contact request opens one team-visible thread (no root-only or duplicate thread) (ADR 0015 review M2)", async () => {
    const employer = await createEmployer({ email: "m2-root@e2e.test" });

    // Onboard a rep and verify their email so portal guards allow the flow.
    const invite = await request(app)
      .post("/api/employer/team/invite")
      .set(auth(employer.token))
      .send({ email: "m2-rep@e2e.test" });
    assert.equal(invite.status, 201);
    const token = invite.body.signupUrl.split("/join/employer/")[1];
    const accepted = await request(app)
      .post(`/api/employer-invites/${token}/accept`)
      .send({ firstName: "Rep", lastName: "Two", password: PASSWORD });
    assert.equal(accepted.status, 201);
    // ADR 0016: no session at invite acceptance.
    assert.equal(accepted.body.accessToken, undefined);
    const repUser = await db.User.findOne({ where: { email: "m2-rep@e2e.test" } });
    await db.User.update({ isVerified: true }, { where: { id: repUser.id } });
    // ADR 0016: the session comes from login after verification.
    const repLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: "m2-rep@e2e.test", password: PASSWORD });
    assert.equal(repLogin.status, 200, JSON.stringify(repLogin.body));
    const repToken = repLogin.body.accessToken;

    const client = await createClient({ email: "m2-candidate@e2e.test", openToWork: true });

    // The REP sends the contact request.
    const created = await request(app)
      .post("/api/employer/introductions")
      .set(auth(repToken))
      .send({ candidateUserId: client.user.id, source: "contact_request", message: "Interesting?" });
    assert.equal(created.status, 201);

    // Candidate accepts -> chat opens on accept (ADR 0015 §3.3.5).
    const accept = await request(app)
      .post(`/api/client/opportunity-requests/${created.body.id}/accept`)
      .set(auth(client.token));
    assert.equal(accept.status, 200);
    const conversationId = accept.body.conversationId;
    assert.ok(conversationId, "chat thread opened on accept");

    // The REP can read the thread opened on accept (team-scoped participant).
    const repGet = await request(app)
      .get(`/api/chat/conversations/${conversationId}`)
      .set(auth(repToken));
    assert.equal(repGet.status, 200, "rep can read the thread opened on accept");

    // Rep moves it to in_conversation -> reuses the SAME thread (no duplicate).
    const inConv = await request(app)
      .put(`/api/employer/introductions/${created.body.id}`)
      .set(auth(repToken))
      .send({ status: "in_conversation" });
    assert.equal(inConv.status, 200);
    assert.equal(inConv.body.conversationId, conversationId, "reuses the same thread");

    // Still exactly one conversation for the rep.
    const repList = await request(app)
      .get("/api/chat/conversations")
      .set(auth(repToken));
    assert.equal(repList.status, 200);
    assert.equal(repList.body.data.length, 1, "no duplicate thread");
  });

  it("enforces cross-employer tenant isolation (IDOR) on job posts, introductions and team (ADR 0015 review L2)", async () => {
    const employerA = await createEmployer({ email: "idor-a@e2e.test", companyName: "Alpha GmbH" });
    const employerB = await createEmployer({ email: "idor-b@e2e.test", companyName: "Beta GmbH" });
    const client = await createClient({ email: "idor-candidate@e2e.test", openToWork: true });

    // Employer A creates a job post and a contact request.
    const jobPost = await request(app)
      .post("/api/employer/job-posts")
      .set(auth(employerA.token))
      .send({
        title: "Alpha Role",
        description: "Alpha only role.",
        employmentType: "full_time",
        location: "Munich",
        germanLevelRequired: "b1",
        status: "active",
      });
    assert.equal(jobPost.status, 201);
    const jobPostId = jobPost.body.id;

    const introA = await request(app)
      .post("/api/employer/introductions")
      .set(auth(employerA.token))
      .send({ candidateUserId: client.user.id, source: "contact_request", message: "From A" });
    assert.equal(introA.status, 201);

    // Employer B cannot read, update or delete A's job post. 404 (not 403) so
    // the existence of another tenant's records is not revealed.
    const readForeign = await request(app)
      .get(`/api/employer/job-posts/${jobPostId}`)
      .set(auth(employerB.token));
    assert.equal(readForeign.status, 404);
    const updateForeign = await request(app)
      .put(`/api/employer/job-posts/${jobPostId}`)
      .set(auth(employerB.token))
      .send({ title: "Hijacked" });
    assert.equal(updateForeign.status, 404);
    const deleteForeign = await request(app)
      .delete(`/api/employer/job-posts/${jobPostId}`)
      .set(auth(employerB.token));
    assert.equal(deleteForeign.status, 404);

    // Employer B cannot update A's introduction either.
    const updateForeignIntro = await request(app)
      .put(`/api/employer/introductions/${introA.body.id}`)
      .set(auth(employerB.token))
      .send({ status: "in_conversation" });
    assert.equal(updateForeignIntro.status, 404);

    // Employer B's team list contains only B's own team, never A's members.
    const teamB = await request(app).get("/api/employer/team").set(auth(employerB.token));
    assert.equal(teamB.status, 200);
    assert.equal(teamB.body.data.length, 1, "only B's own root");
    assert.equal(teamB.body.data[0].email, "idor-b@e2e.test");

    // A's job post is still intact and readable by A.
    const readOwn = await request(app)
      .get(`/api/employer/job-posts/${jobPostId}`)
      .set(auth(employerA.token));
    assert.equal(readOwn.status, 200);
    assert.equal(readOwn.body.title, "Alpha Role");
  });

  it("overview returns honest metrics for a new employer", async () => {
    const employer = await createEmployer();
    const overview = await request(app).get("/api/employer/overview").set(auth(employer.token));
    assert.equal(overview.status, 200);
    assert.equal(overview.body.profile.companyName, "MunichTech GmbH");
    assert.equal(overview.body.stats.activeJobPosts, 0);
    assert.equal(overview.body.stats.totalIntroductions, 0);
    assert.deepEqual(overview.body.recentIntroductions, []);
  });
});
