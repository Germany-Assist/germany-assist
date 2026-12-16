import { test } from "node:test";
import assert from "node:assert/strict";

import { sanitizeServices } from "../../src/modules/service/service.mappers.js";
import hashIdUtil from "../../src/utils/hashId.util.js";

const baseService = (provider) => ({
  id: 7,
  title: "Anmeldung support",
  description: "Help registering your address",
  type: "oneTime",
  views: 3,
  rating: 4.5,
  totalReviews: 2,
  isPaused: false,
  deliveryMode: "online",
  createdAt: "2026-12-01T00:00:00.000Z",
  status: "approved",
  Subcategory: {
    id: 11,
    title: "Registration",
    label: "registration",
    Category: { id: 5, title: "Admin", label: "admin" },
  },
  ...(provider !== undefined ? { ServiceProvider: provider } : {}),
});

test("sanitizeServices exposes verified provider identity fields", async () => {
  const [service] = await sanitizeServices([
    baseService({
      id: 42,
      name: "Assist GmbH",
      isVerified: true,
      type: "company",
    }),
  ]);

  assert.equal(service.serviceProvider, "Assist GmbH");
  assert.equal(service.serviceProviderId, hashIdUtil.hashIdEncode(42));
  assert.notEqual(service.serviceProviderId, 42);
  assert.equal(typeof service.serviceProviderId, "string");
  assert.equal(service.serviceProviderVerified, true);
  assert.equal(service.serviceProviderType, "company");
});

test("sanitizeServices only marks provider verified for strict true", async () => {
  const [unverified] = await sanitizeServices([
    baseService({
      id: 43,
      name: "Solo Beratung",
      isVerified: false,
      type: "individual",
    }),
  ]);
  assert.equal(unverified.serviceProviderVerified, false);
  assert.equal(unverified.serviceProviderType, "individual");
  assert.equal(unverified.serviceProviderId, hashIdUtil.hashIdEncode(43));

  const [truthyString] = await sanitizeServices([
    baseService({
      id: 44,
      name: "String Verified",
      isVerified: "true",
      type: null,
    }),
  ]);
  assert.equal(truthyString.serviceProviderVerified, false);
  assert.equal(truthyString.serviceProviderType, null);
});

test("sanitizeServices tolerates missing provider fields and objects", async () => {
  const [missingProvider] = await sanitizeServices([baseService(undefined)]);
  assert.equal(missingProvider.serviceProvider, null);
  assert.equal(missingProvider.serviceProviderId, null);
  assert.equal(missingProvider.serviceProviderVerified, false);
  assert.equal(missingProvider.serviceProviderType, null);

  const [partialProvider] = await sanitizeServices([
    baseService({ name: "Legacy Name" }),
  ]);
  assert.equal(partialProvider.serviceProvider, "Legacy Name");
  assert.equal(partialProvider.serviceProviderId, null);
  assert.equal(partialProvider.serviceProviderVerified, false);
  assert.equal(partialProvider.serviceProviderType, null);
});
