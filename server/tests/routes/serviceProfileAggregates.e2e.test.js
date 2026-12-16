import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

import { app } from "../../src/app.js";
import { initDatabase } from "../../src/database/migrateAndSeed.js";
import db from "../../src/database/index.js";
import { sequelize } from "../../src/configs/database.js";
import hashIdUtil from "../../src/utils/hashId.util.js";
import bcryptUtil from "../../src/utils/bcrypt.util.js";
import { recomputeServiceReviewAggregates } from "../../src/modules/service/service.services.js";
import reviewAggregateMigration from "../../src/database/migrations/versions/0013_recompute_service_review_aggregates.js";
import jwtUtils from "../../src/middlewares/jwt.middleware.js";

let counter = 0;
const nextEmail = (prefix) => `${prefix}-${Date.now()}-${(counter += 1)}@aggregates.test`;

async function createUser(firstName = "Reviewer", lastName = "User") {
  return db.User.create({
    firstName,
    lastName,
    email: nextEmail(firstName.toLowerCase()),
    password: bcryptUtil.hashPassword("Review@2026"),
    isVerified: true,
  });
}

async function createPublicService({ rating = 4.9, totalReviews = 6 } = {}) {
  const providerUser = await createUser("Owner", "Provider");
  const provider = await db.ServiceProvider.create({
    name: "Aggregate Provider",
    about: "A provider used by the aggregate truth tests.",
    description: "A provider used by the aggregate truth tests.",
    phoneNumber: "+4915112345678",
    email: nextEmail("provider"),
    type: "company",
    isVerified: true,
  });
  const subcategory = await db.Subcategory.findOne({ order: [["id", "ASC"]] });
  assert.ok(subcategory, "seeded subcategories are required");
  const service = await db.Service.create({
    title: `Aggregate Truth ${(counter += 1)}`,
    description: "A service used by the aggregate truth tests.",
    userId: providerUser.id,
    serviceProviderId: provider.id,
    subcategoryId: subcategory.id,
    type: "oneTime",
    status: "approved",
    deliveryMode: "online",
    rating,
    totalReviews,
  });
  return { service, provider, providerUser };
}

async function createReview(service, user, rating, body) {
  return db.Review.create({
    userId: user.id,
    serviceId: service.id,
    rating,
    body,
  });
}

beforeEach(async () => {
  await initDatabase(false);
});

after(async () => {
  await sequelize.close();
});

test("public profile returns 0/0 and empty reviews when columns are stale but no active reviews exist", async () => {
  const { service } = await createPublicService({
    rating: 4.9,
    totalReviews: 6,
  });
  assert.equal(service.rating, 4.9);
  assert.equal(service.totalReviews, 6);

  const res = await request(app).get(
    `/api/service/${hashIdUtil.hashIdEncode(service.id)}`,
  );
  assert.equal(res.status, 200);
  assert.equal(res.body.rating, 0);
  assert.equal(res.body.totalReviews, 0);
  assert.deepEqual(res.body.reviews, []);
});

test("public profile returns the real active review count, average and preview from the same active set", async () => {
  const { service } = await createPublicService({
    rating: 1,
    totalReviews: 99,
  });
  const ratings = [5, 4, 5, 3, 4];
  const firstNames = ["One", "Two", "Three", "Four", "Five"];
  const users = [];
  const bodies = [];
  for (let index = 0; index < ratings.length; index += 1) {
    const user = await createUser(`Reviewer${firstNames[index]}`, "Active");
    users.push(user);
    const body = `Active review body ${index}`;
    bodies.push(body);
    await createReview(service, user, ratings[index], body);
  }

  const res = await request(app).get(
    `/api/service/${hashIdUtil.hashIdEncode(service.id)}`,
  );
  assert.equal(res.status, 200);
  assert.equal(res.body.totalReviews, 5);
  assert.equal(res.body.rating, 4.2);
  assert.equal(res.body.reviews.length, 4, "preview keeps the 4-review limit");
  assert.ok(res.body.reviews.length <= res.body.totalReviews);

  const userIds = new Set(users.map((user) => user.id));
  for (const review of res.body.reviews) {
    assert.ok(bodies.includes(review.body));
    assert.ok(ratings.includes(review.rating));
    assert.equal(typeof review.user.id, "string");
    const decodedUserId = hashIdUtil.hashIdDecode(review.user.id);
    assert.notEqual(review.user.id, String(decodedUserId));
    assert.ok(userIds.has(decodedUserId));
    const reviewer = users.find((user) => user.id === decodedUserId);
    assert.equal(review.user.name, `${reviewer.firstName} ${reviewer.lastName}`);
  }
});

test("soft-deleted reviews are excluded from count, average and preview", async () => {
  const { service } = await createPublicService({
    rating: 4.9,
    totalReviews: 6,
  });
  const userA = await createUser("ActiveA", "Reviewer");
  const userB = await createUser("ActiveB", "Reviewer");
  const userC = await createUser("Deleted", "Reviewer");
  await createReview(service, userA, 5, "Active review five");
  await createReview(service, userB, 4, "Active review four");
  const deleted = await createReview(
    service,
    userC,
    1,
    "Soft deleted review one",
  );
  await deleted.destroy();

  const res = await request(app).get(
    `/api/service/${hashIdUtil.hashIdEncode(service.id)}`,
  );
  assert.equal(res.status, 200);
  assert.equal(res.body.totalReviews, 2);
  assert.equal(res.body.rating, 4.5);
  assert.equal(res.body.reviews.length, 2);
  const previewBodies = res.body.reviews.map((review) => review.body);
  assert.deepEqual(
    previewBodies.sort(),
    ["Active review five", "Active review four"].sort(),
  );
  assert.equal(previewBodies.includes("Soft deleted review one"), false);
});

