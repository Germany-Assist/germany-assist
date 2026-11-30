import React, { useEffect, useState } from "react";
import { useProfile } from "../../contexts/ProfileContext";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "../../contexts/NotificationContext";
import { useT } from "../../i18n";

export default function ProfileAvatar({
  navDir,
  className,
  showBadge = false,
}) {
  const [imageUrl, setImageUrl] = useState("");
  const [imageError, setImageError] = useState(false);

  const { unreadCount } = useNotifications();
  const { profile } = useProfile();
  const navigate = useNavigate();
  const t = useT();

  useEffect(() => {
    setImageUrl(profile?.image);
    setImageError(false);
  }, [profile]);

  const initials =
    `${profile?.firstName?.charAt(0) || ""}${
      profile?.lastName?.charAt(0) || ""
    }`.toUpperCase() || "??";

  return (
    <div className="flex flex-col items-center justify-center">
      <button
        type="button"
        onClick={() => navDir && navigate(navDir)}
        aria-label={
          profile?.firstName
            ? t("common.openProfileFor", "Open profile for {name}", {
                name: profile.firstName,
              })
            : t("common.openProfile", "Open profile")
        }
        className={`group relative rounded-full bg-gradient-to-tr from-ink-200/60 to-transparent p-1 transition-all duration-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
          className || "w-16 h-16"
        }`}
      >
        {showBadge && unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 z-20 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white shadow-lg ring-2 ring-white "
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}

        <span className="block h-full w-full overflow-hidden rounded-full bg-white p-[2px] shadow-2xl ring-1 ring-black/5 ">
          {imageUrl && !imageError ? (
            <img
              alt=""
              src={imageUrl}
              onError={() => setImageError(true)}
              className="h-full w-full rounded-full object-cover transition-transform duration-700 group-hover:scale-110"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center rounded-full bg-ink-50 transition-colors duration-500 group-hover:bg-ink-50 ">
              <span className="text-sm font-semibold tracking-[0.1em] text-ink-500 transition-colors group-hover:text-ink-900 ">
                {initials}
              </span>
            </span>
          )}
        </span>
      </button>
    </div>
  );
}
