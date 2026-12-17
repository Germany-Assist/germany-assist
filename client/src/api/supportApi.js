import { api } from "./client";

/**
 * Sends a dashboard problem report to the Germany Assist support team.
 * The backend persists it, returns a reference and notifies the team.
 */
export const submitSupportReport = async (payload) => {
  const res = await api.post("/reports", payload);
  return res.data;
};

/** Returns the signed-in reporter's own support reports (latest first). */
export const fetchMySupportReports = async () => {
  const res = await api.get("/reports/mine");
  return res.data;
};

/** Admin/super-admin: paginated list of support reports. */
export const fetchAdminSupportReports = async (params = {}) => {
  const res = await api.get("/reports/admin", { params });
  return res.data;
};

/** Admin/super-admin: a single support report with internal details. */
export const fetchAdminSupportReport = async (id) => {
  const res = await api.get(`/reports/admin/${encodeURIComponent(id)}`);
  return res.data;
};

/** Admin/super-admin: update report status and/or internal note. */
export const updateAdminSupportReport = async (id, payload) => {
  const res = await api.patch(
    `/reports/admin/${encodeURIComponent(id)}`,
    payload,
  );
  return res.data;
};

export default {
  submitSupportReport,
  fetchMySupportReports,
  fetchAdminSupportReports,
  fetchAdminSupportReport,
  updateAdminSupportReport,
};
