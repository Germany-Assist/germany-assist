import { api } from "./client";
import {
  getProgress,
  saveProgress,
  resetProgress,
} from "./pathProgressApi";

const unwrap = (res) => res?.data?.data ?? res?.data ?? null;

const get = (path, params) =>
  api.get(`/analytics${path}`, { params }).then(unwrap);

export const getAnalyticsConfig = () => get("/config");

export const getOverview = (params) => get("/overview", params);
export const getTraffic = (params) => get("/traffic", params);
export const getGeography = (params) => get("/geography", params);
export const getRegistrations = (params) => get("/registrations", params);
export const getMarketplace = (params) => get("/marketplace", params);
export const getRevenue = (params) => get("/revenue", params);
export const getRetention = (params) => get("/retention", params);
export const getOperations = (params) => get("/operations", params);
export const getPaths = (params) => get("/paths", params);
export const getAlerts = () => get("/alerts");

// Re-exported from the authenticated path-sync client so there is one source
// of truth for the progress endpoints.
export const getPathProgress = getProgress;
export const savePathProgress = saveProgress;
export const resetPathProgress = resetProgress;

export const exportCsv = async (params) => {
  const res = await api.get("/analytics/export", {
    params,
    responseType: "blob",
  });
  return res.data;
};

const analyticsApi = {
  getAnalyticsConfig,
  getOverview,
  getTraffic,
  getGeography,
  getRegistrations,
  getMarketplace,
  getRevenue,
  getRetention,
  getOperations,
  getPaths,
  getAlerts,
  getPathProgress,
  savePathProgress,
  resetPathProgress,
  exportCsv,
};

export default analyticsApi;
