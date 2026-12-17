import { useEffect, useRef } from "react";
import { useAuth } from "../../../contexts/AuthContext";
import { GOOGLE_CLIENT_ID } from "../../../config/api";
import { getErrorMessage } from "../../../api/errorMessages";
import { useT } from "../../../i18n";

const GOOGLE_GSI_SCRIPT_SRC = "https://accounts.google.com/gsi/client";
let googleGsiLoadPromise = null;

function loadGoogleIdentityScript() {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.resolve(null);
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google);
  }
  if (googleGsiLoadPromise) {
    return googleGsiLoadPromise;
  }

  googleGsiLoadPromise = new Promise((resolve, reject) => {
    let existing = document.querySelector(
      `script[src="${GOOGLE_GSI_SCRIPT_SRC}"]`,
    );
    if (existing?.dataset?.gsiLoaded === "true") {
      existing.remove();
      existing = null;
    } else if (existing?.dataset?.gsiLoaded === "error") {
      existing.remove();
      existing = null;
    }

    const script = existing || document.createElement("script");
    const cleanup = () => {
      script.removeEventListener("load", handleLoad);
      script.removeEventListener("error", handleError);
    };
    const fail = (message, { removeScript = false } = {}) => {
      cleanup();
      if (removeScript && script.parentNode) {
        script.parentNode.removeChild(script);
      } else {
        script.dataset.gsiLoaded = "error";
      }
      googleGsiLoadPromise = null;
      reject(new Error(message));
    };
    const handleLoad = () => {
      cleanup();
      if (window.google?.accounts?.id) {
        script.dataset.gsiLoaded = "true";
        resolve(window.google);
      } else {
        fail("Google Identity Services unavailable", { removeScript: true });
      }
    };
    const handleError = () => {
      fail("Failed to load Google Identity Services", { removeScript: true });
    };

    script.addEventListener("load", handleLoad);
    script.addEventListener("error", handleError);

    if (existing) {
      if (existing.dataset?.gsiLoaded === "true" && window.google?.accounts?.id) {
        cleanup();
        resolve(window.google);
      }
      return;
    }

    script.src = GOOGLE_GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.dataset.gsiLoaded = "pending";
    document.head.appendChild(script);
  });

  return googleGsiLoadPromise;
}

export default function GoogleLoginButton({
  authStyle,
  onRequires2fa,
  signin = false,
  setError,
  rememberMe = true,
  returnTo,
}) {
  const t = useT();
  const { googleLogin } = useAuth();
  const requires2faRef = useRef(onRequires2fa);
  const initializeRef = useRef(null);

  useEffect(() => {
    requires2faRef.current = onRequires2fa;
  }, [onRequires2fa]);

  useEffect(() => {
    let cancelled = false;

    const handleCredentialResponse = async (response) => {
      setError?.("");
      try {
        const result = await googleLogin(
          {
            credential: response.credential,
            rememberMe,
          },
          { returnTo },
        );
        if (result?.requires2fa) {
          requires2faRef.current?.(result);
        }
      } catch (err) {
        setError?.(getErrorMessage(err, t("common.error")));
      }
    };

    const initializeGoogle = () => {
      if (cancelled || !window.google?.accounts?.id) return;

      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleCredentialResponse,
        auto_select: false,
        context: signin ? "signin" : "signup",
      });
    };
    initializeRef.current = initializeGoogle;

    loadGoogleIdentityScript()
      .then(initializeGoogle)
      .catch(() => {
        // Ad blockers, offline or CSP can block GIS. The click handler shows
        // the localized unavailable message instead of throwing.
      });

    return () => {
      cancelled = true;
      initializeRef.current = null;
    };
  }, [signin, googleLogin, rememberMe, returnTo, setError, t]);

  const handleCustomClick = async () => {
    let loadedOnClick = false;
    if (!window.google?.accounts?.id) {
      try {
        await loadGoogleIdentityScript();
        loadedOnClick = Boolean(window.google?.accounts?.id);
      } catch {
        // Reported as unavailable below.
      }
    }
    const googleId = window.google?.accounts?.id;
    if (!googleId || typeof googleId.renderButton !== "function") {
      setError?.(t("auth.google.unavailable"));
      return;
    }
    if (loadedOnClick) {
      // The mount-time load failed (ad blocker/offline) but the retry in this
      // click succeeded, so configure GIS with the credential callback now.
      try {
        initializeRef.current?.();
      } catch {
        setError?.(t("auth.google.unavailable"));
        return;
      }
    }
    const hiddenDiv = document.createElement("div");
    hiddenDiv.setAttribute("aria-hidden", "true");
    hiddenDiv.style.position = "fixed";
    hiddenDiv.style.left = "-9999px";
    hiddenDiv.style.top = "0";
    document.body.appendChild(hiddenDiv);
    try {
      googleId.renderButton(hiddenDiv, { type: "standard" });
      const actualBtn = hiddenDiv.querySelector('div[role="button"]');
      if (actualBtn) {
        actualBtn.click();
      } else if (typeof googleId.prompt === "function") {
        googleId.prompt();
      }
    } catch {
      setError?.(t("auth.google.unavailable"));
    } finally {
      hiddenDiv.remove();
    }
  };

  return (
    <button
      type="button"
      onClick={handleCustomClick}
      className={authStyle}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "12px",
        cursor: "pointer",
        transition: "background-color 0.2s ease",
      }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 48 48"
        style={{ width: "20px", height: "20px" }}
        aria-hidden="true"
      >
        <path
          fill="#FFC107"
          d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
        />
        <path
          fill="#FF3D00"
          d="m6.306 14.691 6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
        />
        <path
          fill="#4CAF50"
          d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
        />
        <path
          fill="#1976D2"
          d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
        />
      </svg>
      <span>{signin ? t("auth.signin.google") : t("auth.signup.google")}</span>
    </button>
  );
}
