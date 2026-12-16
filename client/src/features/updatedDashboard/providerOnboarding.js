export const ONBOARDING_TASKS = [
  "email",
  "profile",
  "identity",
  "category",
  "service",
];
export const TASK_STATUSES = [
  "done",
  "todo",
  "waiting",
  "action_needed",
  "locked",
];
export const OPTIONAL_TASKS = ["payout", "security", "team"];

export const ONBOARDING_DISMISSED_KEY = (providerId) =>
  `ga:provider-onboarding-dismissed:v1:${providerId}`;

const VERIFICATION_ACTION_STATUSES = new Set(["adminRequest", "rejected"]);

function requestTimestamp(request) {
  const value = request?.updatedAt || request?.createdAt;
  const time = value ? new Date(value).getTime() : 0;
  return Number.isNaN(time) ? 0 : time;
}

export function normalizeVerificationRequests(value) {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (Array.isArray(value?.data)) return value.data.filter(Boolean);
  return [];
}

function byRecency(a, b) {
  return requestTimestamp(b) - requestTimestamp(a);
}

export function latestIdentityRequest(verificationRequests = []) {
  const requests = normalizeVerificationRequests(verificationRequests);
  return (
    requests
      .filter((request) => request.type === "identity")
      .sort(byRecency)[0] || null
  );
}

export function latestCategoryRequests(verificationRequests = []) {
  const requests = normalizeVerificationRequests(verificationRequests);
  const sorted = requests
    .filter((request) => request.type === "category")
    .sort(byRecency);
  const latest = new Map();
  sorted.forEach((request) => {
    const key = `${request.relatedId ?? ""}::${request.credentialKey ?? ""}`;
    if (!latest.has(key)) latest.set(key, request);
  });
  return [...latest.values()];
}

export function summarizeCategoryRequests(verificationRequests = []) {
  const requests = normalizeVerificationRequests(verificationRequests);
  const categoryRequests = requests.filter(
    (request) => request.type === "category",
  );
  const approved = categoryRequests.filter(
    (request) => request.status === "approved",
  );
  const latest = latestCategoryRequests(requests);
  const pending = latest.filter((request) => request.status === "pending");
  const actionNeeded = latest.filter((request) =>
    VERIFICATION_ACTION_STATUSES.has(request.status),
  );
  const noteRequest = actionNeeded[0] || null;

  let state = "none";
  if (approved.length > 0 || latest.some((r) => r.status === "approved")) {
    state = "approved";
  } else if (pending.length > 0 && actionNeeded.length > 0) {
    state = "mixed";
  } else if (pending.length > 0) {
    state = "pending";
  } else if (actionNeeded.length > 0) {
    state = "action_needed";
  }

  return {
    requests: categoryRequests,
    latest,
    approved,
    pending,
    actionNeeded,
    noteRequest,
    note: noteRequest?.adminNote || "",
    actionStatus: noteRequest?.status || null,
    state,
  };
}

export function deriveProviderEligibility({
  provider,
  verificationRequests = [],
} = {}) {
  const requests = normalizeVerificationRequests(verificationRequests);
  const latestIdentity = latestIdentityRequest(requests);
  const identityApproved =
    latestIdentity?.status === "approved" || Boolean(provider?.isVerified);
  const categorySummary = summarizeCategoryRequests(requests);
  const approvedCategories = categorySummary.approved;
  const canCreateService =
    identityApproved && approvedCategories.length > 0;

  let serviceBlockReason = null;
  if (!canCreateService) {
    serviceBlockReason = identityApproved ? "category" : "identity";
  }

  return {
    latestIdentity,
    identityApproved,
    approvedCategories,
    categorySummary,
    categoryState: categorySummary.state,
    canCreateService,
    serviceBlockReason,
  };
}

function textPresent(value) {
  return typeof value === "string" ? value.trim().length > 0 : Boolean(value);
}

function aboutIsValid(about) {
  const length = String(about || "").trim().length;
  return length >= 10 && length <= 600;
}

