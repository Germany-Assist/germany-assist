import { api } from "./client";

export const fetchServiceProfile = async (serviceId) => {
  const data = await api.get(`/service/${serviceId}`);
  return data.data;
};

export const fetchCategories = async () => {
  const data = await api.get("/category");
  return data.data;
};

export const fetchProviderProfile = async (providerId) => {
  const res = await api.get(`/serviceProvider/${providerId}`);
  return res.data;
};

export const startConversationWithProvider = async (providerId) => {
  const res = await api.post(`/chat/conversations/provider/${providerId}`);
  return res.data;
};

export const startConversationForService = async (serviceId) => {
  const res = await api.post(`/chat/conversations/service/${serviceId}`);
  return res.data;
};

export const fetchServicesApi = async (query) => {
  const data = await api.get(`/service?${query.toString()}`);
  return data.data;
};
export const fetchPaymentIntentApi = async ({ serviceId, optionId, type }) => {
  const data = await api.get(
    `/order/pay?serviceId=${serviceId}&optionId=${optionId}&type=${type}`
  );
  return data.data;
};
