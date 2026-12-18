import { api } from "./client";

/* ------------------------- Public (no session) ------------------------- */

/** Validate a referral code; the server sets the first-touch ga_ref cookie. */
export const validateReferralCode = async (code) => {
  const res = await api.get(`/affiliates/referral/${encodeURIComponent(code)}`, {
    skipAuthRefresh: true,
  });
  return res.data; // { valid: boolean }
};

/** Validate an affiliate invite code for the invite-only signup page. */
export const validateAffiliateInvite = async (code) => {
  const res = await api.get(`/affiliates/invite/${encodeURIComponent(code)}`, {
    skipAuthRefresh: true,
  });
  return res.data; // { valid, email, commissionRate }
};

/** Exchange a pending invite for an affiliate account. */
export const affiliateSignupRequest = async (payload) => {
  const res = await api.post("/auth/affiliate-signup", payload, {
    skipAuthRefresh: true,
  });
  return res.data; // { user, accessToken? } — accessToken only for Google signups (ADR 0016)
};

/* ------------------------- Affiliate portal ------------------------- */

export const getAffiliateOverview = async () => {
  const res = await api.get("/affiliates/portal/overview");
  return res.data;
};

export const getAffiliateCommissions = async (params = {}) => {
  const res = await api.get("/affiliates/portal/commissions", { params });
  return res.data;
};

export const getAffiliateReferrals = async (params = {}) => {
  const res = await api.get("/affiliates/portal/referrals", { params });
  return res.data;
};

export const getAffiliatePayouts = async () => {
  const res = await api.get("/affiliates/portal/payouts");
  return res.data;
};

export const updateAffiliatePayoutMethod = async (payload) => {
  const res = await api.put("/affiliates/portal/payout-method", payload);
  return res.data;
};

/* ------------------------- Admin oversight ------------------------- */

export const getAdminAffiliates = async (params = {}) => {
  const res = await api.get("/affiliates/admin/affiliates", { params });
  return res.data;
};

export const getAdminAffiliateDetail = async (id) => {
  const res = await api.get(`/affiliates/admin/affiliates/${id}`);
  return res.data;
};

export const setAdminAffiliateStatus = async (id, status) => {
  const res = await api.post(`/affiliates/admin/affiliates/${id}/status`, { status });
  return res.data;
};

export const getAdminAffiliateBatches = async (params = {}) => {
  const res = await api.get("/affiliates/admin/payout-batches", { params });
  return res.data;
};

export const markAdminAffiliateBatchPaid = async (id, payload) => {
  const res = await api.post(`/affiliates/admin/payout-batches/${id}/mark-paid`, payload);
  return res.data;
};

export const markAdminAffiliateBatchFailed = async (id, payload) => {
  const res = await api.post(`/affiliates/admin/payout-batches/${id}/mark-failed`, payload);
  return res.data;
};

export const getAdminAffiliateInvites = async () => {
  const res = await api.get("/affiliates/admin/invites");
  return res.data;
};

export const createAdminAffiliateInvite = async (payload) => {
  const res = await api.post("/affiliates/admin/invites", payload);
  return res.data;
};

export const revokeAdminAffiliateInvite = async (id) => {
  const res = await api.post(`/affiliates/admin/invites/${id}/revoke`);
  return res.data;
};