function serviceCounts(services) {
  const rows = Array.isArray(services?.data)
    ? services.data
    : Array.isArray(services)
      ? services
      : [];
  const counts = services?.counts || {};
  const count = (key, fallback) => {
    const value = counts[key];
    return value === undefined || value === null
      ? fallback
      : Number(value) || 0;
  };
  return {
    rows,
    approved: count(
      "approved",
      rows.filter((service) => service.status === "approved").length,
    ),
    paused: count(
      "paused",
      rows.filter((service) => service.isPaused).length,
    ),
    pending: count(
      "pending",
      rows.filter((service) => service.status === "pending").length,
    ),
    draft: count(
      "draft",
      rows.filter((service) => service.status === "draft").length,
    ),
    rejected: count(
      "rejected",
      rows.filter((service) => service.status === "rejected").length,
    ),
  };
}

function buildEmailTask(profile) {
  const done = profile?.isVerified === true;
  return {
    key: "email",
    status: done ? "done" : "todo",
    done,
    titleKey: "provider.onboarding.email.title",
    whyKey: "provider.onboarding.email.why",
    cta: {
      labelKey: "provider.onboarding.email.cta",
      action: "resendEmail",
    },
  };
}

function buildProfileTask(provider) {
  const done =
    textPresent(provider?.image) && aboutIsValid(provider?.about);
  return {
    key: "profile",
    status: done ? "done" : "todo",
    done,
    titleKey: "provider.onboarding.profile.title",
    whyKey: "provider.onboarding.profile.why",
    cta: {
      labelKey: "provider.onboarding.profile.cta",
      to: "/dashboard/profile?edit=1",
    },
  };
}

function buildIdentityTask({ providerType, eligibility }) {
  const { latestIdentity, identityApproved } = eligibility;
  const whyKey =
    providerType === "company"
      ? "provider.onboarding.identity.whyCompany"
      : "provider.onboarding.identity.whyFreelancer";
  const base = {
    key: "identity",
    titleKey: "provider.onboarding.identity.title",
    whyKey,
    cta: {
      labelKey: "provider.onboarding.identity.cta",
      to: "/dashboard/verification",
    },
  };

  if (identityApproved) {
    return {
      ...base,
      status: "done",
      done: true,
      stateKey: "identity.done",
      detailKey: "provider.onboarding.identity.done",
    };
  }
  if (!latestIdentity) {
    return { ...base, status: "todo", done: false };
  }
  if (latestIdentity.status === "pending") {
    return {
      ...base,
      status: "waiting",
      done: false,
      stateKey: "identity.waiting",
      detailKey: "provider.onboarding.identity.waiting",
    };
  }
  if (VERIFICATION_ACTION_STATUSES.has(latestIdentity.status)) {
    return {
      ...base,
      status: "action_needed",
      done: false,
      stateKey:
        latestIdentity.status === "rejected"
          ? "identity.rejected"
          : "identity.actionRequested",
      detailKey:
        latestIdentity.status === "rejected"
          ? "provider.onboarding.identity.rejected"
          : "provider.onboarding.identity.actionRequested",
      note: latestIdentity.adminNote || "",
    };
  }
  return { ...base, status: "todo", done: false };
}

