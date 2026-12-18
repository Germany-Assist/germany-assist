import { describe, it, beforeEach, afterEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import sinon from "sinon";
import crypto from "crypto";

import { app } from "../../src/app.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import bcryptUtil from "../../src/utils/bcrypt.util.js";
import jwtUtils from "../../src/middlewares/jwt.middleware.js";
import permissionServices from "../../src/modules/permission/permission.services.js";
import { roleTemplates } from "../../src/database/templates.js";
import emailQueue from "../../src/jobs/queues/email.queue.js";
import hashIdUtil from "../../src/utils/hashId.util.js";

const PASSWORD = "Provider@2026";
const TEAM_PASSWORD = "TeamMember@2026";

function tokenFor(user, { role, relatedType = "ServiceProvider", relatedId }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: {
      role,
      relatedType,
      relatedId,
    },
  });
}

async function createProvider({
  email = "team-provider@e2e.test",
  type = "company",
} = {}) {
  const provider = await db.ServiceProvider.create({
    name: "Team Test Provider",
    about: "A provider used by the provider team end to end tests.",
    email: `biz-${email}`,
    type,
    isVerified: true,
  });
  const user = await db.User.create(
    {
      firstName: "Olga",
      lastName: "Owner",
      email,
      password: bcryptUtil.hashPassword(PASSWORD),
      isVerified: true,
      UserRole: {
        role: "service_provider_root",
        relatedType: "ServiceProvider",
        relatedId: provider.id,
      },
    },
    { include: [db.UserRole] },
  );
  await permissionServices.initPermissions(
    user.id,
    roleTemplates.service_provider_root,
  );
  return {
    provider,
    user,
    token: tokenFor(user, {
      role: "service_provider_root",
      relatedId: provider.id,
    }),
  };
}

async function createRep(provider, { email = "rep@e2e.test" } = {}) {
  const user = await db.User.create(
    {
      firstName: "Rita",
      lastName: "Rep",
      email,
      password: bcryptUtil.hashPassword(PASSWORD),
      isVerified: true,
      UserRole: {
        role: "service_provider_rep",
        relatedType: "ServiceProvider",
        relatedId: provider.id,
      },
    },
    { include: [db.UserRole] },
  );
  await permissionServices.initPermissions(
    user.id,
    roleTemplates.service_provider_rep,
  );
  return {
    user,
    token: tokenFor(user, {
      role: "service_provider_rep",
      relatedId: provider.id,
    }),
  };
}

async function createProviderService(provider, title = "Team E2E Service") {
  const subcategory = await db.Subcategory.findOne({
    order: [["id", "ASC"]],
  });
  assert.ok(subcategory, "seeded subcategories are required");
  return db.Service.create({
    title,
    description: "A service used by the provider team end to end tests.",
    userId: provider.user.id,
    serviceProviderId: provider.provider.id,
    type: "oneTime",
    subcategoryId: subcategory.id,
    status: "approved",
  });
}

async function createClient(email = "client@e2e.test") {
  const user = await db.User.create(
    {
      firstName: "Cara",
      lastName: "Client",
      email,
      password: bcryptUtil.hashPassword(PASSWORD),
      isVerified: true,
      UserRole: { role: "client", relatedType: "client", relatedId: null },
    },
    { include: [db.UserRole] },
  );
  return user;
}

function inviteTokenFromLink(link) {
  return link.split("/join/team/")[1];
}

async function createInvite(provider, overrides = {}) {
  const res = await request(app)
    .post("/api/team/invites")
    .set("Authorization", `Bearer ${provider.token}`)
    .send({
      email: overrides.email || "staff@e2e.test",
      accessLevel: overrides.accessLevel || "operations",
    });
  assert.equal(res.status, 201);
  return res.body.data;
}

async function registerInvite(token, overrides = {}) {
  return request(app)
    .post(`/api/team/join/${token}/register`)
    .send({
      firstName: "Sam",
      lastName: "Staff",
      password: TEAM_PASSWORD,
      ...overrides,
    });
}

