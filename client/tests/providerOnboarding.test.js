import test from "node:test";
import assert from "node:assert/strict";

import {
  buildProviderOnboardingState,
  dismissOnboarding,
  isOnboardingDismissed,
  ONBOARDING_DISMISSED_KEY,
  ONBOARDING_TASKS,
  TASK_STATUSES,
  deriveProviderEligibility,
  summarizeCategoryRequests,
} from "../src/features/updatedDashboard/providerOnboarding.js";

const ownerProfile = (overrides = {}) => ({
  id: 7,
  firstName: "Pia",
  lastName: "Provider",
  email: "provider@example.com",
  role: "service_provider_root",
  relatedId: 7,
  isVerified: true,
  providerAccess: {
    provider: { id: 7, name: "Pia Provider", type: "freelancer", isVerified: false },
    role: "service_provider_root",
    flags: {
      isOwner: true,
      canInviteTeam: false,
      canAccessFinance: true,
    },
  },
  ...overrides,
});

const repProfile = () => ({
  ...ownerProfile(),
  id: 8,
  role: "service_provider_rep",
  email: "rep@example.com",
  providerAccess: {
    ...ownerProfile().providerAccess,
    role: "service_provider_rep",
    flags: { isOwner: false, canInviteTeam: false, canAccessFinance: false },
  },
});

const provider = (overrides = {}) => ({
  id: 7,
  type: "freelancer",
  image: "https://example.com/photo.jpg",
  about: "Experienced relocation specialist supporting newcomers in Germany.",
  isVerified: false,
  ...overrides,
});

const approvedTasks = () => ({
  profile: ownerProfile(),
  provider: provider({ isVerified: true }),
  verificationRequests: [
    { id: "id1", type: "identity", status: "approved", updatedAt: "2026-12-01T10:00:00Z" },
    {
      id: "cat1",
      type: "category",
      status: "approved",
      relatedId: "cat-1",
      credentialKey: "cred-1",
      updatedAt: "2026-12-02T10:00:00Z",
    },
  ],
  services: { data: [{ id: "s1", status: "approved" }], counts: { approved: 1, paused: 0, pending: 0, draft: 0, rejected: 0, all: 1 } },
  settings: { payoutMethod: { holder: "Pia", iban: "DE00" }, twoFactorEnabled: true },
});

test("fresh freelancer owner is not complete and starts with email when unverified", () => {
  const state = buildProviderOnboardingState({
    profile: ownerProfile({ isVerified: false }),
    provider: provider({ image: null, about: "" }),
    verificationRequests: [],
    services: { data: [], counts: { all: 0 } },
    settings: { payoutMethod: {}, twoFactorEnabled: false },
  });
  assert.equal(state.applicable, true);
  assert.equal(state.role, "owner");
  assert.equal(state.providerType, "freelancer");
  assert.deepEqual(state.tasks.map((task) => task.key), ONBOARDING_TASKS);
  assert.equal(state.total, 5);
  assert.equal(state.completed, 0);
  assert.equal(state.isComplete, false);
  assert.equal(state.tasks[0].status, "todo");
  assert.equal(state.nextTask.key, "email");
  assert.equal(state.tasks.find((t) => t.key === "identity").whyKey, "provider.onboarding.identity.whyFreelancer");
  assert.equal(state.tasks.find((t) => t.key === "service").status, "locked");
  assert.equal(state.optionalTasks.some((t) => t.key === "team"), false);
});

test("fresh verified freelancer next step is the public profile and company gets company copy", () => {
  const freelancer = buildProviderOnboardingState({
    profile: ownerProfile(),
    provider: provider({ image: null, about: "" }),
    verificationRequests: [],
    services: { data: [] },
    settings: null,
    settingsLoaded: false,
  });
  assert.equal(freelancer.nextTask.key, "profile");
  assert.equal(freelancer.tasks.find((t) => t.key === "identity").whyKey, "provider.onboarding.identity.whyFreelancer");

  const company = buildProviderOnboardingState({
    profile: ownerProfile({
      providerAccess: {
        ...ownerProfile().providerAccess,
        provider: { id: 7, type: "company", isVerified: false },
      },
    }),
    provider: provider({ type: "company", isVerified: false }),
    verificationRequests: [],
    services: { data: [] },
    settings: null,
    settingsLoaded: false,
  });
  assert.equal(company.providerType, "company");
  assert.equal(company.tasks.find((t) => t.key === "identity").whyKey, "provider.onboarding.identity.whyCompany");
  assert.equal(company.canCreateService, false);
  assert.equal(company.serviceBlockReason, "identity");
});