function buildCategoryTask({ eligibility }) {
  const { identityApproved, categorySummary } = eligibility;
  const { latest, pending, actionNeeded, approved, state } = categorySummary;
  const base = {
    key: "category",
    titleKey: "provider.onboarding.category.title",
    whyKey: "provider.onboarding.category.why",
    cta: {
      labelKey: "provider.onboarding.category.cta",
      to: "/dashboard/verification",
    },
  };

  const anyApproved =
    approved.length > 0 || latest.some((request) => request.status === "approved");
  if (anyApproved) {
    return {
      ...base,
      status: "done",
      done: true,
      stateKey: "category.done",
      detailKey: "provider.onboarding.category.done",
    };
  }
  if (state === "pending" || state === "mixed" || pending.length > 0) {
    return {
      ...base,
      status: "waiting",
      done: false,
      stateKey: "category.waiting",
      detailKey: identityApproved
        ? "provider.onboarding.category.waiting"
        : "provider.onboarding.category.waitingIdentity",
    };
  }
  if (actionNeeded.length > 0) {
    const flagged = actionNeeded[0];
    const rejected = flagged?.status === "rejected";
    return {
      ...base,
      status: "action_needed",
      done: false,
      stateKey: rejected ? "category.rejected" : "category.actionRequested",
      detailKey: rejected
        ? "provider.onboarding.category.rejected"
        : "provider.onboarding.category.actionRequested",
      note: flagged?.adminNote || "",
    };
  }
  return { ...base, status: "todo", done: false };
}

function buildServiceTask({
  services,
  servicesLoaded,
  canCreateService,
}) {
  const base = {
    key: "service",
    titleKey: "provider.onboarding.service.title",
    whyKey: "provider.onboarding.service.why",
  };
  if (!servicesLoaded) {
    return {
      ...base,
      status: "locked",
      done: false,
      stateKey: "service.error",
      detailKey: "provider.onboarding.service.error",
      error: true,
      cta: {
        labelKey: "common.retry",
        action: "reloadServices",
      },
    };
  }

  const summary = serviceCounts(services);
  const live =
    summary.approved > 0 ||
    summary.paused > 0 ||
    summary.rows.some((service) => service.status === "approved");

  if (live) {
    return {
      ...base,
      status: "done",
      done: true,
      stateKey: "service.done",
      detailKey: "provider.onboarding.service.done",
    };
  }
  if (summary.pending > 0) {
    return {
      ...base,
      status: "waiting",
      done: false,
      stateKey: "service.waiting",
      detailKey: "provider.onboarding.service.waiting",
      cta: {
        labelKey: "provider.onboarding.viewStatus",
        to: "/dashboard/services",
      },
    };
  }
  const rejectedRow = summary.rows.find(
    (service) => service.status === "rejected",
  );
  if (summary.rejected > 0 || rejectedRow) {
    return {
      ...base,
      status: "action_needed",
      done: false,
      stateKey: "service.rejected",
      detailKey: "provider.onboarding.service.rejected",
      cta: {
        labelKey: "provider.onboarding.service.rejectedCta",
        to: "/dashboard/services",
      },
    };
  }
  const draftRow = summary.rows.find(
    (service) => service.status === "draft",
  );
  if (summary.draft > 0 || draftRow) {
    return {
      ...base,
      status: "todo",
      done: false,
      stateKey: "service.draft",
      cta: {
        labelKey: "provider.onboarding.service.draftCta",
        to: draftRow?.id
          ? `/dashboard/services/${draftRow.id}/edit`
          : "/dashboard/services",
      },
    };
  }
  if (canCreateService) {
    return {
      ...base,
      status: "todo",
      done: false,
      cta: {
        labelKey: "provider.onboarding.service.cta",
        to: "/dashboard/services/new",
      },
    };
  }
  return {
    ...base,
    status: "locked",
    done: false,
    stateKey: "service.locked",
    detailKey: "provider.onboarding.service.locked",
    cta: {
      labelKey: "provider.onboarding.blocked.openVerification",
      to: "/dashboard/verification",
    },
  };
}

