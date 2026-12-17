import { createRoot } from "react-dom/client";
import "./fonts.css";
import "./index.css";
import React, { useEffect, useState } from "react";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider, useAuth } from "./contexts/AuthContext.jsx";
import { ProfileProvider } from "./contexts/ProfileContext.jsx";
import { MetaContextProvider } from "./contexts/MetadataContext.jsx";
import { SocketProvider } from "./contexts/SocketContext.jsx";
import { NotificationProvider } from "./contexts/NotificationContext.jsx";
import { UnreadMessagesProvider } from "./contexts/UnreadMessagesContext.jsx";
import { LanguageProvider } from "./i18n/index.jsx";
import { useT } from "./i18n/index.jsx";
import { ThemeProvider } from "./contexts/ThemeContext.jsx";
import { hasSessionHint } from "./utils/sessionHint.js";

const GUEST_AUTH_ROUTE = /^\/(signin|signup|forgot-password)(\/|$)/;

export const BootstrapGate = ({ children }) => {
  const { refreshAccessToken } = useAuth();
  const t = useT();
  const [bootstrapped, setBootstrapped] = useState(false);

  useEffect(() => {
    const bootstrap = async () => {
      // Guest auth screens do not need an existing session; skipping the
      // refresh avoids a 401 console noise on every first visit. Once this tab
      // has a session hint (sign-in or signup), the refresh still runs so a
      // reload of the verify step or auth page restores the session.
      const onGuestAuthRoute =
        typeof window !== "undefined" &&
        GUEST_AUTH_ROUTE.test(window.location.pathname);
      if (onGuestAuthRoute && !hasSessionHint()) {
        setBootstrapped(true);
        return;
      }
      try {
        await refreshAccessToken();
        // Profile will fetch itself automatically because accessToken changed
      } catch {
        // Not logged in, that's fine
      } finally {
        setBootstrapped(true);
      }
    };
    bootstrap();
  }, []);

  if (!bootstrapped)
    return (
      <div
        role="status"
        aria-live="polite"
        className="min-h-screen flex items-center justify-center text-sm text-ink-500"
      >
        {t("common.loadingApplication", "Loading application…")}
      </div>
    );
  return children;
};
createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ThemeProvider>
      <LanguageProvider>
        <MetaContextProvider>
          <BrowserRouter>
            <AuthProvider>
              <ProfileProvider>
                <SocketProvider>
                  <NotificationProvider>
                    <UnreadMessagesProvider>
                      <BootstrapGate>
                        <App />
                      </BootstrapGate>
                    </UnreadMessagesProvider>
                  </NotificationProvider>
                </SocketProvider>
              </ProfileProvider>
            </AuthProvider>
          </BrowserRouter>
        </MetaContextProvider>
      </LanguageProvider>
    </ThemeProvider>
  </React.StrictMode>,
);
