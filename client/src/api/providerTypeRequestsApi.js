import { api } from "./client";

/* --------------------- Provider (own request) --------------------- */

// Submit a freelancer → company/school type change request with documents.
export const submitProviderTypeRequest = async (payload, files = []) => {
  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    formData.append(key, value);
  });
  files.forEach((file) => formData.append("documents", file));
  const res = await api.post("/provider-type-requests/request", formData);
  return res.data;
};

// The authenticated provider's latest type change request (or null).
export const getMyProviderTypeRequest = async () => {
  const res = await api.get("/provider-type-requests/my-request");
  return res.data;
};

export const downloadMyProviderTypeRequestDocument = async (
  requestId,
  assetId,
) => {
  const res = await api.get(
    `/provider-type-requests/request/${requestId}/documents/${assetId}/download`,
    { responseType: "blob" },
  );
  return res.data;
};

/* --------------------- Admin review --------------------- */

export const getAdminProviderTypeRequests = async (params = {}) => {
  const queryString = Object.keys(params).length
    ? `?${new URLSearchParams(params).toString()}`
    : "";
  const res = await api.get(
    `/provider-type-requests/admin/list${queryString}`,
  );
  return res.data;
};

export const approveProviderTypeRequest = async (id) => {
  const res = await api.post(`/provider-type-requests/admin/${id}/approve`);
  return res.data;
};

export const rejectProviderTypeRequest = async (id, rejectionReason = "") => {
  const res = await api.post(`/provider-type-requests/admin/${id}/reject`, {
    rejectionReason,
  });
  return res.data;
};

export const downloadAdminProviderTypeRequestDocument = async (
  requestId,
  assetId,
) => {
  const res = await api.get(
    `/provider-type-requests/request/${requestId}/documents/${assetId}/download`,
    { responseType: "blob" },
  );
  return res.data;
};