function buildOptionalTasks({ owner, flags, settings, settingsLoaded }) {
  if (!owner) return [];
  const tasks = [];

  if (flags.canAccessFinance && settingsLoaded) {
    const holder = String(settings?.payoutMethod?.holder || "").trim();
    const iban = String(settings?.payoutMethod?.iban || "").trim();
    tasks.push({
      key: "payout",
      done: Boolean(holder && iban),
      titleKey: "provider.onboarding.payout.title",
      whyKey: "provider.onboarding.payout.why",
      cta: {
        labelKey: "provider.onboarding.payout.cta",
        to: "/dashboard/settings?section=billing",
      },
    });
  }
  if (settingsLoaded) {
    tasks.push({
      key: "security",
      done: settings?.twoFactorEnabled === true,
      titleKey: "provider.onboarding.security.title",
      whyKey: "provider.onboarding.security.why",
      cta: {
        labelKey: "provider.onboarding.security.cta",
        to: "/dashboard/settings",
      },
    });
  }
  if (flags.canInviteTeam) {
    tasks.push({
      key: "team",
      done: false,
      titleKey: "provider.onboarding.team.title",
      whyKey: "provider.onboarding.team.why",
      cta: {
        labelKey: "provider.onboarding.team.cta",
        to: "/dashboard/team",
      },
    });
  }
  return tasks;
}

function pickNextTask(tasks) {
  const byPriority = (status) => tasks.find((task) => task.status === status);
  return (
    byPriority("action_needed") ||
    byPriority("todo") ||
    byPriority("waiting") ||
    null
  );
}

export function buildProviderOnboardingState({
  profile,
  provider,
  verificationRequests = [],
  services,
  settings,
  servicesLoaded = true,
  settingsLoaded = true,
} = {}) {
  const requests = normalizeVerificationRequests(verificationRequests);
  const role = profile?.role;
  const owner = role === "service_provider_root";
  const providerRole = owner ? "owner" : "rep";
  const flags = profile?.providerAccess?.flags || {};
  const rawType =
    provider?.type ||
    profile?.providerAccess?.provider?.type ||
    "freelancer";
  const providerType = rawType === "freelancer" ? "freelancer" : "company";
  const providerId =
    profile?.relatedId ??
    provider?.id ??
    profile?.providerAccess?.provider?.id ??
    profile?.id ??
    null;

  const eligibility = deriveProviderEligibility({
    provider,
    verificationRequests: requests,
  });

  const tasks = [
    buildEmailTask(profile),
    buildProfileTask(provider),
    buildIdentityTask({ providerType, eligibility }),
    buildCategoryTask({ eligibility }),
    buildServiceTask({
      services,
      servicesLoaded,
      canCreateService: eligibility.canCreateService,
    }),
  ];

  const completed = tasks.filter((task) => task.done).length;
  const total = tasks.length;
  const isComplete = completed === total;
  const nextTask = isComplete ? null : pickNextTask(tasks);
  const hasActionable = tasks.some(
    (task) => task.status === "todo" || task.status === "action_needed",
  );
  const allWaiting =
    !isComplete &&
    !hasActionable &&
    tasks.some((task) => task.status === "waiting");

  const optionalTasks = buildOptionalTasks({
    owner,
    flags,
    settings,
    settingsLoaded,
  });

  return {
    applicable: owner,
    role: providerRole,
    providerType,
    providerId,
    email: profile?.email || "",
    tasks,
    optionalTasks,
    completed,
    total,
    isComplete,
    nextTask,
    allWaiting,
    identityApproved: eligibility.identityApproved,
    latestIdentity: eligibility.latestIdentity,
    categorySummary: eligibility.categorySummary,
    approvedCategories: eligibility.approvedCategories,
    canCreateService: eligibility.canCreateService,
    serviceBlockReason: eligibility.serviceBlockReason,
    categoryState: eligibility.categoryState,
    verificationRequests: requests,
  };
}

export function isOnboardingDismissed(providerId) {
  if (providerId === null || providerId === undefined) return false;
  try {
    if (typeof window === "undefined" || !window.localStorage) return false;
    return window.localStorage.getItem(ONBOARDING_DISMISSED_KEY(providerId)) === "1";
  } catch {
    return false;
  }
}

export function dismissOnboarding(providerId) {
  if (providerId === null || providerId === undefined) return;
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    window.localStorage.setItem(ONBOARDING_DISMISSED_KEY(providerId), "1");
  } catch {
    // Storage can be unavailable in private browsing; dismissal is best-effort.
  }
}
