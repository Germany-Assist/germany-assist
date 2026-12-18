import base from "./base.js";
import publicMessages from "./public.js";
import authMessages from "./auth.js";
import clientMessages from "./client.js";
import providerMessages from "./provider.js";
import adminMessages from "./admin.js";
import serviceMessages from "./service.js";
import supportMessages from "./support.js";
import analyticsMessages from "./analytics.js";
import callMessages from "./calls.js";
import accountDeletionMessages from "./accountDeletion.js";
import affiliateMessages from "./affiliate.js";
import employerMessages from "./employer.js";
import adminSafetyMessages from "./adminSafety.js";

const messages = {
  ...publicMessages,
  ...authMessages,
  ...clientMessages,
  ...providerMessages,
  ...adminMessages,
  ...serviceMessages,
  ...supportMessages,
  ...analyticsMessages,
  ...callMessages,
  ...accountDeletionMessages,
  ...affiliateMessages,
  ...employerMessages,
  ...adminSafetyMessages,
};

export default { ...base, ...messages };
