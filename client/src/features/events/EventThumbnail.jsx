import React, { useEffect, useState } from "react";
import { Video } from "lucide-react";
import { useT } from "../../i18n";

export default function EventThumbnail({ event, height = 64, style, iconSize = 18 }) {
  const t = useT();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [event?.thumbnail]);

  const hasImage = Boolean(event?.thumbnail) && !failed;
  return (
    <div
      style={{
        height: `${height}px`,
        width: "100%",
        overflow: "hidden",
        background: "rgb(var(--paper-subtle))",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "rgb(var(--ink-400))",
        ...style,
      }}
    >
      {hasImage ? (
        <img
          src={event.thumbnail}
          alt={t("public.events.coverAlt", "Cover for {title}", {
            title: event?.title || "",
          })}
          loading="lazy"
          onError={() => setFailed(true)}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : (
        <Video size={iconSize} aria-hidden="true" />
      )}
    </div>
  );
}