test("profile requires an image and a trimmed bio of 10 to 600 characters", () => {
  const photoOnly = buildProviderOnboardingState({
    ...approvedTasks(),
    provider: provider({ image: "photo.jpg", about: "   " }),
  });
  assert.equal(photoOnly.tasks.find((t) => t.key === "profile").status, "todo");

  const shortBio = buildProviderOnboardingState({
    ...approvedTasks(),
    provider: provider({ image: "photo.jpg", about: "   short   " }),
  });
  assert.equal(shortBio.tasks.find((t) => t.key === "profile").status, "todo");

  const boundary = buildProviderOnboardingState({
    ...approvedTasks(),
    provider: provider({ image: "photo.jpg", about: "  1234567890  " }),
  });
  assert.equal(boundary.tasks.find((t) => t.key === "profile").status, "done");

  const noImage = buildProviderOnboardingState({
    ...approvedTasks(),
    provider: provider({ image: null, about: "A valid long enough biography." }),
  });
  assert.equal(noImage.tasks.find((t) => t.key === "profile").status, "todo");
});

test("identity pending and action-needed states map literally and are never done", () => {
  const pending = buildProviderOnboardingState({
    ...approvedTasks(),
    profile: ownerProfile({ isVerified: false }),
    provider: provider({ image: null, about: "" }),
    verificationRequests: [
      { id: "id1", type: "identity", status: "pending", updatedAt: "2026-12-03T10:00:00Z" },
    ],
    services: { data: [] },
  });
  const identity = pending.tasks.find((t) => t.key === "identity");
  assert.equal(identity.status, "waiting");
  assert.equal(identity.done, false);
  assert.equal(pending.tasks.find((t) => t.key === "service").status, "locked");
  assert.equal(pending.nextTask.key, "email");
  assert.equal(pending.isComplete, false);

  const rejected = buildProviderOnboardingState({
    ...approvedTasks(),
    profile: ownerProfile({ isVerified: false }),
    provider: provider({ image: null, about: "" }),
    verificationRequests: [
      { id: "id1", type: "identity", status: "rejected", adminNote: "Photo is blurry", updatedAt: "2026-12-03T10:00:00Z" },
    ],
    services: { data: [] },
  });
  const rejectedIdentity = rejected.tasks.find((t) => t.key === "identity");
  assert.equal(rejectedIdentity.status, "action_needed");
  assert.equal(rejectedIdentity.note, "Photo is blurry");
  assert.equal(rejectedIdentity.detailKey, "provider.onboarding.identity.rejected");
  assert.equal(rejected.nextTask.key, "identity");
});

test("identity approved without category blocks service with category reason", () => {
  const state = buildProviderOnboardingState({
    ...approvedTasks(),
    verificationRequests: [
      { id: "id1", type: "identity", status: "approved", updatedAt: "2026-12-03T10:00:00Z" },
    ],
    services: { data: [], counts: { all: 0 } },
  });
  const identity = state.tasks.find((t) => t.key === "identity");
  const category = state.tasks.find((t) => t.key === "category");
  const service = state.tasks.find((t) => t.key === "service");
  assert.equal(identity.status, "done");
  assert.equal(category.status, "todo");
  assert.equal(service.status, "locked");
  assert.equal(state.canCreateService, false);
  assert.equal(state.serviceBlockReason, "category");
  assert.equal(state.nextTask.key, "category");
});

