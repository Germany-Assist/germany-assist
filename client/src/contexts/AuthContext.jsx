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
  googleLoginRequest,
} from "../api/authService";
import { useNavigate } from "react-router-dom";
import { safeReturnTo } from "../utils/safeUrl";
import {
  clearSessionHint,
  markSessionHint,
} from "../utils/sessionHint";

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
        if (goHome) {
          React.startTransition(() => {
            clearAuthState();
            navigate("/", { replace: true });
          });
        } else {
          clearAuthState();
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
    // discovery section lives. Providers and admins work from the dashboard.
    if (user?.role === "client") {
      return "/";
    }
    if (
      user?.role === "service_provider_root" ||
      user?.role === "service_provider_rep" ||
      user?.role === "admin" ||
      user?.role === "super_admin"
    ) {
      return "/dashboard";
    }
    return "/";
  };

  const commitSession = (nextUser, nextToken) => {
    // The private-route guard runs during the same tick as navigate(); commit
    // the session first so it never sees a half-applied login and bounces the
    // user back to /signin.
    markSessionHint();
    flushSync(() => {
      setUser(nextUser);
      setAccessToken(nextToken);
    });
  };

  const login = async (credentials, options = {}) => {
    const result = await loginRequest(credentials);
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
    setUser(user);
    setAccessToken(accessToken);
    markSessionHint();
    scheduleRefresh(accessToken);
    return { user, accessToken };
  };

  // All three signup endpoints already return a real session. Adopt it in the
  // single AuthContext store so verification can continue without re-login.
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
    const result = await googleLoginRequest(payload);
    if (result?.requires2fa) return result;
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
