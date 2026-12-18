import { describe, it, beforeEach, afterEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import sinon from "sinon";
import { Readable } from "node:stream";
import crypto from "node:crypto";

import { app } from "../../src/app.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import bcryptUtil from "../../src/utils/bcrypt.util.js";
import jwtUtils from "../../src/middlewares/jwt.middleware.js";
import hashIdUtil from "../../src/utils/hashId.util.js";
import permissionServices from "../../src/modules/permission/permission.services.js";
import { roleTemplates } from "../../src/database/templates.js";
import AssetService from "../../src/services/assts.services.js";
import { s3 } from "../../src/configs/s3Configs.js";
import { anonymizeAccount } from "../../src/modules/accountDeletion/accountDeletion.anonymize.js";

const PASSWORD = "TypeRequest@2026";
const PENDING_MESSAGE =
  "A type change request is already pending review. You will see the decision here once an admin has reviewed it.";

function tokenFor(user, { role, relatedType = null, relatedId = null }) {
  return jwtUtils.generateAccessToken({
    id: user.id,
    UserRole: { role, relatedType, relatedId },
  });
}

async function createProvider({
  email = "type-provider@e2e.test",
  type = "freelancer",
  role = "service_provider_root",
  providerId = null,
} = {}) {
  const provider =
    providerId != null
      ? await db.ServiceProvider.findByPk(providerId)
      : await db.ServiceProvider.create({
          name: "Type Test Provider",
          about: "A provider used by the provider type request e2e tests.",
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
        role,
        relatedType: "ServiceProvider",
        relatedId: provider.id,
      },
    },
    { include: [db.UserRole] },
  );
  await permissionServices.initPermissions(
    user.id,
    role === "service_provider_rep"
      ? roleTemplates.service_provider_rep
      : roleTemplates.service_provider_root,
  );
  return {
    provider,
    user,
    token: tokenFor(user, {
      role,
      relatedType: "ServiceProvider",
      relatedId: provider.id,
    }),
  };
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

async function createClient({ email = "type-client@e2e.test" } = {}) {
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
  return { user, token: tokenFor(user, { role: "client" }) };
}

// The upload pipeline is stubbed: the module under test only needs the
// returned asset ids to record document metadata. Each call consumes one id
// (tests attach one document per submit).
function stubUploadReturning(assetIds) {
  const ids = [...assetIds];
  return sinon.stub(AssetService, "uploadAsset").callsFake(async () => ({
    assets: [{ id: ids.shift() }],
  }));
}

const PDF_BUFFER = Buffer.from("%PDF-1.4\ntype request test document\n");

function submitBody(overrides = {}) {
  return {
    requestedType: "company",
    legalName: "Type Test GmbH",
    registrationNumber: "HRB 12345",
    vatId: "DE123456789",
    legalAddress: "Teststrasse 1, 10115 Berlin",
    notes: "e2e submit",
    ...overrides,
  };
}

function submitAs(token, body = submitBody(), { withDocument = true } = {}) {
  let req = request(app)
    .post("/api/provider-type-requests/request")
    .set("Authorization", `Bearer ${token}`);
  if (withDocument) {
    req = req.attach("documents", PDF_BUFFER, "registration.pdf");
  }
  return req.field(body);
}

async function latestRequestRow(providerId) {
  return db.ProviderTypeRequest.findOne({
    where: { providerId },
    order: [["createdAt", "DESC"]],
  });
}

beforeEach(async () => {
  await initDatabase(false);
});

afterEach(async () => {
  sinon.restore();
});

after(async () => {
  await sequelize.close();
});

describe("E2E: provider type change requests", () => {
  it("enforces role gates on submit, status, admin list and review", async () => {
    const root = await createProvider({ email: "root-gate@e2e.test" });
    const rep = await createProvider({
      email: "rep-gate@e2e.test",
      role: "service_provider_rep",
    });
    const client = await createClient({ email: "client-gate@e2e.test" });
    const upload = stubUploadReturning([9100]);

    // Only the organisation root submits; representatives and clients cannot,
    // and role-gated requests never reach the upload pipeline.
    const repSubmit = await submitAs(rep.token);
    assert.equal(repSubmit.status, 403);
    const clientSubmit = await submitAs(client.token);
    assert.equal(clientSubmit.status, 403);
    assert.ok(upload.notCalled, "role-gated submits never reach the uploader");

    // Representatives may read the status of their own organisation.
    const repRead = await request(app)
      .get("/api/provider-type-requests/my-request")
      .set("Authorization", `Bearer ${rep.token}`);
    assert.equal(repRead.status, 200);

    // Clients cannot read provider request status or the admin list.
    const clientRead = await request(app)
      .get("/api/provider-type-requests/my-request")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(clientRead.status, 403);
    const clientList = await request(app)
      .get("/api/provider-type-requests/admin/list")
      .set("Authorization", `Bearer ${client.token}`);
    assert.equal(clientList.status, 403);

    // Root cannot review; only admins can list/approve/reject.
    const rootList = await request(app)
      .get("/api/provider-type-requests/admin/list")
      .set("Authorization", `Bearer ${root.token}`);
    assert.equal(rootList.status, 403);
    const rootApprove = await request(app)
      .post("/api/provider-type-requests/admin/1/approve")
      .set("Authorization", `Bearer ${root.token}`)
      .send({});
    assert.equal(rootApprove.status, 403);
  });

  it("submits a freelancer request with documents and validates input", async () => {
    const root = await createProvider({ email: "root-submit@e2e.test" });
    const upload = stubUploadReturning([9100, 9101, 9102, 9103, 9104, 9105]);

    const created = await submitAs(root.token);
    assert.equal(created.status, 201, JSON.stringify(created.body));
    assert.equal(created.body.data.status, "pending");
    assert.equal(created.body.data.requestedType, "company");
    assert.equal(created.body.data.documents.length, 1);
    assert.equal(created.body.data.documents[0].fileName, "registration.pdf");
    assert.ok(upload.calledOnce);

    const row = await latestRequestRow(root.provider.id);
    assert.ok(row, "request row persisted");
    assert.equal(row.legalName, "Type Test GmbH");
    assert.equal(row.registrationNumber, "HRB 12345");
    assert.equal(row.vatId, "DE123456789");

    // Non-freelancer accounts do not need the review flow.
    const company = await createProvider({
      email: "company-submit@e2e.test",
      type: "company",
    });
    const notNeeded = await submitAs(company.token);
    assert.equal(notNeeded.status, 409);

    // Invalid-input cases use a fresh freelancer: the successful submit above
    // left a pending row that would otherwise answer 409 first.
    const fresh = await createProvider({ email: "root-invalid@e2e.test" });

    // Invalid requested type is refused by the validator.
    const badType = await submitAs(fresh.token, submitBody({ requestedType: "enterprise" }));
    assert.equal(badType.status, 422);

    // Company requests need the registry and tax identifiers.
    const noRegistration = await submitAs(fresh.token, submitBody({ registrationNumber: "" }));
    assert.equal(noRegistration.status, 422);
    const noVat = await submitAs(fresh.token, submitBody({ vatId: "" }));
    assert.equal(noVat.status, 422);

    // At least one supporting document is required.
    const noDocs = await submitAs(fresh.token, submitBody(), { withDocument: false });
    assert.equal(noDocs.status, 422);

    // Legal name and address are required by the validator.
    const noLegalName = await submitAs(fresh.token, submitBody({ legalName: "" }));
    assert.equal(noLegalName.status, 422);
    const noAddress = await submitAs(fresh.token, submitBody({ legalAddress: "" }));
    assert.equal(noAddress.status, 422);

    // None of the rejected attempts created a request row.
    const rows = await db.ProviderTypeRequest.findAll({
      where: { providerId: fresh.provider.id },
    });
    assert.equal(rows.length, 0);
  });

  it("allows only one pending request per provider and frees the slot after review", async () => {
    const root = await createProvider({ email: "root-pending@e2e.test" });
    const admin = await createAdmin({ email: "admin-pending@e2e.test" });
    stubUploadReturning([9200, 9201, 9202]);

    const first = await submitAs(root.token);
    assert.equal(first.status, 201);

    // Sequential double-submit is refused with the stable coded 409.
    const second = await submitAs(root.token);
    assert.equal(second.status, 409);
    assert.equal(second.body.code, "TYPE_REQUEST_PENDING");
    assert.equal(second.body.message, PENDING_MESSAGE);

    // A rejected request frees the slot again.
    const row = await latestRequestRow(root.provider.id);
    const encodedId = hashIdUtil.hashIdEncode(row.id);
    const rejected = await request(app)
      .post(`/api/provider-type-requests/admin/${encodedId}/reject`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ rejectionReason: "Documents illegible" });
    assert.equal(rejected.status, 200);

    const third = await submitAs(root.token);
    assert.equal(third.status, 201);
  });

  it("maps a concurrent double-submit race to the coded 409, not a raw 422", async () => {
    const root = await createProvider({ email: "root-race@e2e.test" });
    stubUploadReturning([9300, 9301]);

    // Two in-flight submits for the same provider: exactly one may win,
    // whichever interleaving the database allows.
    const [a, b] = await Promise.all([
      submitAs(root.token),
      submitAs(root.token, submitBody({ notes: "concurrent twin" })),
    ]);
    const statuses = [a.status, b.status].sort();
    assert.deepEqual(
      statuses,
      [201, 409],
      `statuses were ${a.status}/${b.status}`,
    );
    const loser = a.status === 409 ? a : b;
    assert.equal(loser.body.code, "TYPE_REQUEST_PENDING");
    assert.equal(loser.body.message, PENDING_MESSAGE);
    const rows = await db.ProviderTypeRequest.findAll({
      where: { providerId: root.provider.id, status: "pending" },
    });
    assert.equal(rows.length, 1, "exactly one pending row may exist");
  });

  it("maps the unique-index race loser deterministically (check bypassed)", async () => {
    const root = await createProvider({
      email: "root-race-deterministic@e2e.test",
    });
    stubUploadReturning([9400]);

    // A pending row already exists (created directly, as a racing winner
    // would have committed it), but the check-then-act lookup is stubbed to
    // miss it — simulating two requests that both passed the check before
    // either created. The partial unique index must catch the loser and the
    // service must map it to the coded 409 instead of a raw 422.
    await db.ProviderTypeRequest.create({
      providerId: root.provider.id,
      requestedType: "company",
      status: "pending",
      legalName: "Racing GmbH",
      legalAddress: "Teststrasse 1, 10115 Berlin",
      documents: [],
    });
    sinon.stub(db.ProviderTypeRequest, "findOne").resolves(null);

    const res = await submitAs(root.token);
    assert.equal(res.status, 409, JSON.stringify(res.body));
    assert.equal(res.body.code, "TYPE_REQUEST_PENDING");
    assert.equal(res.body.message, PENDING_MESSAGE);
  });

  it("approves a request and applies the type change to the provider", async () => {
    const root = await createProvider({ email: "root-approve@e2e.test" });
    const admin = await createAdmin({ email: "admin-approve@e2e.test" });
    stubUploadReturning([9500]);

    const created = await submitAs(root.token);
    assert.equal(created.status, 201);
    const row = await latestRequestRow(root.provider.id);
    const encodedId = hashIdUtil.hashIdEncode(row.id);

    // Admin list shows the pending request.
    const list = await request(app)
      .get("/api/provider-type-requests/admin/list")
      .set("Authorization", `Bearer ${admin.token}`);
    assert.equal(list.status, 200);
    assert.equal(list.body.data.length, 1);
    assert.equal(list.body.data[0].status, "pending");

    const approved = await request(app)
      .post(`/api/provider-type-requests/admin/${encodedId}/approve`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({});
    assert.equal(approved.status, 200, JSON.stringify(approved.body));
    assert.equal(approved.body.data.status, "approved");

    // Approval side effects on service_providers.
    await root.provider.reload();
    assert.equal(root.provider.type, "company");
    assert.equal(root.provider.legalName, "Type Test GmbH");
    assert.equal(root.provider.registrationNumber, "HRB 12345");
    assert.equal(root.provider.vatId, "DE123456789");
    assert.equal(root.provider.legalAddress, "Teststrasse 1, 10115 Berlin");
    await row.reload();
    assert.equal(row.status, "approved");
    assert.equal(row.reviewedBy, admin.user.id);
    assert.ok(row.reviewedAt);

    // Reviewing twice is refused.
    const again = await request(app)
      .post(`/api/provider-type-requests/admin/${encodedId}/approve`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({});
    assert.equal(again.status, 409);

    // Unknown ids answer 404.
    const missing = await request(app)
      .post(
        `/api/provider-type-requests/admin/${hashIdUtil.hashIdEncode(999999)}/approve`,
      )
      .set("Authorization", `Bearer ${admin.token}`)
      .send({});
    assert.equal(missing.status, 404);
  });

  it("refuses to approve a stale request when the provider type already changed", async () => {
    const root = await createProvider({ email: "root-stale@e2e.test" });
    const admin = await createAdmin({ email: "admin-stale@e2e.test" });
    stubUploadReturning([9600]);

    const created = await submitAs(root.token);
    assert.equal(created.status, 201);
    const row = await latestRequestRow(root.provider.id);

    // The provider type changed through another path while the request was
    // pending; approval must not silently overwrite it.
    await root.provider.update({ type: "company" });
    const encodedId = hashIdUtil.hashIdEncode(row.id);
    const stale = await request(app)
      .post(`/api/provider-type-requests/admin/${encodedId}/approve`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({});
    assert.equal(stale.status, 409);
    await row.reload();
    assert.equal(row.status, "pending", "stale request stays pending");
  });

  it("rejects with a reason and leaves the provider type untouched", async () => {
    const root = await createProvider({ email: "root-reject@e2e.test" });
    const admin = await createAdmin({ email: "admin-reject@e2e.test" });
    stubUploadReturning([9700]);

    const created = await submitAs(root.token);
    assert.equal(created.status, 201);
    const row = await latestRequestRow(root.provider.id);
    const encodedId = hashIdUtil.hashIdEncode(row.id);

    const rejected = await request(app)
      .post(`/api/provider-type-requests/admin/${encodedId}/reject`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ rejectionReason: "Trade register extract too old" });
    assert.equal(rejected.status, 200);
    assert.equal(rejected.body.data.status, "rejected");
    assert.equal(
      rejected.body.data.rejectionReason,
      "Trade register extract too old",
    );

    await root.provider.reload();
    assert.equal(root.provider.type, "freelancer", "rejection changes nothing");
    await row.reload();
    assert.equal(row.reviewedBy, admin.user.id);

    // Re-reviewing a rejected request is refused.
    const again = await request(app)
      .post(`/api/provider-type-requests/admin/${encodedId}/reject`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ rejectionReason: "again" });
    assert.equal(again.status, 409);
  });

  it("streams documents only to the owning provider or an admin (IDOR guard)", async () => {
    const owner = await createProvider({ email: "root-doc@e2e.test" });
    const stranger = await createProvider({ email: "root-stranger@e2e.test" });
    const rep = await createProvider({
      email: "rep-doc@e2e.test",
      role: "service_provider_rep",
      providerId: owner.provider.id,
    });
    const admin = await createAdmin({ email: "admin-doc@e2e.test" });

    // The asset row the download lookup expects, created before the submit so
    // the stubbed uploader can return its id.
    const asset = await db.Asset.create({
      name: crypto.randomUUID(),
      mediaType: "document",
      userId: owner.user.id,
      key: "providerTypeRequestDocument",
      url: "documents/type-request/registration.pdf",
      confirmed: true,
      size: PDF_BUFFER.length,
      thumb: false,
    });
    stubUploadReturning([asset.id]);

    const created = await submitAs(owner.token);
    assert.equal(created.status, 201);
    const row = await latestRequestRow(owner.provider.id);
    assert.equal(row.documents[0].assetId, asset.id);
    const encodedId = hashIdUtil.hashIdEncode(row.id);

    const s3Send = sinon.stub(s3, "send").callsFake(async () => ({
      Body: Readable.from([PDF_BUFFER]),
      ContentType: "application/pdf",
      ContentLength: PDF_BUFFER.length,
    }));

    const download = (token, id = encodedId, assetId = asset.id) =>
      request(app)
        .get(
          `/api/provider-type-requests/request/${id}/documents/${assetId}/download`,
        )
        .set("Authorization", `Bearer ${token}`);

    // Owning root, owning rep and admins may download.
    const ownerRes = await download(owner.token);
    assert.equal(ownerRes.status, 200);
    assert.equal(ownerRes.headers["content-type"], "application/pdf");
    const repRes = await download(rep.token);
    assert.equal(repRes.status, 200);
    const adminRes = await download(admin.token);
    assert.equal(adminRes.status, 200);
    assert.ok(s3Send.called);

    // A different provider is refused (IDOR guard).
    const strangerRes = await download(stranger.token);
    assert.equal(strangerRes.status, 403);

    // Unknown request and unknown document answer 404.
    const missingRequest = await download(
      owner.token,
      hashIdUtil.hashIdEncode(999999),
    );
    assert.equal(missingRequest.status, 404);
    const missingDoc = await download(owner.token, encodedId, 424242);
    assert.equal(missingDoc.status, 404);

    // The status endpoint shows the latest request to the organisation.
    const mine = await request(app)
      .get("/api/provider-type-requests/my-request")
      .set("Authorization", `Bearer ${owner.token}`);
    assert.equal(mine.status, 200);
    assert.equal(mine.body.data.status, "pending");
  });

  it("erases type request PII when the provider account is deleted", async () => {
    const root = await createProvider({ email: "root-erasure@e2e.test" });
    stubUploadReturning([9800]);

    const created = await submitAs(root.token);
    assert.equal(created.status, 201);
    const row = await latestRequestRow(root.provider.id);
    assert.equal(row.legalName, "Type Test GmbH");
    assert.equal(row.registrationNumber, "HRB 12345");

    // S3 cleanup is stubbed; the erasure itself must neutralise the request
    // row's legal identifiers along with the organisation profile.
    sinon.stub(s3, "send").callsFake(async () => ({}));
    const counts = await anonymizeAccount(root.user.id);
    assert.ok(
      counts.providerTypeRequests >= 1,
      `expected >=1 anonymized type request, got ${counts.providerTypeRequests}`,
    );

    await row.reload();
    assert.equal(row.legalName, "Deleted provider");
    assert.equal(row.legalAddress, "Deleted");
    assert.equal(row.registrationNumber, null);
    assert.equal(row.vatId, null);
    assert.equal(row.notes, null);
    assert.equal(row.rejectionReason, null);
    assert.deepEqual(row.documents, []);
  });
});
