import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import SignupLayout from "../components/SignupLayout";
import BasicInfoForm from "../components/BasicInfoForm";
import EmailVerification from "../components/EmailVerification";
import { useSignup } from "../hooks/useSignup";
import { useAuth } from "../../../contexts/AuthContext";
import {
  verifyAccountConfirmResponse,
  resendVerificationEmail,
} from "../../../api/authService";
import { api } from "../../../api/client";
import { getErrorMessage } from "../../../api/errorMessages";
import { useT } from "../../../i18n";
import {
  SIGNUP_ROLES,
  resolveSignupRole,
  buildSignupStepUrl,
} from "../signupRoles";
import {
  loadSignupDraftForRole,
  saveSignupDraft,
  clearSignupDraft,
} from "../utils/signupDraft";

const signupEndpointFor = (roleConfig) =>
  roleConfig.id === "client"
    ? "/user/"
    : `/serviceProvider/${roleConfig.subRole}/signup`;

const SignupRolePage = () => {
  const t = useT();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    adoptSession,
    discardGoogleSignupIntent,
    isAuthenticated,
  } = useAuth();
  const { sidebarOpen, setSidebarOpen, resendCooldown, startResendCooldown } =
    useSignup();

  const roleId = resolveSignupRole(
    location.pathname,
    searchParams.get("subRole"),
  );
  const roleConfig = SIGNUP_ROLES[roleId] || SIGNUP_ROLES.client;
  const isVerifyStep = searchParams.get("step") === "verify";
  const baseUrl = buildSignupStepUrl(location, searchParams, "account");
  const verifyUrl = buildSignupStepUrl(location, searchParams, "verify");

  const [draftTick, setDraftTick] = useState(0);
  const draftForRole = useMemo(
    () => loadSignupDraftForRole(roleId),
    // Re-read when the role/step changes or a deliberate reset happens so
    // browser Back from verify restores the account fields.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [roleId, isVerifyStep, draftTick],
  );
  const initialValues = useMemo(() => {
    if (!draftForRole) return undefined;
    return {
      ...draftForRole.values,
      termsAccepted: draftForRole.values.termsAccepted,
      ageConfirmed: draftForRole.values.ageConfirmed,
    };
  }, [draftForRole]);

  const [verifyEmail, setVerifyEmail] = useState(() => {
    const draft = loadSignupDraftForRole(roleId);
    if (draft?.step === "verify") {
      return draft.email || draft.values?.email || "";
    }
    return "";
  });
  const [verifyError, setVerifyError] = useState("");

  useEffect(() => {
    const draft = loadSignupDraftForRole(roleId);
    if (isVerifyStep) {
      const email = draft?.email || draft?.values?.email || "";
      if (!draft || draft.step !== "verify" || !email) {
        navigate(baseUrl, { replace: true });
        return;
      }
      setVerifyEmail((current) => current || email);
    } else {
      setVerifyError("");
    }
    // Only react to role/step changes; baseUrl is derived from those.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleId, isVerifyStep]);

  const handleDraftChange = useCallback(
    (values) => {
      saveSignupDraft({
        role: roleId,
        step: "account",
        email: values.email || "",
        values,
      });
    },
    [roleId],
  );

  const handleCreate = useCallback(
    async (payload) => {
      const formData = new FormData();
      const fields = [
        "firstName",
        "lastName",
        "email",
        "phone",
        "password",
        "nationality",
        "countryOfResidence",
      ];
      fields.forEach((field) => {
        if (payload[field]) formData.append(field, payload[field]);
      });
      if (roleConfig.id === "company" && payload.companyName) {
        formData.append("companyName", payload.companyName);
      }
      formData.append("role", roleConfig.apiRole);
      formData.append("subRole", roleConfig.subRole || "");
      if (payload.googleSignupTicket) {
        formData.append("googleSignupTicket", payload.googleSignupTicket);
      }
      ["termsAccepted", "ageConfirmed", "termsVersion", "privacyVersion"].forEach(
        (field) => {
          if (payload[field] !== undefined && payload[field] !== null) {
            formData.append(field, String(payload[field]));
          }
        },
      );

      // Signup is an unauthenticated form submission. Skip the session-refresh
      // interceptor so an expired/invalid Google signup ticket (401) surfaces
      // its real error instead of being treated as an expired session.
      const res = await api.post(signupEndpointFor(roleConfig), formData, {
        skipAuthRefresh: true,
      });
      const result = res.data;
      if (result?.accessToken) {
        adoptSession(result.user, result.accessToken);
      }

      if (payload.googleSignupTicket) {
        clearSignupDraft();
        discardGoogleSignupIntent();
        navigate(roleConfig.postVerifyPath, { replace: true });
        return;
      }

      const email = payload.email;
      setVerifyEmail(email);
      saveSignupDraft({
        role: roleId,
        step: "verify",
        email,
        values: { ...payload, password: undefined },
      });
      startResendCooldown(180);
      navigate(verifyUrl);
    },
    [
      adoptSession,
      discardGoogleSignupIntent,
      navigate,
      roleConfig,
      roleId,
      startResendCooldown,
      verifyUrl,
    ],
  );

  const handleVerify = async (token) => {
    setVerifyError("");
    try {
      await verifyAccountConfirmResponse({ token, email: verifyEmail });
      clearSignupDraft();
      const nextPath = roleConfig.postVerifyPath;
      if (isAuthenticated) {
        navigate(nextPath, { replace: true });
      } else {
        navigate(
          `/signin?next=${encodeURIComponent(nextPath)}&email=${encodeURIComponent(verifyEmail)}&verified=1`,
          { replace: true },
        );
      }
    } catch {
      setVerifyError(t("auth.verify.invalid"));
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return false;
    try {
      await resendVerificationEmail(verifyEmail);
      startResendCooldown(180);
      setVerifyError("");
      return true;
    } catch (err) {
      setVerifyError(getErrorMessage(err, t("common.error")));
      return false;
    }
  };

  const handleStartOver = () => {
    const draft = loadSignupDraftForRole(roleId);
    if (draft) {
      saveSignupDraft({
        role: roleId,
        step: "account",
        email: draft.email || draft.values?.email || "",
        values: draft.values || {},
      });
    }
    setDraftTick((value) => value + 1);
    setVerifyError("");
    navigate(baseUrl);
  };

  const canShowVerify = !isVerifyStep || Boolean(verifyEmail);

  return (
    <SignupLayout
      currentSidebarStep={isVerifyStep ? 2 : 1}
      sidebarOpen={sidebarOpen}
      setSidebarOpen={setSidebarOpen}
      roleConfig={roleConfig}
    >
      {!isVerifyStep && (
        <BasicInfoForm
          key={roleId}
          roleConfig={roleConfig}
          initialValues={initialValues}
          onCreate={handleCreate}
          onDraftChange={handleDraftChange}
        />
      )}

      {isVerifyStep && canShowVerify && (
        <EmailVerification
          email={verifyEmail}
          roleConfig={roleConfig}
          onVerify={handleVerify}
          onResend={handleResend}
          onStartOver={handleStartOver}
          error={verifyError}
          setError={setVerifyError}
          cooldown={resendCooldown}
        />
      )}
    </SignupLayout>
  );
};

export default SignupRolePage;
