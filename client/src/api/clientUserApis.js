import { api } from "./client";

export async function fetchClientOrders(params) {
  const queryString = params
    ? `?${new URLSearchParams(params).toString()}`
    : "";
  const res = await api.get(`/order/client/getAll${queryString}`);
  return res.data;
}
export async function checkIfBoughtClientApi(serviceId) {
  const res = await api.get(`/order/client/checkIfBought/${serviceId}`);
  return res.data;
}
export async function fetchOwnedServiceOrders(serviceId) {
  const res = await api.get(`/order/client/owned-service/${serviceId}`);
  const payload = res?.data;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}
export async function openNewDispute(payload, files = []) {
  if (Array.isArray(files) && files.length > 0) {
    const formData = new FormData();
    formData.append("reason", payload.reason || "");
    formData.append("orderId", payload.orderId || "");
    formData.append("description", payload.description || "");
    files.forEach((file) => formData.append("files", file));
    const res = await api.post(`/dispute`, formData);
    return res.data;
  }
  const res = await api.post(`/dispute`, payload);
  return res.data;
}
export async function replyToClientDispute(disputeId, response, files = []) {
  if (Array.isArray(files) && files.length > 0) {
    const formData = new FormData();
    formData.append("response", response || "");
    files.forEach((file) => formData.append("files", file));
    const res = await api.post(`/dispute/${disputeId}/client-response`, formData);
    return res.data;
  }
  const res = await api.post(`/dispute/${disputeId}/client-response`, {
    response,
  });
  return res.data;
}
export async function fetchClientOrderDetail(orderId) {
  const res = await api.get(`/order/client/${orderId}`);
  return res.data;
}
export async function fetchClientDisputes(params = {}) {
  const res = await api.get("/dispute", { params });
  return res.data;
}
export async function cancelClientDispute(disputeId) {
  const res = await api.patch(`/dispute/${disputeId}/cancel`);
  return res.data;
}
export async function confirmClientOrder(orderId) {
  const res = await api.post(`/order/client/${orderId}/confirm`);
  return res.data;
}
export async function requestOrderCancellation(orderId, reason) {
  const res = await api.post(`/order/client/${orderId}/cancel`, { reason });
  return res.data;
}
export async function fetchClientWallet() {
  const res = await api.get("/order/client/wallet");
  return res.data;
}
export async function fetchClientLedger(params = {}) {
  const res = await api.get("/order/client/ledger", { params });
  return res.data;
}
export async function downloadClientInvoice(orderId) {
  const res = await api.get(`/order/client/${orderId}/invoice`, {
    responseType: "blob",
  });
  return res.data;
}

/* --------------------------- Onboarding --------------------------- */
export async function fetchOnboarding() {
  const res = await api.get("/user/onboarding");
  return res.data;
}
export async function saveOnboarding(payload) {
  const res = await api.put("/user/onboarding", payload);
  return res.data;
}

/* ----------------------- Identity verification -------------------- */
export async function fetchClientVerification() {
  const res = await api.get("/verification-requests/client/profile");
  return res.data;
}
export async function submitClientVerification(formData) {
  const res = await api.post("/verification-requests/client", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
}
export async function startProviderConversation(providerId) {
  const res = await api.post(`/chat/conversations/provider/${providerId}`);
  return res.data;
}

export async function sendCommentApi(payload) {
  const res = await api.post(`/post/comment`, payload);
  return res.data;
}
export async function fetchCommentsForPost(postId) {
  const res = await api.get(`/post/comment/getPostComments/${postId}`);
  return res.data;
}
