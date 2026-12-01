import base from "./base.js";
import publicMessages from "./public.js";
import authMessages from "./auth.js";
import clientMessages from "./client.js";
import providerMessages from "./provider.js";
import adminMessages from "./admin.js";
import serviceMessages from "./service.js";
import supportMessages from "./support.js";

const messages = {
  ...publicMessages,
  ...authMessages,
  ...clientMessages,
  ...providerMessages,
  ...adminMessages,
  ...serviceMessages,
  ...supportMessages,
};

export default { ...base, ...messages };
