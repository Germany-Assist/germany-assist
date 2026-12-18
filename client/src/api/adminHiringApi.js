import { api } from "./client";

/**
 * Admin hiring marketplace oversight API (ADR 0017). All endpoints are
 * admin/super_admin-gated server-side under /admin/hiring; the hire-note
 * endpoint is super_admin-only.
 */

export const getAdminHiringOverview = async () => {
  const res = await api.get("/admin/hiring/overview");
  return res.data; // { metrics, funnel, recentActivity }
};

export const getAdminHiringJobPosts = async (params = {}) => {
  const res = await api.get("/admin/hiring/job-posts", { params });
  return res.data; // { data: [...], meta }
};

export const getAdminHiringJobPost = async (id) => {
  const res = await api.get(`/admin/hiring/job-posts/${id}`);
  return res.data;
};

export const moderateAdminHiringJobPost = async (id, payload) => {
  const res = await api.put(`/admin/hiring/job-posts/${id}/moderate`, payload);
  return res.data;
};

export const searchAdminHiringCandidates = async (params = {}) => {
  const res = await api.get("/admin/hiring/candidates", { params });
  return res.data; // { data: [...], meta }
};

export const getAdminHiringCandidate = async (id) => {
  const res = await api.get(`/admin/hiring/candidates/${id}`);
  return res.data; // { candidate, introductions }
};

export const getAdminHiringIntroductions = async (params = {}) => {
  const res = await api.get("/admin/hiring/introductions", { params });
  return res.data; // { data: [...], meta, statusCounts }
};

export const getAdminHiringIntroduction = async (id) => {
  const res = await api.get(`/admin/hiring/introductions/${id}`);
  return res.data;
};

export const addAdminHiringIntroductionNote = async (id, note) => {
  const res = await api.post(`/admin/hiring/introductions/${id}/notes`, { note });
  return res.data;
};

export const getAdminHiringEmployerValueReport = async (employerId) => {
  const res = await api.get(`/admin/hiring/employers/${employerId}/value-report`);
  return res.data; // { employer, metrics }
};
