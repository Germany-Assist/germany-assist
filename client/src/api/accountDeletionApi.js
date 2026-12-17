import { api } from "./client";
import { getErrorMessage } from "./errorMessages";

/**
 * Account deletion requests and the financial precheck.
 *
 * Each helper returns the response body (`res.data`) inside the existing
 * API envelope, so callers can read `{ success, data }` directly.
 */
export const getAccountDeletionStatus = async () => {
  const res = await api.get("/user/account-deletion");
  return res.data;
};

export const getAccountDeletionPrecheck = async () => {
  const res = await api.get("/user/account-deletion/precheck");
  return res.data;
};

export const requestAccountDeletion = async (payload) => {
  const res = await api.post("/user/account-deletion", payload);
  return res.data;
};

export const cancelAccountDeletion = async (payload = {}) => {
  const res = await api.post("/user/account-deletion/cancel", payload);
  return res.data;
};

export const sendAccountDeletionReauthCode = async (payload = {}) => {
  const res = await api.post("/user/account-deletion/reauth-code", payload);
  return res.data;
};

export const requestFinalBalanceWithdrawal = async (amount) => {
  const res = await api.post("/payouts/provider/withdrawals", {
    amount,
    isFinalBalance: true,
  });
  return res.data;
};

export const getAccountDeletionErrorMessage = (
  error,
  fallback = "Something went wrong. Please try again.",
) => getErrorMessage(error, fallback);

export const getAccountDeletionBlockers = (error) => {
  const blockers = error?.response?.data?.blockers;
  return Array.isArray(blockers) ? blockers.filter(Boolean) : [];
};
