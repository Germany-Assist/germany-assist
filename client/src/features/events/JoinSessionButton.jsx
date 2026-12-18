import React, { useState } from "react";
import { ExternalLink, Video } from "lucide-react";
import { getEventJoinLink } from "../../api/providerPortalApi";
import { useT } from "../../i18n";
import { errorText } from "../updatedDashboard/ui";
import { isLiveSoon } from "./eventUtils";

/**
 * Authenticated "Join session" action (ADR-DESIGN-EVENTS-02 D1). Rendered only
 * for confirmed registrants: inside the join window (24h before start through
 * event end, matching isLiveSoon) it shows the primary button that resolves
 * the join link through the authenticated endpoint; outside the window it
 * shows a muted helper note instead. Never renders for non-active events.
 */
export default function JoinSessionButton({
  event,
  confirmed = false,
  showNote = true,
  fullWidth = false,
  className = "",
}) {
  const t = useT();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  if (!confirmed || !event?.id || event.status !== "active") return null;
  const liveSoon = isLiveSoon(event);

  const open = async () => {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const data = await getEventJoinLink(event.id);
      const url = data?.url;
      if (!url) {
        setError(t("public.events.joinUnavailable", "The join link is not available right now."));
        return;
      }
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setPending(false);
    }
  };

  if (!liveSoon) {
    if (!showNote) return null;
    return (
      <p className={`text-[12px] leading-relaxed text-ink-500 ${className}`}>
        {t(
          "public.events.joinAvailableSoon",
          "Join link available 24h before start",
        )}
      </p>
    );
  }

  return (
    <span className={`inline-flex flex-wrap items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={open}
        disabled={pending}
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-solid px-4 text-[13px] font-semibold text-on-solid transition-colors hover:bg-solid-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:cursor-not-allowed disabled:opacity-60 ${
          fullWidth ? "w-full" : ""
        }`}
      >
        <Video className="h-4 w-4 shrink-0" aria-hidden="true" />
        {pending
          ? t("public.events.joining", "Opening…")
          : t("public.events.joinSession", "Join session")}
        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      </button>
      {error && (
        <span role="alert" className="text-[12px] text-red-700">
          {error}
        </span>
      )}
    </span>
  );
}