test("recomputeServiceReviewAggregates derives columns from active reviews and resets empty services to 0/0", async () => {
  const { service: emptyService } = await createPublicService({
    rating: 4.9,
    totalReviews: 6,
  });
  const { service: reviewedService } = await createPublicService({
    rating: 1,
    totalReviews: 99,
  });
  const userA = await createUser("RecomputeA", "Reviewer");
  const userB = await createUser("RecomputeB", "Reviewer");
  const userC = await createUser("RecomputeC", "Reviewer");
  await createReview(reviewedService, userA, 5, "Recompute review five");
  await createReview(reviewedService, userB, 3, "Recompute review three");
  const deleted = await createReview(
    reviewedService,
    userC,
    1,
    "Recompute review deleted",
  );
  await deleted.destroy();

  const updated = await recomputeServiceReviewAggregates([
    emptyService.id,
    reviewedService.id,
  ]);
  const byId = new Map(updated.map((row) => [row.serviceId, row]));
  assert.deepEqual(byId.get(emptyService.id), {
    serviceId: emptyService.id,
    rating: 0,
    totalReviews: 0,
  });
  assert.deepEqual(byId.get(reviewedService.id), {
    serviceId: reviewedService.id,
    rating: 4,
    totalReviews: 2,
  });

  const reloadedEmpty = await db.Service.findByPk(emptyService.id);
  const reloadedReviewed = await db.Service.findByPk(reviewedService.id);
  assert.equal(reloadedEmpty.rating, 0);
  assert.equal(reloadedEmpty.totalReviews, 0);
  assert.equal(reloadedReviewed.rating, 4);
  assert.equal(reloadedReviewed.totalReviews, 2);

  // Idempotent re-run keeps the same values.
  await recomputeServiceReviewAggregates([
    emptyService.id,
    reviewedService.id,
  ]);
  const again = await db.Service.findByPk(reviewedService.id);
  assert.equal(again.rating, 4);
  assert.equal(again.totalReviews, 2);
});

test("0013 migration recomputes all service aggregates from active reviews and is idempotent", async () => {
  const { service: reviewedService } = await createPublicService({
    rating: 1,
    totalReviews: 99,
  });
  const { service: emptyService } = await createPublicService({
    rating: 4.9,
    totalReviews: 6,
  });
  const { service: deletedOnlyService } = await createPublicService({
    rating: 4.8,
    totalReviews: 3,
  });
  const userA = await createUser("MigrationA", "Reviewer");
  const userB = await createUser("MigrationB", "Reviewer");
  const userC = await createUser("MigrationC", "Reviewer");
  await createReview(reviewedService, userA, 5, "Migration review five");
  await createReview(reviewedService, userB, 4, "Migration review four");
  const deletedActive = await createReview(
    reviewedService,
    userC,
    1,
    "Migration review hidden",
  );
  await deletedActive.destroy();
  const deletedOnly = await createReview(
    deletedOnlyService,
    userA,
    1,
    "Migration only deleted",
  );
  await deletedOnly.destroy();

  await reviewAggregateMigration.up({ sequelize });
  await reviewAggregateMigration.up({ sequelize });

  const reviewed = await db.Service.findByPk(reviewedService.id);
  const empty = await db.Service.findByPk(emptyService.id);
  const deletedOnlyRow = await db.Service.findByPk(deletedOnlyService.id);
  assert.equal(reviewed.rating, 4.5);
  assert.equal(reviewed.totalReviews, 2);
  assert.equal(empty.rating, 0);
  assert.equal(empty.totalReviews, 0);
  assert.equal(deletedOnlyRow.rating, 0);
  assert.equal(deletedOnlyRow.totalReviews, 0);
});


test("review create and update recompute service aggregates from active rows", async () => {
  const { service, provider } = await createPublicService({
    rating: 1.2,
    totalReviews: 9,
  });
  const clientUser = await createUser("WritePath", "Client");
  await db.UserRole.create({
    userId: clientUser.id,
    role: "client",
    relatedType: "client",
    relatedId: null,
  });
  const token = jwtUtils.generateAccessToken({
    id: clientUser.id,
    UserRole: { role: "client", relatedType: "client", relatedId: null },
  });
  await db.Order.create({
    userId: clientUser.id,
    serviceId: service.id,
    serviceProviderId: provider.id,
    relatedId: 1,
    relatedType: "oneTime",
    amount: 2500,
    currency: "eur",
    status: "completed",
    stripePaymentIntentId: `pi_WritePath_${Date.now()}`,
  });
  const encodedId = hashIdUtil.hashIdEncode(service.id);

  const created = await request(app)
    .post("/api/review")
    .set("Authorization", `Bearer ${token}`)
    .send({ id: encodedId, rating: 4, body: "Clear and helpful review." });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  await service.reload();
  assert.equal(service.rating, 4);
  assert.equal(service.totalReviews, 1);

  const updated = await request(app)
    .put("/api/review")
    .set("Authorization", `Bearer ${token}`)
    .send({ id: encodedId, rating: 2, body: "Updated review body." });
  assert.equal(updated.status, 200, JSON.stringify(updated.body));
  await service.reload();
  assert.equal(service.rating, 2);
  assert.equal(service.totalReviews, 1);
});
