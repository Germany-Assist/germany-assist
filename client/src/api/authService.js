import { api } from "./client";

export const checkEmailExists = async (email) => {
  const res = await api.post(
    "/auth/check-email",
    { email },
    {
      skipAuthRefresh: true,
    },
  );
  return res.data; // { exists: boolean }
};

export const loginRequest = async (credentials) => {
  const res = await api.post("/auth/login", credentials, {
    headers: { "Content-Type": "application/json" },
    skipAuthRefresh: true,
  });
  return res.data; // { user, accessToken } or { requires2fa, challengeToken }
};

export const loginWith2faRequest = async ({ challengeToken, code }) => {
  const res = await api.post(
    "/auth/login/2fa",
    { challengeToken, code },
    {
      headers: { "Content-Type": "application/json" },
      skipAuthRefresh: true,
    },
  );
  return res.data; // { user, accessToken }
};
export const refreshTokenRequest = async () => {
  const res = await api.post(
    "/auth/refresh-token",
    {},
    { skipAuthRefresh: true },
  );
  return res.data;
};

export const signUpClient = async (data) => {
  const res = await api.post("/user/", data);
  return res.data;
};

export const signUpFreelancer = async (data) => {
  const res = await api.post("/serviceProvider/freelancer/signup", data);
  return res.data;
};

export const signUpCompany = async (data) => {
  const res = await api.post("/serviceProvider/company/signup", data);
  return res.data;
};

export const googleLoginRequest = async (payload) => {
  const res = await api.post("/auth/google/signin", {
    payload,
  });
  return res.data; // { user, accessToken }
};
export const googleRetrieveInfo = async (credential) => {
  const res = await api.post("/auth/google/retrieveInfo", {
    credential,
  });
  return res.data; // { user, accessToken }
};
export const logoutRequest = async () => {
  await api.get("/auth/logout");
};

export const verifyAccountConfirmResponse = async ({ token, email }) => {
  const res = await api.post(`/auth/verifyAccount`, { token, email });
  return res.data;
};
export const resendVerificationEmail = async (email) => {
  const res = await api.post(`/auth/resendVerificationEmail`, { email });
  return res.data;
};

export const forgotPassword = async (email) => {
  const res = await api.post(
    `/auth/password-reset`,
    { email },
    { skipAuthRefresh: true },
  );
  return res.data;
};

export const verifyResetCode = async (code) => {
  const res = await api.post(
    `/auth/verify-reset-code`,
    { code },
    { skipAuthRefresh: true },
  );
  return res.data;
};

export const resetPassword = async ({ token, password }) => {
  const res = await api.post(
    `/auth/password-reset/confirm`,
    { token, password },
    { skipAuthRefresh: true },
  );
  return res.data;
};

export const changePassword = async ({ password, newPassword }) => {
  const res = await api.put("/auth/changePassword", {
    password,
    newPassword,
  });
  return res.data;
};

// First-time password setup for accounts that have no password yet. No
// skipAuthRefresh here: setup/TOTP failures are non-401 by contract, and a
// genuine session 401 must still go through the refresh flow.
export const requestPasswordSetupCode = async ({ locale } = {}) => {
  const res = await api.post("/auth/password-setup/code", { locale });
  return res.data; // { success: true, requiresTotp }
};

export const setupPassword = async ({ code, newPassword, totpCode }) => {
  const res = await api.put("/auth/password-setup", {
    code,
    newPassword,
    ...(totpCode ? { totpCode } : {}),
  });
  return res.data; // { success: true }
};

export const getAdminTwoFactorStatus = async () => {
  const res = await api.get("/auth/admin/2fa/status");
  return res.data;
};

export const setupAdminTwoFactor = async () => {
  const res = await api.post("/auth/admin/2fa/setup");
  return res.data;
};

export const enableAdminTwoFactor = async (code) => {
  const res = await api.post("/auth/admin/2fa/enable", { code });
  return res.data;
};

export const disableAdminTwoFactor = async (code) => {
  const res = await api.post("/auth/admin/2fa/disable", { code });
  return res.data;
};
