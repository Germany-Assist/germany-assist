import { api } from "./client";

/**
 * Trust & Safety admin API (ADR 0013). All endpoints are admin/super_admin
 * gated server-side under /admin/safety.
 */

export const getSafetySignals = async (params = {}) => {
  const res = await api.get("/admin/safety/signals", { params });
  return res.data; // { data: [...], meta }
};

export const getSafetyUnreadCount = async () => {
  const res = await api.get("/admin/safety/signals/unread-count");
  return res.data; // { count }
};

export const updateSafetySignalStatus = async (id, status) => {
  const res = await api.patch(`/admin/safety/signals/${id}/status`, { status });
  return res.data; // { data }
};

export const getSafetyRiskOverview = async () => {
  const res = await api.get("/admin/safety/risk/overview");
  return res.data; // { data }
};

export const getSafetyProviderRisk = async (providerId) => {
  const res = await api.get(`/admin/safety/risk/providers/${providerId}`);
  return res.data; // { data }
};

export const getSafetyRules = async () => {
  const res = await api.get("/admin/safety/rules");
  return res.data; // { data: [...] }
};

export const updateSafetyRule = async (ruleKey, payload) => {
  const res = await api.patch(`/admin/safety/rules/${ruleKey}`, payload);
  return res.data; // { data }
};
