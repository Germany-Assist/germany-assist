import { api } from "./client";

/* ----------------------------- Events ----------------------------- */
export const getMyEvents = async (params = {}) => {
  const res = await api.get("/events/provider/mine", { params });
  return res.data;
};
export const createProviderEvent = async (payload) => {
  const res = await api.post("/events/provider", payload);
  return res.data;
};
export const updateProviderEvent = async (id, payload) => {
  const res = await api.put(`/events/provider/${id}`, payload);
  return res.data;
};
export const changeProviderEventStatus = async (id, action) => {
  const res = await api.patch(`/events/provider/${id}/status`, { action });
  return res.data;
};
export const getPublicEvents = async (params = {}) => {
  const res = await api.get("/events", { params });
  return res.data;
};
export const getPublicEvent = async (id) => {
  const res = await api.get(`/events/${id}`);
  return res.data;
};
export const registerForEvent = async (id, payload = {}) => {
  const res = await api.post(`/events/${id}/register`, payload);
  return res.data;
};

/* Client registrations */
export const getClientRegistrations = async () => {
  const res = await api.get("/events/client/registrations");
  return res.data;
};
export const cancelClientRegistration = async (id) => {
  const res = await api.patch(`/events/client/registrations/${id}`, {
    action: "cancel",
  });
  return res.data;
};

/* Admin-managed events */
export const getAdminEvents = async (params = {}) => {
  const res = await api.get("/events/admin", { params });
  return res.data;
};
export const createAdminEvent = async (payload) => {
  const res = await api.post("/events/admin", payload);
  return res.data;
};
export const updateAdminEvent = async (id, payload) => {
  const res = await api.put(`/events/admin/${id}`, payload);
  return res.data;
};
export const changeAdminEventStatus = async (id, action) => {
  const res = await api.patch(`/events/admin/${id}/status`, { action });
  return res.data;
};

/* Event registrations (provider & admin) */
const registrationBase = (scope, eventId) =>
  scope === "admin"
    ? `/events/admin/${eventId}/registrations`
    : `/events/provider/${eventId}/registrations`;

export const getEventRegistrations = async (
  scope,
  eventId,
  params = {},
) => {
  const res = await api.get(registrationBase(scope, eventId), { params });
  return res.data;
};
export const updateEventRegistration = async (
  scope,
  eventId,
  registrationId,
  action,
) => {
  const res = await api.patch(
    `${registrationBase(scope, eventId)}/${registrationId}`,
    { action },
  );
  return res.data;
};
export const exportEventRegistrations = async (
  scope,
  eventId,
  params = {},
) => {
  const res = await api.get(`${registrationBase(scope, eventId)}/export`, {
    params,
    responseType: "text",
  });
  return res.data;
};

/* ----------------------------- Clients ---------------------------- */
export const getInviteLink = async () => {
  const res = await api.get("/clients/provider/link");
  return res.data;
};
export const regenerateInviteLink = async () => {
  const res = await api.post("/clients/provider/link/regenerate");
  return res.data;
};
export const getClientInvites = async (params = {}) => {
  const res = await api.get("/clients/provider/invites", { params });
  return res.data;
};
export const sendClientInvites = async (emails) => {
  const res = await api.post("/clients/provider/invites", { emails });
  return res.data;
};
export const revokeClientInvite = async (id) => {
  const res = await api.delete(`/clients/provider/invites/${id}`);
  return res.data;
};
export const regenerateClientInvite = async (id) => {
  const res = await api.post(`/clients/provider/invites/${id}/regenerate`);
  return res.data;
};
export const resolveInvite = async (code) => {
  const res = await api.get(`/clients/join/${code}`);
  return res.data;
};
export const acceptInvite = async (code) => {
  const res = await api.post("/clients/accept", { code });
  return res.data;
};

/* ----------------------------- Finance ---------------------------- */
export const getFinanceSummary = async () => {
  const res = await api.get("/payouts/provider/summary");
  return res.data;
};
export const getFinanceTransactions = async (params = {}) => {
  const res = await api.get("/payouts/provider/transactions", { params });
  return res.data;
};
export const getWithdrawals = async (params = {}) => {
  const res = await api.get("/payouts/provider/withdrawals", { params });
  return res.data;
};
export const requestWithdrawal = async (payload) => {
  const res = await api.post("/payouts/provider/withdrawals", payload);
  return res.data;
};
export const cancelWithdrawal = async (id) => {
  const res = await api.post(`/payouts/provider/withdrawals/${id}/cancel`);
  return res.data;
};

/* ----------------------------- Settings --------------------------- */
export const getProviderSettings = async () => {
  const res = await api.get("/settings/provider");
  return res.data;
};
export const updateProviderSettings = async (payload) => {
  const res = await api.put("/settings/provider", payload);
  return res.data;
};
export const setupProvider2fa = async () => {
  const res = await api.post("/settings/provider/2fa/setup");
  return res.data;
};
export const enableProvider2fa = async (code) => {
  const res = await api.post("/settings/provider/2fa/enable", { code });
  return res.data;
};
export const disableProvider2fa = async (code) => {
  const res = await api.post("/settings/provider/2fa/disable", { code });
  return res.data;
};
export const changePassword = async (payload) => {
  const res = await api.put("/auth/changePassword", payload);
  return res.data;
};

