import { api } from "./client";

export const getProviderTeam = async (params = {}) => {
  const res = await api.get("/team", { params });
  return res.data;
};

export const sendTeamInvite = async ({ email, accessLevel }) => {
  const res = await api.post("/team/invites", { email, accessLevel });
  return res.data;
};

export const resendTeamInvite = async (id) => {
  const res = await api.post(`/team/invites/${id}/resend`);
  return res.data;
};

export const regenerateTeamInvite = async (id) => {
  const res = await api.post(`/team/invites/${id}/regenerate`);
  return res.data;
};

export const revokeTeamInvite = async (id) => {
  const res = await api.delete(`/team/invites/${id}`);
  return res.data;
};

export const updateTeamMemberAccess = async (id, accessLevel) => {
  const res = await api.patch(`/team/members/${id}/access`, { accessLevel });
  return res.data;
};

export const removeTeamMember = async (id) => {
  const res = await api.delete(`/team/members/${id}`);
  return res.data;
};

export const getTeamJoinInvite = async (token) => {
  const res = await api.get(`/team/join/${token}`);
  return res.data;
};

export const registerTeamJoin = async (token, payload) => {
  const res = await api.post(`/team/join/${token}/register`, payload);
  return res.data;
};

export const acceptTeamInvite = async (token) => {
  const res = await api.post("/team/accept", { token });
  return res.data;
};
