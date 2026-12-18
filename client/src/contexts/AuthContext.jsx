/* eslint-disable react-refresh/only-export-components */
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { flushSync } from "react-dom";
import { jwtDecode } from "jwt-decode";
import { api, setupInterceptors } from "../api/client";
import {
  loginRequest,
  loginWith2faRequest,
  refreshTokenRequest,
  logoutRequest,
  signUpClient,
} from "../api/authService";
import { useNavigate } from "react-router-dom";
import { safeReturnTo } from "../utils/safeUrl";
import {
  clearSessionHint,
  markSessionHint,
} from "../utils/sessionHint";
import {
  clearGoogleSignupIntent,
  readGoogleSignupIntent,
  saveGoogleSignupIntent,
} from "../features/auth/utils/googleSignup";

const AuthContext = createContext(null);

const REPORT_DRAFT_PREFIX = "ga_report_draft_";

// Support report drafts are stored per user in sessionStorage; clear them on
// sign-out so the next person on this device cannot read the previous draft.
function clearReportDrafts() {
  try {
    if (typeof window === "undefined") return;
    window.sessionStorage.removeItem("ga_last_dashboard_path");
    const keys = [];
    for (let index = 0; index < window.sessionStorage.length; index += 1) {
      const key = window.sessionStorage.key(index);
      if (key && key.startsWith(REPORT_DRAFT_PREFIX)) keys.push(key);
    }
    keys.forEach((key) => window.sessionStorage.removeItem(key));
  } catch {
    // Session storage may be unavailable; nothing to clear.
  }
}

