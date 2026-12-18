import { api } from "./client";

/* ------------------------- Public (no session) ------------------------- */

/** Validate an employer invite token for the invite-only signup page. */
export const validateEmployerInvite = async (token) => {
  const res = await api.get(`/employer-invites/${encodeURIComponent(token)}`, {
    skipAuthRefresh: true,
  });
  return res.data; // { valid, email, companyName, kind, expiresAt }
};

/** Exchange a pending invite for an employer account (creates a session). */
export const acceptEmployerInvite = async (token, payload) => {
  const res = await api.post(
    `/employer-invites/${encodeURIComponent(token)}/accept`,
    payload,
    { skipAuthRefresh: true },
  );
  return res.data; // { user } — no session at invite acceptance (ADR 0016); the invitee verifies email, then signs in
};

/* ------------------------- Employer portal ------------------------- */

export const getEmployerOverview = async () => {
  const res = await api.get("/employer/overview");
  return res.data;
};

export const getEmployerProfile = async () => {
  const res = await api.get("/employer/profile");
  return res.data;
};

export const updateEmployerProfile = async (payload) => {
  const res = await api.put("/employer/profile", payload);
  return res.data;
};

export const getEmployerJobPosts = async () => {
  const res = await api.get("/employer/job-posts");
  return res.data; // { data: [...] }
};

export const createEmployerJobPost = async (payload) => {
  const res = await api.post("/employer/job-posts", payload);
  return res.data;
};

export const getEmployerJobPost = async (id) => {
  const res = await api.get(`/employer/job-posts/${id}`);
  return res.data;
};

export const updateEmployerJobPost = async (id, payload) => {
  const res = await api.put(`/employer/job-posts/${id}`, payload);
  return res.data;
};

export const deleteEmployerJobPost = async (id) => {
  const res = await api.delete(`/employer/job-posts/${id}`);
  return res.data;
};

export const searchEmployerCandidates = async (params = {}) => {
  const res = await api.get("/employer/candidates", { params });
  return res.data; // { data: [...], meta }
};

export const getEmployerCandidate = async (id) => {
  const res = await api.get(`/employer/candidates/${id}`);
  return res.data;
};

export const getEmployerIntroductions = async (params = {}) => {
  const res = await api.get("/employer/introductions", { params });
  return res.data; // { data: [...], meta }
};

export const createEmployerIntroduction = async (payload) => {
  const res = await api.post("/employer/introductions", payload);
  return res.data;
};

export const updateEmployerIntroduction = async (id, payload) => {
  const res = await api.put(`/employer/introductions/${id}`, payload);
  return res.data;
};

export const getEmployerTeam = async () => {
  const res = await api.get("/employer/team");
  return res.data; // { data: [...] }
};

export const inviteEmployerTeamMember = async (payload) => {
  const res = await api.post("/employer/team/invite", payload);
  return res.data;
};

export const revokeEmployerTeamMember = async (userId) => {
  const res = await api.delete(`/employer/team/${userId}`);
  return res.data;
};

/* ------------------------- Admin invite management ------------------------- */

export const getAdminEmployerInvites = async () => {
  const res = await api.get("/admin/employer-invites");
  return res.data; // { data: [...] }
};

export const createAdminEmployerInvite = async (payload) => {
  const res = await api.post("/admin/employer-invites", payload);
  return res.data;
};

export const revokeAdminEmployerInvite = async (id) => {
  const res = await api.delete(`/admin/employer-invites/${id}`);
  return res.data;
};

export const resendAdminEmployerInvite = async (id) => {
  const res = await api.post(`/admin/employer-invites/${id}/resend`);
  return res.data;
};

/* ------------------------- Candidate side (client) ------------------------- */

export const setOpenToWork = async (openToWork) => {
  const res = await api.put("/client/profile/open-to-work", { openToWork });
  return res.data;
};

export const getOpportunityRequests = async () => {
  const res = await api.get("/client/opportunity-requests");
  return res.data; // { data: [...] }
};

export const acceptOpportunityRequest = async (id) => {
  const res = await api.post(`/client/opportunity-requests/${id}/accept`);
  return res.data;
};

export const declineOpportunityRequest = async (id) => {
  const res = await api.post(`/client/opportunity-requests/${id}/decline`);
  return res.data;
};