async function verifyAndLogin(email, password = TEAM_PASSWORD) {
  await db.User.update({ isVerified: true }, { where: { email } });
  const login = await request(app)
    .post("/api/auth/login")
    .send({ email, password });
  return login;
}

let emailStub;

beforeEach(async () => {
  await initDatabase(false);
  emailStub = sinon.stub(emailQueue, "add").resolves();
});

afterEach(() => {
  sinon.restore();
});

after(async () => {
  await sequelize.close();
});

describe("E2E: provider team invitations", () => {
  it("lets a company owner invite a staff member, emails a hashed one-time link and lists the team safely", async () => {
    const provider = await createProvider();
    const invite = await createInvite(provider);
    assert.equal(invite.email, "staff@e2e.test");
    assert.equal(invite.accessLevel, "operations");
    assert.equal(invite.status, "pending");
    assert.match(invite.link, /\/join\/team\/[a-f0-9]{64}$/);
    assert.equal(emailStub.callCount, 1);
    assert.match(emailStub.firstCall.args[1].subject, /Team Test Provider/);
    assert.match(emailStub.firstCall.args[1].html, /Accept invitation/);

    const rawToken = inviteTokenFromLink(invite.link);
    const row = await db.ProviderTeamInvite.findOne({
      where: { serviceProviderId: provider.provider.id },
    });
    assert.ok(row);
    assert.equal(
      row.tokenHash,
      crypto.createHash("sha256").update(rawToken).digest("hex"),
    );
    assert.notEqual(row.tokenHash, rawToken);

    const ownerProfile = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(ownerProfile.status, 200);
    assert.equal(ownerProfile.body.providerAccess.flags.canInviteTeam, true);
    assert.equal(ownerProfile.body.providerAccess.flags.canAccessFinance, true);
    assert.equal(ownerProfile.body.providerAccess.flags.isOwner, true);
    assert.equal(ownerProfile.body.providerAccess.flags.isOrganization, true);

    const wrongEmailAccept = await request(app)
      .post("/api/team/accept")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ token: rawToken });
    assert.equal(wrongEmailAccept.status, 403);

    const team = await request(app)
      .get("/api/team")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(team.status, 200);
    assert.equal(team.body.provider.name, "Team Test Provider");
    assert.equal(team.body.canInviteTeam, true);
    assert.equal(team.body.members.length, 1);
    assert.equal(team.body.members[0].isOwner, true);
    assert.equal(team.body.stats.pendingInvites, 1);
    assert.equal(team.body.invites.length, 1);
    assert.equal(team.body.invites[0].link, undefined);
    assert.equal(team.body.invites[0].tokenHash, undefined);
    assert.ok(!JSON.stringify(team.body).includes(rawToken));
  });

  it("allows school accounts and rejects freelancers, representatives and invalid payloads", async () => {
    const school = await createProvider({
      email: "school@e2e.test",
      type: "school",
    });
    const schoolInvite = await createInvite(school, {
      email: "teacher@e2e.test",
      accessLevel: "operations_finance",
    });
    assert.equal(schoolInvite.accessLevel, "operations_finance");

    const freelancer = await createProvider({
      email: "solo@e2e.test",
      type: "freelancer",
    });
    const freelancerGet = await request(app)
      .get("/api/team")
      .set("Authorization", `Bearer ${freelancer.token}`);
    assert.equal(freelancerGet.status, 403);
    const freelancerInvite = await request(app)
      .post("/api/team/invites")
      .set("Authorization", `Bearer ${freelancer.token}`)
      .send({ email: "staff@e2e.test", accessLevel: "operations" });
    assert.equal(freelancerInvite.status, 403);
    const freelancerProfile = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", `Bearer ${freelancer.token}`);
    assert.equal(freelancerProfile.status, 200);
    assert.equal(
      freelancerProfile.body.providerAccess.flags.canInviteTeam,
      false,
    );
    assert.equal(
      freelancerProfile.body.providerAccess.flags.isOrganization,
      false,
    );
    assert.equal(freelancerProfile.body.providerAccess.flags.isOwner, true);
    assert.equal(
      await db.ProviderTeamInvite.count({
        where: { serviceProviderId: freelancer.provider.id },
      }),
      0,
    );

    const rep = await createRep(freelancer.provider);
    const repTeam = await request(app)
      .get("/api/team")
      .set("Authorization", `Bearer ${rep.token}`);
    assert.equal(repTeam.status, 403);
    const repInvite = await request(app)
      .post("/api/team/invites")
      .set("Authorization", `Bearer ${rep.token}`)
      .send({ email: "other@e2e.test", accessLevel: "operations" });
    assert.equal(repInvite.status, 403);

    const invalidEmail = await request(app)
      .post("/api/team/invites")
      .set("Authorization", `Bearer ${school.token}`)
      .send({ email: "not-an-email", accessLevel: "operations" });
    assert.equal(invalidEmail.status, 422);
    const invalidAccess = await request(app)
      .post("/api/team/invites")
      .set("Authorization", `Bearer ${school.token}`)
      .send({ email: "valid@e2e.test", accessLevel: "superuser" });
    assert.equal(invalidAccess.status, 422);
  });

  it("rotates pending invites, blocks active members and client accounts, and scopes mutations to the owning provider", async () => {
    const provider = await createProvider();
    const other = await createProvider({ email: "other-owner@e2e.test" });
    const first = await createInvite(provider);
    const second = await createInvite(provider);
    assert.equal(second.id, first.id);
    assert.notEqual(second.link, first.link);
    assert.equal(
      await db.ProviderTeamInvite.count({
        where: { serviceProviderId: provider.provider.id, status: "pending" },
      }),
      1,
    );
    assert.equal(emailStub.callCount, 2);

    await createClient("existing-client@e2e.test");
    const clientConflict = await request(app)
      .post("/api/team/invites")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ email: "existing-client@e2e.test", accessLevel: "operations" });
    assert.equal(clientConflict.status, 409);

    const rep = await createRep(provider.provider, {
      email: "active-rep@e2e.test",
    });
    const alreadyMember = await request(app)
      .post("/api/team/invites")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ email: "active-rep@e2e.test", accessLevel: "operations" });
    assert.equal(alreadyMember.status, 409);

    await createRep(other.provider, { email: "other-provider-rep@e2e.test" });
    const otherProviderConflict = await request(app)
      .post("/api/team/invites")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({
        email: "other-provider-rep@e2e.test",
        accessLevel: "operations",
      });
    assert.equal(otherProviderConflict.status, 409);

    const crossRevoke = await request(app)
      .delete(`/api/team/invites/${second.id}`)
      .set("Authorization", `Bearer ${other.token}`);
    assert.equal(crossRevoke.status, 404);
    const crossMember = await request(app)
      .patch(`/api/team/members/${hashIdUtil.hashIdEncode(rep.user.id)}/access`)
      .set("Authorization", `Bearer ${other.token}`)
      .send({ accessLevel: "operations_finance" });
    assert.equal(crossMember.status, 404);

    const revoke = await request(app)
      .delete(`/api/team/invites/${second.id}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(revoke.status, 200);
    assert.equal(revoke.body.data.status, "revoked");

    const staleToken = inviteTokenFromLink(first.link);
    const staleJoin = await request(app).get(`/api/team/join/${staleToken}`);
    assert.equal(staleJoin.status, 404);
    const revokedToken = inviteTokenFromLink(second.link);
    const revokedJoin = await request(app).get(
      `/api/team/join/${revokedToken}`,
    );
    assert.equal(revokedJoin.status, 410);

    const team = await request(app)
      .get("/api/team")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(team.status, 200);
    assert.equal(team.body.members.length, 2);
    assert.ok(
      team.body.members.some((member) => member.email === rep.user.email),
    );
    assert.equal(team.body.stats.members, 1);
  });

  it("registers an operations team member through the public join flow, enforces finance access, and accepts the invite once", async () => {
    const provider = await createProvider();
    const service = await createProviderService(provider);
    const invite = await createInvite(provider);
    const token = inviteTokenFromLink(invite.link);

    const preview = await request(app).get(`/api/team/join/${token}`);
    assert.equal(preview.status, 200);
    assert.equal(preview.body.email, "staff@e2e.test");
    assert.equal(preview.body.provider.name, "Team Test Provider");
    assert.equal(preview.body.accessLevel, "operations");
    assert.equal(preview.body.accountState, "new");

    const register = await registerInvite(token);
    assert.equal(register.status, 201);
    assert.equal(register.body.requiresVerification, true);
    assert.equal(register.body.user.role, "service_provider_rep");
    assert.equal(register.body.user.relatedId, provider.provider.id);
    assert.equal(emailStub.callCount, 2); // invite email + verification email

    const member = await db.User.findOne({
      where: { email: "staff@e2e.test" },
      include: [
        { model: db.UserRole },
        { model: db.Permission, as: "userToPermission" },
      ],
    });
    assert.ok(member);
    assert.equal(member.UserRole.role, "service_provider_rep");
    assert.equal(member.UserRole.relatedType, "ServiceProvider");
    assert.equal(Number(member.UserRole.relatedId), provider.provider.id);
    assert.ok(
      !member.userToPermission.some(
        (p) => p.action === "access" && p.resource === "financial",
      ),
    );
    const inviteRow = await db.ProviderTeamInvite.findByPk(
      hashIdUtil.hashIdDecode(invite.id),
    );
    assert.equal(inviteRow.status, "accepted");
    assert.equal(inviteRow.acceptedByUserId, member.id);

    const reusedGet = await request(app).get(`/api/team/join/${token}`);
    assert.equal(reusedGet.status, 410);
    const reusedRegister = await registerInvite(token);
    assert.equal(reusedRegister.status, 410);

    const orderClient = await createClient("team-order-client@e2e.test");
    const completedOrder = await db.Order.create({
      status: "completed",
      userId: orderClient.id,
      relatedId: 1,
      relatedType: "oneTime",
      serviceId: service.id,
      serviceProviderId: provider.provider.id,
      amount: 100,
      currency: "eur",
      stripePaymentIntentId: "pi_team_revenue_test",
    });
    await db.Payout.create({
      orderId: completedOrder.id,
      serviceProviderId: provider.provider.id,
      amount: 100,
      amountToPay: 80,
      currency: "eur",
      status: "pending",
    });

    const login = await verifyAndLogin("staff@e2e.test");
    assert.equal(login.status, 200);
    const repToken = login.body.accessToken;

    const providerOrders = await request(app)
      .get("/api/order/serviceProvider/getAll")
      .set("Authorization", `Bearer ${repToken}`);
    assert.equal(providerOrders.status, 200);
    assert.ok(providerOrders.body.data.length >= 1);
    assert.equal(providerOrders.body.data[0].payout, undefined);
    assert.equal(providerOrders.body.data[0].payoutId, undefined);
    assert.equal(providerOrders.body.data[0].amountToPay, undefined);

    const services = await request(app)
      .get("/api/service/provider/services")
      .set("Authorization", `Bearer ${repToken}`);
    assert.equal(services.status, 200);
    assert.equal(services.body.data[0].revenue, undefined);
    const serviceDetail = await request(app)
      .get(`/api/service/provider/services/${hashIdUtil.hashIdEncode(service.id)}`)
      .set("Authorization", `Bearer ${repToken}`);
    assert.equal(serviceDetail.status, 200);
    assert.equal(serviceDetail.body.revenue, undefined);

    const summary = await request(app)
      .get("/api/payouts/provider/summary")
      .set("Authorization", `Bearer ${repToken}`);
    assert.equal(summary.status, 403);
    const transactions = await request(app)
      .get("/api/payouts/provider/transactions")
      .set("Authorization", `Bearer ${repToken}`);
    assert.equal(transactions.status, 403);
    const withdrawals = await request(app)
      .get("/api/payouts/provider/withdrawals")
      .set("Authorization", `Bearer ${repToken}`);
    assert.equal(withdrawals.status, 403);
    const financeConsole = await request(app)
      .get("/api/dashboard/provider/finance")
      .set("Authorization", `Bearer ${repToken}`);
    assert.equal(financeConsole.status, 403);
    const settings = await request(app)
      .get("/api/settings/provider")
      .set("Authorization", `Bearer ${repToken}`);
    assert.equal(settings.status, 200);
    assert.equal(settings.body.payoutMethod, undefined);

    const profile = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", `Bearer ${repToken}`);
    assert.equal(profile.status, 200);
    assert.equal(profile.body.providerAccess.flags.canAccessFinance, false);
    assert.equal(profile.body.providerAccess.flags.canInviteTeam, false);
    assert.equal(profile.body.providerAccess.flags.isOwner, false);
  });

  it("grants finance read access only when selected, rejects payout actions, and toggles access idempotently", async () => {
    const provider = await createProvider();
    const service = await createProviderService(provider);
    const invite = await createInvite(provider, {
      email: "finance@e2e.test",
      accessLevel: "operations_finance",
    });
    const register = await registerInvite(inviteTokenFromLink(invite.link));
    assert.equal(register.status, 201);

    const login = await verifyAndLogin("finance@e2e.test");
    assert.equal(login.status, 200);
    const financeToken = login.body.accessToken;

    const summary = await request(app)
      .get("/api/payouts/provider/summary")
      .set("Authorization", `Bearer ${financeToken}`);
    assert.equal(summary.status, 200);
    const transactions = await request(app)
      .get("/api/payouts/provider/transactions")
      .set("Authorization", `Bearer ${financeToken}`);
    assert.equal(transactions.status, 200);
    const withdrawals = await request(app)
      .get("/api/payouts/provider/withdrawals")
      .set("Authorization", `Bearer ${financeToken}`);
    assert.equal(withdrawals.status, 200);
    const financeConsole = await request(app)
      .get("/api/dashboard/provider/finance")
      .set("Authorization", `Bearer ${financeToken}`);
    assert.equal(financeConsole.status, 200);
    const withdraw = await request(app)
      .post("/api/payouts/provider/withdrawals")
      .set("Authorization", `Bearer ${financeToken}`)
      .send({ amount: 50, destination: "Bank" });
    assert.equal(withdraw.status, 403);
    const settings = await request(app)
      .get("/api/settings/provider")
      .set("Authorization", `Bearer ${financeToken}`);
    assert.equal(settings.status, 200);
    assert.equal(settings.body.payoutMethod, undefined);
    const updatePayout = await request(app)
      .put("/api/settings/provider")
      .set("Authorization", `Bearer ${financeToken}`)
      .send({ payoutMethod: { iban: "DE00" } });
    assert.equal(updatePayout.status, 403);

    const profile = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", `Bearer ${financeToken}`);
    assert.equal(profile.body.providerAccess.flags.canAccessFinance, true);
    const serviceDetail = await request(app)
      .get(`/api/service/provider/services/${hashIdUtil.hashIdEncode(service.id)}`)
      .set("Authorization", `Bearer ${financeToken}`);
    assert.equal(serviceDetail.status, 200);
    assert.equal(typeof serviceDetail.body.revenue, "number");

    const member = await db.User.findOne({ where: { email: "finance@e2e.test" } });
    const memberHash = hashIdUtil.hashIdEncode(member.id);
    const downgrade = await request(app)
      .patch(`/api/team/members/${memberHash}/access`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ accessLevel: "operations" });
    assert.equal(downgrade.status, 200);
    assert.equal(downgrade.body.data.accessLevel, "operations");
    assert.equal(downgrade.body.data.financeAccess, false);
    const deniedAfterDowngrade = await request(app)
      .get("/api/payouts/provider/summary")
      .set("Authorization", `Bearer ${financeToken}`);
    assert.equal(deniedAfterDowngrade.status, 403);

    const upgrade = await request(app)
      .patch(`/api/team/members/${memberHash}/access`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ accessLevel: "operations_finance" });
    assert.equal(upgrade.status, 200);
    const upgradeAgain = await request(app)
      .patch(`/api/team/members/${memberHash}/access`)
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ accessLevel: "operations_finance" });
    assert.equal(upgradeAgain.status, 200);
    assert.equal(
      await db.UserPermission.count({
        where: { userId: member.id },
      }),
      roleTemplates.service_provider_rep.length + 1,
    );
    const allowedAgain = await request(app)
      .get("/api/payouts/provider/summary")
      .set("Authorization", `Bearer ${financeToken}`);
    assert.equal(allowedAgain.status, 200);
  });

  it("deactivates removed members immediately and reactivates the same account with a fresh invite", async () => {
    const provider = await createProvider();
    const invite = await createInvite(provider, {
      email: "returning@e2e.test",
      accessLevel: "operations_finance",
    });
    const register = await registerInvite(inviteTokenFromLink(invite.link));
    assert.equal(register.status, 201);
    const login = await verifyAndLogin("returning@e2e.test");
    assert.equal(login.status, 200);
    const existingToken = login.body.accessToken;
    const member = await db.User.findOne({ where: { email: "returning@e2e.test" } });

    const remove = await request(app)
      .delete(`/api/team/members/${hashIdUtil.hashIdEncode(member.id)}`)
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(remove.status, 200);
    const role = await db.UserRole.findOne({ where: { userId: member.id } });
    assert.equal(role.isActive, false);
    assert.ok(role.deactivatedAt);

    const oldTokenFinance = await request(app)
      .get("/api/payouts/provider/summary")
      .set("Authorization", `Bearer ${existingToken}`);
    assert.equal(oldTokenFinance.status, 403);
    const oldTokenAccess = await request(app)
      .get("/api/team/access")
      .set("Authorization", `Bearer ${existingToken}`);
    assert.equal(oldTokenAccess.status, 403);
    const oldTokenProfile = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", `Bearer ${existingToken}`);
    assert.equal(oldTokenProfile.status, 403);
    const oldTokenChat = await request(app)
      .get("/api/chat/conversations")
      .set("Authorization", `Bearer ${existingToken}`);
    assert.equal(oldTokenChat.status, 403);
    const blockedLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: "returning@e2e.test", password: TEAM_PASSWORD });
    assert.equal(blockedLogin.status, 403);

    const newInvite = await createInvite(provider, {
      email: "returning@e2e.test",
      accessLevel: "operations",
    });
    const newToken = inviteTokenFromLink(newInvite.link);
    const joinPreview = await request(app).get(`/api/team/join/${newToken}`);
    assert.equal(joinPreview.status, 200);
    assert.equal(joinPreview.body.accountState, "inactive_member");
    const newPassword = "Returning@2026";
    const reactivate = await registerInvite(newToken, {
      password: newPassword,
    });
    assert.equal(reactivate.status, 201);
    assert.equal(reactivate.body.accountReactivated, true);
    assert.equal(reactivate.body.requiresVerification, false);
    const reloadedUser = await db.User.findByPk(member.id);
    assert.equal(reloadedUser.isVerified, true);
    const roleAfter = await db.UserRole.findOne({ where: { userId: member.id } });
    assert.equal(roleAfter.isActive, true);
    assert.equal(roleAfter.deactivatedAt, null);
    const userWithPermissions = await db.User.findByPk(member.id, {
      include: [
        {
          model: db.Permission,
          as: "userToPermission",
          attributes: ["action", "resource"],
        },
      ],
    });
    assert.ok(
      !userWithPermissions.userToPermission.some(
        (permission) =>
          permission.action === "access" &&
          permission.resource === "financial",
      ),
    );
    const newLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: "returning@e2e.test", password: newPassword });
    assert.equal(newLogin.status, 200);
    const newFinance = await request(app)
      .get("/api/payouts/provider/summary")
      .set("Authorization", `Bearer ${newLogin.body.accessToken}`);
    assert.equal(newFinance.status, 403);
  });

  it("handles expired and unknown invite tokens truthfully", async () => {
    const provider = await createProvider();
    const invite = await createInvite(provider);
    const token = inviteTokenFromLink(invite.link);
    await db.ProviderTeamInvite.update(
      { expiresAt: new Date(Date.now() - 1000) },
      { where: { serviceProviderId: provider.provider.id } },
    );
    const expired = await request(app).get(`/api/team/join/${token}`);
    assert.equal(expired.status, 410);
    const register = await registerInvite(token);
    assert.equal(register.status, 410);
    const unknown = await request(app).get(
      `/api/team/join/${"a".repeat(64)}`,
    );
    assert.equal(unknown.status, 404);
  });

  it("blocks switching an organisation to freelancer while team members or pending invites exist", async () => {
    const provider = await createProvider();
    await createRep(provider.provider, { email: "keep-rep@e2e.test" });
    const blocked = await request(app)
      .put("/api/serviceProvider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({
        name: provider.provider.name,
        email: provider.provider.email,
        type: "freelancer",
      });
    assert.equal(blocked.status, 409);

    const team = await request(app)
      .get("/api/team")
      .set("Authorization", `Bearer ${provider.token}`);
    const repMember = team.body.members.find((member) => !member.isOwner);
    await request(app)
      .delete(`/api/team/members/${repMember.id}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .expect(200);
    const pending = await createInvite(provider);
    const blockedByInvite = await request(app)
      .put("/api/serviceProvider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({
        name: provider.provider.name,
        email: provider.provider.email,
        type: "freelancer",
      });
    assert.equal(blockedByInvite.status, 409);
    await request(app)
      .delete(`/api/team/invites/${pending.id}`)
      .set("Authorization", `Bearer ${provider.token}`)
      .expect(200);
    const allowed = await request(app)
      .put("/api/serviceProvider")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({
        name: provider.provider.name,
        email: provider.provider.email,
        type: "freelancer",
      });
    assert.equal(allowed.status, 200);
    assert.equal(allowed.body.type, "freelancer");
  });

  it("removes client referral endpoints and direct rep creation", async () => {
    const provider = await createProvider();
    // The retired /api/clients router was unmounted (ADR 0014): 404, not 410.
    const link = await request(app)
      .get("/api/clients/provider/link")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(link.status, 404);
    const join = await request(app).get("/api/clients/join/devlink01");
    assert.equal(join.status, 404);
    const accept = await request(app)
      .post("/api/clients/accept")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({ code: "devlink01" });
    assert.equal(accept.status, 404);
    const oldRep = await request(app)
      .post("/api/user/rep")
      .set("Authorization", `Bearer ${provider.token}`)
      .send({});
    assert.equal(oldRep.status, 404);
    const oldReps = await request(app)
      .get("/api/user/root/rep")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(oldReps.status, 404);
  });

  it("keeps other roles out of the provider team list even when numeric ids collide", async () => {
    const provider = await createProvider();
    await createRep(provider.provider);
    const colliding = await db.User.create({
      firstName: "Colin",
      lastName: "Collision",
      email: "collision@e2e.test",
      password: bcryptUtil.hashPassword(PASSWORD),
      isVerified: true,
      UserRole: {
        role: "client",
        relatedType: "client",
        relatedId: provider.provider.id,
      },
    });
    const team = await request(app)
      .get("/api/team")
      .set("Authorization", `Bearer ${provider.token}`);
    assert.equal(team.status, 200);
    assert.ok(
      !team.body.members.some((member) => member.email === colliding.email),
    );
    assert.ok(!JSON.stringify(team.body).includes("password"));
    const { default: userRepository } = await import(
      "../../src/modules/user/user.repository.js"
    );
    const reps = await userRepository.getBusinessReps(provider.provider.id);
    assert.ok(!reps.some((rep) => rep.email === colliding.email));
    assert.ok(reps.every((rep) => rep.UserRole.role === "service_provider_rep"));
  });
});