export const AuthProvider = ({ children }) => {
  const refreshTimeoutRef = useRef(null);
  const navigate = useNavigate();

  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [googleSignupIntent, setGoogleSignupIntent] = useState(() =>
    readGoogleSignupIntent(),
  );

  const isAuthenticated = Boolean(accessToken);

  // 1. Helper to clear everything
  const clearAuthState = useCallback(() => {
    if (refreshTimeoutRef.current) clearTimeout(refreshTimeoutRef.current);
    clearSessionHint();
    clearReportDrafts();
    setUser(null);
    setAccessToken(null);
    setAuthLoading(false);
  }, []);

  // 2. Token Refresh Logic
  const refreshAccessToken = useCallback(async () => {
    try {
      const { accessToken } = await refreshTokenRequest();
      setAccessToken(accessToken);
      scheduleRefresh(accessToken);
      // Hydrate the user object too. Without this, `user` stays null after a
      // hard refresh even though the session is valid, and role-aware actions
      // that read `user.role`/`user.id` break until the next sign-in.
      try {
        const profile = await api.get("/auth/profile", {
          headers: { Authorization: `Bearer ${accessToken}` },
          skipAuthRefresh: true,
        });
        setUser(profile.data);
      } catch {
        // ProfileProvider will retry/report the failure separately.
      }
      markSessionHint();
      return accessToken;
    } catch (err) {
      clearAuthState();
      throw err;
    }
  }, [clearAuthState]);

  // 3. Logout Logic
  const logOut = useCallback(
    async (goHome) => {
      try {
        await logoutRequest();
      } catch {
        console.warn("Server logout failed, clearing local state.");
      } finally {
        // Leave the protected route and clear auth in the same transition so
        // RequireAuth cannot race the redirect and bounce sign-out to
        // /signin?next=... before the home navigation commits.
        clearGoogleSignupIntent();
        if (goHome) {
          React.startTransition(() => {
            clearAuthState();
            setGoogleSignupIntent(null);
            navigate("/", { replace: true });
          });
        } else {
          clearAuthState();
          setGoogleSignupIntent(null);
        }
      }
    },
    [clearAuthState, navigate],
  );

  // 4. JWT Schedule Logic
  const scheduleRefresh = (token) => {
    if (!token) return;
    if (refreshTimeoutRef.current) clearTimeout(refreshTimeoutRef.current);

    try {
      const { exp } = jwtDecode(token);
      // Refresh 5 seconds before expiry
      const delay = exp * 1000 - Date.now() - 5000;

      if (delay <= 0) {
        refreshAccessToken();
      } else {
        refreshTimeoutRef.current = setTimeout(refreshAccessToken, delay);
      }
    } catch (error) {
      console.error("Invalid token during scheduling", error);
      logOut();
    }
  };

  // 5. Setup Interceptors
  useEffect(() => {
    setupInterceptors({
      getAccessToken: () => accessToken,
      refreshAccessToken,
      onLogout: logOut,
    });
  }, [accessToken, refreshAccessToken, logOut]);

  // 6. Auth Actions
  const landingFor = (user) => {
    // Clients land on the personalised home, where the category-led
    // discovery section lives. Providers, admins and affiliates work from
    // the dashboard.
    if (user?.role === "client") {
      return "/";
    }
    if (
      user?.role === "service_provider_root" ||
      user?.role === "service_provider_rep" ||
      user?.role === "admin" ||
      user?.role === "super_admin" ||
      user?.role === "affiliate"
    ) {
      return "/dashboard";
    }
    return "/";
  };

  const adoptGoogleSignupIntent = useCallback((intent) => {
    const normalized = saveGoogleSignupIntent(intent);
    setGoogleSignupIntent(normalized);
    return normalized;
  }, []);

  const discardGoogleSignupIntent = useCallback(() => {
    clearGoogleSignupIntent();
    setGoogleSignupIntent(null);
  }, []);

  const commitSession = (nextUser, nextToken) => {
    // The private-route guard runs during the same tick as navigate(); commit
    // the session first so it never sees a half-applied login and bounces the
    // user back to /signin.
    markSessionHint();
    clearGoogleSignupIntent();
    flushSync(() => {
      setGoogleSignupIntent(null);
      setUser(nextUser);
      setAccessToken(nextToken);
    });
  };

  const login = async (credentials, options = {}) => {
    let result;
    try {
      result = await loginRequest(credentials);
    } catch (err) {
      // ADR 0016: the password was correct but the email is not verified yet.
      // Surface a dedicated state so the sign-in screen can offer a resend
      // action instead of a generic failure.
      if (err?.response?.data?.code === "EMAIL_NOT_VERIFIED") {
        return {
          requiresVerification: true,
          email: String(credentials?.email || "").trim(),
        };
      }
      throw err;
    }
    if (result?.requires2fa) return result;
    const { user, accessToken } = result;
    commitSession(user, accessToken);
    scheduleRefresh(accessToken);
    navigate(safeReturnTo(options.returnTo) || landingFor(user), {
      replace: true,
    });
    return result;
  };

  const complete2faLogin = async (
    { challengeToken, code },
    options = {},
  ) => {
    const { user, accessToken } = await loginWith2faRequest({
      challengeToken,
      code,
    });
    commitSession(user, accessToken);
    scheduleRefresh(accessToken);
    navigate(safeReturnTo(options.returnTo) || landingFor(user), {
      replace: true,
    });
    return { user, accessToken };
  };

  const signUp = async (data) => {
    const { user, accessToken } = await signUpClient(data);
    // ADR 0016: password signups return no session before email verification.
    // Only adopt a session when the server actually issued one (Google signup).
    if (accessToken) {
      setUser(user);
      setAccessToken(accessToken);
      markSessionHint();
      scheduleRefresh(accessToken);
    }
    return { user, accessToken };
  };

  // Google signup endpoints return a real session (the account is verified at
  // creation); password signups return none until the email is verified
  // (ADR 0016). Adopt whichever the server issued in the single AuthContext
  // store. A missing token is a no-op.
  const adoptSession = (nextUser, nextToken) => {
    if (!nextToken) return;
    if (nextUser) {
      commitSession(nextUser, nextToken);
    } else {
      setAccessToken(nextToken);
    }
    markSessionHint();
    scheduleRefresh(nextToken);
  };

  const googleLogin = async (payload, options = {}) => {
    // Google sign-in is an unauthenticated auth attempt. Skip the
    // session-refresh interceptor so invalid credentials/Google tickets (401)
    // surface their real error instead of being retried as an expired session.
    const res = await api.post(
      "/auth/google/signin",
      { payload },
      { skipAuthRefresh: true },
    );
    const result = res.data;
    if (result?.requires2fa) return result;
    if (result?.needsSignup) {
      // Google proves the email, but no session exists until the person
      // chooses a role and completes the role-specific signup form.
      const intent = adoptGoogleSignupIntent({
        signupTicket: result.signupTicket,
        profile: result.profile,
      });
      const onSignupRoute =
        typeof window !== "undefined" &&
        window.location.pathname.startsWith("/signup");
      if (!onSignupRoute) {
        navigate("/signup", { replace: true });
      }
      return { ...result, googleSignupIntent: intent };
    }
    const { user, accessToken } = result;
    commitSession(user, accessToken);
    scheduleRefresh(accessToken);
    navigate(safeReturnTo(options.returnTo) || landingFor(user), {
      replace: true,
    });
    return result;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        isAuthenticated,
        authLoading,
        setAuthLoading,
        login,
        complete2faLogin,
        signUp,
        adoptSession,
        googleLogin,
        googleSignupIntent,
        adoptGoogleSignupIntent,
        discardGoogleSignupIntent,
        logOut,
        refreshAccessToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};