test("pending category waits and says review starts after identity approval when needed", () => {
  const state = buildProviderOnboardingState({
    profile: ownerProfile({ isVerified: false }),
    provider: provider({ image: null, about: "" }),
    verificationRequests: [
      { id: "id1", type: "identity", status: "pending", updatedAt: "2026-12-03T10:00:00Z" },
      {
        id: "cat1",
        type: "category",
        status: "pending",
        relatedId: "cat-1",
        credentialKey: "cred-1",
        updatedAt: "2026-12-03T11:00:00Z",
      },
    ],
    services: { data: [] },
  });
  const category = state.tasks.find((t) => t.key === "category");
  assert.equal(category.status, "waiting");
  assert.equal(category.detailKey, "provider.onboarding.category.waitingIdentity");
  assert.equal(state.nextTask.key, "email");
  assert.equal(state.allWaiting, false);

  const allWaiting = buildProviderOnboardingState({
    profile: ownerProfile(),
    provider: provider({ image: null, about: "" }),
    verificationRequests: [
      { id: "id1", type: "identity", status: "pending", updatedAt: "2026-12-03T10:00:00Z" },
      {
        id: "cat1",
        type: "category",
        status: "pending",
        relatedId: "cat-1",
        credentialKey: "cred-1",
        updatedAt: "2026-12-03T11:00:00Z",
      },
    ],
    services: { data: [] },
  });
  assert.equal(allWaiting.allWaiting, false);
  assert.equal(allWaiting.nextTask.key, "profile");

  const waitingOwner = buildProviderOnboardingState({
    profile: ownerProfile(),
    provider: provider(),
    verificationRequests: [
      { id: "id1", type: "identity", status: "pending", updatedAt: "2026-12-03T10:00:00Z" },
      {
        id: "cat1",
        type: "category",
        status: "pending",
        relatedId: "cat-1",
        credentialKey: "cred-1",
        updatedAt: "2026-12-03T11:00:00Z",
      },
    ],
    services: { data: [] },
  });
  assert.equal(waitingOwner.nextTask.key, "identity");
  assert.equal(waitingOwner.nextTask.status, "waiting");
  assert.equal(waitingOwner.allWaiting, true);
});

test("category approved unlocks service creation and draft/pending/rejected/approved service states", () => {
  const base = {
    ...approvedTasks(),
    provider: provider({ image: null, about: "" }),
    verificationRequests: [
      { id: "id1", type: "identity", status: "approved", updatedAt: "2026-12-03T10:00:00Z" },
      {
        id: "cat1",
        type: "category",
        status: "approved",
        relatedId: "cat-1",
        credentialKey: "cred-1",
        updatedAt: "2026-12-04T10:00:00Z",
      },
    ],
  };

  const draft = buildProviderOnboardingState({
    ...base,
    services: { data: [{ id: "d1", status: "draft" }], counts: { approved: 0, pending: 0, draft: 1, rejected: 0, all: 1 } },
  });
  assert.equal(draft.canCreateService, true);
  assert.equal(draft.serviceBlockReason, null);
  assert.equal(draft.tasks.find((t) => t.key === "service").status, "todo");
  assert.equal(draft.tasks.find((t) => t.key === "service").cta.to, "/dashboard/services/d1/edit");

  const pending = buildProviderOnboardingState({
    ...base,
    services: { data: [{ id: "p1", status: "pending" }], counts: { approved: 0, pending: 1, draft: 0, rejected: 0, all: 1 } },
  });
  assert.equal(pending.tasks.find((t) => t.key === "service").status, "waiting");

  const rejected = buildProviderOnboardingState({
    ...base,
    services: { data: [{ id: "r1", status: "rejected" }], counts: { approved: 0, pending: 0, draft: 0, rejected: 1, all: 1 } },
  });
  assert.equal(rejected.tasks.find((t) => t.key === "service").status, "action_needed");

  const paused = buildProviderOnboardingState({
    ...base,
    services: { data: [{ id: "s1", status: "approved", isPaused: true }], counts: { approved: 0, paused: 1, pending: 0, draft: 0, rejected: 0, all: 1 } },
  });
  assert.equal(paused.tasks.find((t) => t.key === "service").status, "done");
});

