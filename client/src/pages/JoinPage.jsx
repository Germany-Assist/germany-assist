import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { BadgeCheck, UserPlus, ArrowRight, ShieldCheck } from "lucide-react";
import { resolveInvite, acceptInvite } from "../api/providerPortalApi";
import { useAuth } from "../contexts/AuthContext";
import { useT } from "../i18n";

export default function JoinPage() {
  const t = useT();
  const { code } = useParams();
  const navigate = useNavigate();
  const { accessToken, user } = useAuth();
  const [state, setState] = useState({
    loading: true,
    error: "",
    joinError: "",
    invite: null,
  });
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    let mounted = true;
    resolveInvite(code)
      .then((invite) => {
        if (mounted)
          setState({ loading: false, error: "", joinError: "", invite });
      })
      .catch((err) => {
        if (mounted)
          setState({
            loading: false,
            error:
              err?.response?.data?.message ||
              t(
                "public.join.invalid",
                "This invite link is invalid or has been revoked.",
              ),
            joinError: "",
            invite: null,
          });
      });
    return () => {
      mounted = false;
    };
  }, [code, t]);

  useEffect(() => {
    if (code) {
      localStorage.setItem("ga_referral_code", code);
    }
  }, [code]);

  const join = async () => {
    if (!accessToken) {
      navigate(`/signup/individual?ref=${encodeURIComponent(code)}`);
      return;
    }
    setJoining(true);
    setState((current) => ({ ...current, joinError: "" }));
    try {
      await acceptInvite(code);
      localStorage.removeItem("ga_referral_code");
      navigate(user?.role === "client" ? "/dashboard" : "/");
    } catch (err) {
      setState((current) => ({
        ...current,
        joinError:
          err?.response?.data?.message ||
          t("public.join.acceptError", "Could not accept this invite."),
      }));
    } finally {
      setJoining(false);
    }
  };

  const providerName = state.invite?.provider?.name;
  const isVerified = Boolean(state.invite?.provider?.isVerified);

  return (
    <main
      aria-busy={state.loading || joining}
      style={{
        minHeight: "100vh",
        background: "#fafafa",
        fontFamily: "Inter, sans-serif",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "440px",
          background: "#fff",
          border: "1px solid rgba(10, 10, 10,0.10)",
          borderRadius: "16px",
          padding: "28px",
          boxShadow: "0 18px 50px rgba(10, 10, 10,0.10)",
        }}
      >
        <div
          style={{
            fontSize: "12px",
            fontWeight: 700,
            color: "#0a0a0a",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}
        >
          Germany Assist
        </div>
        {state.loading ? (
          <p
            role="status"
            aria-live="polite"
            style={{ color: "#6c6c6c", fontSize: "13px" }}
          >
            {t("public.join.checking", "Checking your invite…")}
          </p>
        ) : state.error ? (
          <>
            <h1 style={{ fontSize: "22px", margin: "8px 0 6px" }}>
              {t("public.join.unavailableTitle", "Invite unavailable")}
            </h1>
            <p
              role="alert"
              style={{ fontSize: "13px", color: "#6c6c6c", lineHeight: 1.6 }}
            >
              {state.error}
            </p>
            <button
              type="button"
              className="ga-btn ga-btn-primary"
              style={{ marginTop: "12px" }}
              onClick={() => navigate("/signup")}
            >
              {t("public.join.createInstead", "Create an account instead")}
            </button>
          </>
        ) : (
          <>
            <h1 style={{ fontSize: "22px", margin: "8px 0 4px" }}>
              {t("public.join.invitedTitle", "You're invited")}
            </h1>
            <p style={{ fontSize: "13px", color: "#6c6c6c", lineHeight: 1.6 }}>
              {providerName
                ? t(
                    "public.join.invitedBy",
                    "{provider} invited you to join Germany Assist and start your journey with expert support.",
                    { provider: providerName },
                  )
                : t(
                    "public.join.invitedGeneric",
                    "A provider on Germany Assist invited you to join and start your journey with expert support.",
                  )}
            </p>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                border: "1px solid rgba(10, 10, 10,0.12)",
                background: "#fafafa",
                borderRadius: "10px",
                padding: "12px",
                margin: "16px 0",
              }}
            >
              <div
                style={{
                  width: "38px",
                  height: "38px",
                  borderRadius: "9px",
                  background: "#0a0a0a",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 700,
                }}
              >
                {String(providerName || "GA")
                  .split(" ")
                  .map((part) => part[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: "13px", fontWeight: 600 }}>
                  {providerName ||
                    t(
                      "public.join.providerFallback",
                      "Germany Assist provider",
                    )}
                </div>
                {isVerified ? (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      fontSize: "11px",
                      color: "#059669",
                    }}
                  >
                    <BadgeCheck size={12} aria-hidden="true" />{" "}
                    {t("public.join.verifiedProvider", "Verified provider")}
                  </div>
                ) : (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      fontSize: "11px",
                      color: "#6c6c6c",
                    }}
                  >
                    <ShieldCheck size={12} aria-hidden="true" />{" "}
                    {t(
                      "public.join.notVerified",
                      "Not yet verified — check their profile before booking",
                    )}
                  </div>
                )}
              </div>
              <span style={{ fontSize: "11px", color: "#6c6c6c" }}>
                {state.invite?.provider?.type === "company"
                  ? t("public.join.company", "Company")
                  : t("public.join.freelancer", "Freelancer")}
              </span>
            </div>
            {state.joinError && (
              <p
                role="alert"
                style={{
                  fontSize: "12px",
                  color: "#b91c1c",
                  marginBottom: "8px",
                }}
              >
                {state.joinError}
              </p>
            )}
            <button
              type="button"
              className="ga-btn ga-btn-primary"
              style={{ width: "100%", padding: "11px", minHeight: "44px" }}
              onClick={join}
              disabled={joining}
              aria-busy={joining}
            >
              <UserPlus size={15} aria-hidden="true" />
              {joining
                ? t("public.join.joining", "Joining…")
                : accessToken
                  ? t("public.join.accept", "Accept invite")
                  : t("public.join.createAccount", "Create my free account")}
              <ArrowRight size={14} aria-hidden="true" />
            </button>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "11px",
                color: "#6c6c6c",
                marginTop: "12px",
              }}
            >
              <ShieldCheck size={13} color="#059669" aria-hidden="true" />
              {t(
                "public.join.perks",
                "Free individual registration · escrow-protected orders",
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
