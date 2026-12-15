import React, { useEffect, useRef, useState } from "react";
import { Check, Link2 } from "lucide-react";
import { useT } from "../../i18n";

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path.
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export default function ShareEventButton({
  event,
  label,
  className = "",
  iconOnly = false,
}) {
  const t = useT();
  const [status, setStatus] = useState("");
  const timerRef = useRef(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  if (!event?.id) return null;
  const url = `${window.location.origin}/events/${event.id}`;

  const announce = (nextStatus) => {
    setStatus(nextStatus);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setStatus(""), 2600);
  };

  const share = async () => {
    const payload = {
      title: event.title,
      text: event.title,
      url,
    };
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share(payload);
        announce("shared");
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }
    const copied = await copyText(url);
    announce(copied ? "copied" : "failed");
  };

  const accessibleLabel = t("public.events.share", "Share event");

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={share}
        aria-label={accessibleLabel}
        title={accessibleLabel}
        className={
          iconOnly
            ? "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-paper-line bg-white text-ink-700 transition-colors hover:border-ink-300 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            : "inline-flex min-h-11 items-center gap-2 rounded-full border border-paper-line bg-white px-4 text-[13px] font-medium text-ink-700 transition-colors hover:border-ink-300 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
        }
      >
        {status === "shared" ? (
          <Check className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Link2 className="h-4 w-4" aria-hidden="true" />
        )}
        {!iconOnly && (label || accessibleLabel)}
      </button>
      {status && (
        <span
          role="status"
          className="text-[12px] font-medium text-ink-600"
        >
          {status === "copied"
            ? t("public.events.shareCopied", "Link copied")
            : status === "shared"
              ? t("public.events.shareDone", "Shared")
              : t("public.events.shareFailed", "Could not copy the link")}
        </span>
      )}
    </span>
  );
}