test("complete owner has isComplete true, nextTask null and hides optional team for freelancers", () => {
  const state = buildProviderOnboardingState(approvedTasks());
  assert.equal(state.isComplete, true);
  assert.equal(state.completed, 5);
  assert.equal(state.nextTask, null);
  assert.equal(state.canCreateService, true);
  assert.deepEqual(
    state.optionalTasks.map((task) => task.key),
    ["payout", "security"],
  );
  assert.equal(state.optionalTasks.find((t) => t.key === "payout").done, true);
  assert.equal(state.optionalTasks.find((t) => t.key === "security").done, true);
});

test("reps never get the owner guide or optional tasks", () => {
  const state = buildProviderOnboardingState({
    ...approvedTasks(),
    profile: repProfile(),
  });
  assert.equal(state.applicable, false);
  assert.equal(state.role, "rep");
  assert.deepEqual(state.optionalTasks, []);
});

test("failed services fetch stays unknown instead of counting as done or todo", () => {
  const state = buildProviderOnboardingState({
    ...approvedTasks(),
    services: null,
    servicesLoaded: false,
  });
  const service = state.tasks.find((t) => t.key === "service");
  assert.equal(service.done, false);
  assert.equal(service.status, "locked");
  assert.equal(service.stateKey, "service.error");
  assert.equal(state.completed, 4);
  assert.equal(state.isComplete, false);
});

test("next task priority prefers action needed over todo and waiting", () => {
  const state = buildProviderOnboardingState({
    profile: ownerProfile({ isVerified: false }),
    provider: provider({ image: null, about: "" }),
    verificationRequests: [
      { id: "id1", type: "identity", status: "adminRequest", adminNote: "Upload clearer ID", updatedAt: "2026-12-03T10:00:00Z" },
    ],
    services: { data: [] },
  });
  assert.equal(state.nextTask.key, "identity");
  assert.equal(state.nextTask.status, "action_needed");
});

test("eligibility selectors and category summaries share the sequencing rules", () => {
  const eligibility = deriveProviderEligibility({
    provider: provider({ isVerified: false }),
    verificationRequests: [
      { id: "id1", type: "identity", status: "pending" },
      { id: "cat1", type: "category", status: "pending", relatedId: "1", credentialKey: "a" },
      { id: "cat2", type: "category", status: "approved", relatedId: "1", credentialKey: "b" },
    ],
  });
  assert.equal(eligibility.identityApproved, false);
  assert.equal(eligibility.approvedCategories.length, 1);
  assert.equal(eligibility.canCreateService, false);
  assert.equal(eligibility.serviceBlockReason, "identity");
  const summary = summarizeCategoryRequests([
    { id: "cat1", type: "category", status: "pending", relatedId: "1", credentialKey: "a", updatedAt: "2026-12-01T00:00:00Z" },
    { id: "cat2", type: "category", status: "adminRequest", relatedId: "1", credentialKey: "b", updatedAt: "2026-12-02T00:00:00Z" },
  ]);
  assert.equal(summary.state, "mixed");
  assert.equal(summary.noteRequest.status, "adminRequest");
  assert.ok(TASK_STATUSES.includes("done"));
});

test("dismissal helpers are namespaced per provider and survive storage failures", () => {
  const store = new Map();
  const originalWindow = globalThis.window;
  globalThis.window = {
    localStorage: {
      getItem: (key) => (store.has(key) ? store.get(key) : null),
      setItem: (key, value) => store.set(key, String(value)),
    },
  };
  assert.equal(isOnboardingDismissed(7), false);
  dismissOnboarding(7);
  assert.equal(isOnboardingDismissed(7), true);
  assert.equal(isOnboardingDismissed(8), false);
  assert.equal(store.get(ONBOARDING_DISMISSED_KEY(7)), "1");

  globalThis.window = {
    localStorage: {
      getItem: () => {
        throw new Error("storage unavailable");
      },
      setItem: () => {
        throw new Error("storage unavailable");
      },
    },
  };
  assert.equal(isOnboardingDismissed(7), false);
  assert.doesNotThrow(() => dismissOnboarding(7));
  globalThis.window = originalWindow;
});