/* ------------------------------ Chat ------------------------------ */
export const getConversations = async () => {
  const res = await api.get("/chat/conversations");
  return res.data;
};
export const getConversation = async (id) => {
  const res = await api.get(`/chat/conversations/${id}`);
  return res.data;
};
export const sendChatMessage = async (id, body, files = []) => {
  if (Array.isArray(files) && files.length > 0) {
    const formData = new FormData();
    formData.append("body", body || "");
    files.forEach((file) => formData.append("files", file));
    const res = await api.post(
      `/chat/conversations/${id}/messages`,
      formData,
    );
    return res.data;
  }
  const res = await api.post(`/chat/conversations/${id}/messages`, { body });
  return res.data;
};
export const markConversationSeen = async (id) => {
  const res = await api.post(`/chat/conversations/${id}/seen`);
  return res.data;
};
export const getTimelineConversation = async (timelineId) => {
  const res = await api.get(`/chat/conversations/timeline/${timelineId}`);
  return res.data;
};
export const startOrderConversation = async (orderId) => {
  const res = await api.post(`/chat/conversations/order/${orderId}`);
  return res.data;
};

/* --------------------------- Voice calls -------------------------- */
export const getCallIceServers = async () => {
  const res = await api.get("/chat/calls/ice");
  return res.data;
};
export const getCallRecordings = async (callId) => {
  const res = await api.get(`/chat/calls/${callId}/recordings`);
  return res.data;
};
export const getRecordingAudio = async (recordingId) => {
  const res = await api.get(`/chat/recordings/${recordingId}/audio`, {
    responseType: "blob",
  });
  return res.data;
};
export const uploadCallRecording = async (callId, blob, durationMs = 0) => {
  const formData = new FormData();
  const extension = blob.type.includes("mp4")
    ? "m4a"
    : blob.type.includes("ogg")
      ? "ogg"
      : "webm";
  formData.append("recording", blob, `call-${callId}.${extension}`);
  formData.append("durationMs", String(Math.max(0, Math.round(durationMs))));
  const res = await api.post(`/chat/calls/${callId}/recordings`, formData);
  return res.data;
};
export const getAdminCalls = async (params = {}) => {
  const res = await api.get("/chat/admin/calls", { params });
  return res.data;
};

/* ----------------------------- Profile ---------------------------- */
export const getProviderProfile = async (id) => {
  const res = await api.get(`/serviceProvider/${id}`);
  return res.data;
};
export const getMyProviderProfile = async () => {
  const res = await api.get("/serviceProvider/me/profile");
  return res.data;
};
export const getProviderOrderDetail = async (orderId) => {
  const res = await api.get(`/order/provider/${orderId}`);
  return res.data;
};
export const getProviderDisputes = async (params = {}) => {
  const res = await api.get("/dispute", { params });
  return res.data;
};
export const respondToDispute = async (disputeId, response, files = []) => {
  if (Array.isArray(files) && files.length > 0) {
    const formData = new FormData();
    formData.append("response", response || "");
    files.forEach((file) => formData.append("files", file));
    const res = await api.post(
      `/dispute/provider/response/${disputeId}`,
      formData,
    );
    return res.data;
  }
  const res = await api.post(`/dispute/provider/response/${disputeId}`, {
    response,
  });
  return res.data;
};
export const getVerificationMeta = async () => {
  const res = await api.get("/verification-requests/provider/meta");
  return res.data;
};
export const getVerificationProfile = async () => {  const res = await api.get("/verification-requests/provider/profile");
  return res.data;
};
export const submitVerification = async (payload) => {
  const res = await api.post("/verification-requests/provider", payload);
  return res.data;
};
export const updateVerification = async (payload) => {
  const res = await api.put("/verification-requests/provider", payload);
  return res.data;
};
export const downloadVerificationAsset = async (requestId, assetId) => {
  const res = await api.get(
    `/verification-requests/${requestId}/assets/${assetId}/download`,
    { responseType: "blob" },
  );
  return res.data;
};
export const updateProviderProfile = async (payload, photoFile = null) => {
  if (photoFile) {
    const formData = new FormData();
    Object.entries(payload).forEach(([key, value]) => {
      if (value === undefined || value === null) return;
      formData.append(key, value);
    });
    formData.append("profileImage", photoFile);
    const res = await api.put("/serviceProvider", formData);
    return res.data;
  }
  const res = await api.put("/serviceProvider", payload);
  return res.data;
};

/* ------------------------- Order lifecycle ------------------------ */
export const acceptProviderOrder = async (orderId) => {
  const res = await api.post(`/order/provider/${orderId}/accept`);
  return res.data;
};
export const declineProviderOrder = async (orderId, reason) => {
  const res = await api.post(`/order/provider/${orderId}/decline`, { reason });
  return res.data;
};
export const cancelProviderOrder = async (orderId, reason) => {
  const res = await api.post(`/order/provider/${orderId}/cancel`, { reason });
  return res.data;
};
export const completeProviderOrder = async (orderId) => {
  const res = await api.post(`/order/serviceProvider/close/${orderId}`);
  return res.data;
};

/* ----------------------------- Badges ----------------------------- */
export const getMyBadges = async () => {
  const res = await api.get("/serviceProvider/me/badges");
  return res.data;
};
export const getProviderBadges = async (providerId) => {
  const res = await api.get(`/serviceProvider/${providerId}/badges`);
  return res.data;
};

/* ------------------------- Event comments ------------------------- */
export const getEventComments = async (eventId, params = {}) => {
  const res = await api.get(`/events/${eventId}/comments`, { params });
  return res.data;
};
export const addEventComment = async (eventId, payload) => {
  const res = await api.post(`/events/${eventId}/comments`, payload);
  return res.data;
};
export const deleteEventComment = async (eventId, commentId) => {
  const res = await api.delete(`/events/${eventId}/comments/${commentId}`);
  return res.data;
};

/* ------------------------- Timeline chat -------------------------- */
export const startTimelineConversation = async (timelineId) => {
  const res = await api.post(`/chat/conversations/timeline/${timelineId}`);
  return res.data;
};
