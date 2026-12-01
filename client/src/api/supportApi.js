import { api } from "./client";

/**
 * Sends a dashboard problem report to the Germany Assist support inbox.
 * The backend forwards it by email and sets the reporter as reply-to.
 */
export const submitSupportReport = async (payload) => {
  const res = await api.post("/reports", payload);
  return res.data;
};

export default { submitSupportReport };
