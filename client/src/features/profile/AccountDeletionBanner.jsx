import React, { useEffect, useId, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useT } from "../../i18n/index.jsx";
import { getAccountDeletionStatus } from "../../api/accountDeletionApi";
import {
  Button,
  LinkButton,
  cx,
  formatDateTime,
} from "../Dashboard/clientUi";
import AccountDeletionCancelButton from "./AccountDeletionCancelButton";
import {
  ACCOUNT_DELETION_UPDATED_EVENT,
  activeDeletionRequest,
  envelopeData,
  isProviderRole,
  notifyAccountDeletionChanged,
} from "./AccountDeletionShared";

/**
 * Persistent notice shown at the top of the client and provider dashboards
 * while an account deletion request is scheduled or blocked.
 */
export default function AccountDeletionBanner({ role, className = "" }) {
  const t = useT();
  const source = useId();
  const titleId = useId();
  const [request, setRequest] = useState(null);
  const [notice, setNotice] = useState("");
  const allowed = role === "client" || isProviderRole(role);

  useEffect(() => {
    if (!allowed) {
      setRequest(null);
      return undefined;
    }
    let cancelled = false;

    const fetchStatus = async () => {
      try {
        const result = await getAccountDeletionStatus();
        if (cancelled) return;
        const data = envelopeData(result);
        const active = activeDeletionRequest(data?.request);
        setRequest(active);
        if (active) setNotice("");
      } catch {
        // If the status endpoint is unavailable we keep the banner hidden
        // instead of blocking the dashboard.
        if (cancelled) return;
      }
    };

    fetchStatus();
    const handleUpdated = (event) => {
      if (event?.detail?.source === source) return;
      fetchStatus();
    };
    window.addEventListener(ACCOUNT_DELETION_UPDATED_EVENT, handleUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener(ACCOUNT_DELETION_UPDATED_EVENT, handleUpdated);
    };
  }, [allowed, source]);

  if (notice) {
    return (
      <div
        role="status"
        className={cx(
          "flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-900 sm:flex-row sm:items-center sm:justify-between",
          className,
        )}
      >
        <p className="flex min-w-0 items-start gap-2.5 text-[13px] leading-5">
          <CheckCircle2
            size={17}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <span className="min-w-0 break-words">{notice}</span>
        </p>
        <Button
          variant="secondary"
          onClick={() => setNotice("")}
          className="self-start sm:self-center"
        >
          {t("accountDeletion.banner.dismiss")}
        </Button>
      </div>
    );
  }

  if (!request) return null;

  const blocked = request.status === "blocked";
  const formattedDate = request.scheduledFor
    ? formatDateTime(request.scheduledFor, t("accountDeletion.status.notAvailable"))
    : t("accountDeletion.status.notAvailable");

  return (
    <section
      role="region"
      aria-labelledby={titleId}
      className={cx(
        "rounded-2xl border px-4 py-3",
        blocked
          ? "border-rose-200 bg-rose-50 text-rose-900"
          : "border-amber-200 bg-amber-50 text-amber-900",
        className,
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-2.5">
          <AlertTriangle
            size={18}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p
              id={titleId}
              className="text-[13px] font-semibold leading-5"
            >
              {blocked
                ? t("accountDeletion.banner.blockedTitle")
                : t("accountDeletion.banner.scheduledTitle")}
            </p>
            <p className="mt-0.5 break-words text-[13px] leading-5">
              {blocked
                ? t("accountDeletion.banner.blockedBody", { date: formattedDate })
                : t("accountDeletion.banner.scheduledBody", {
                    date: formattedDate,
                  })}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-start gap-2">
          <LinkButton to="/dashboard/profile" variant="secondary">
            {t("accountDeletion.banner.viewDetails")}
          </LinkButton>
          <AccountDeletionCancelButton
            onCancelled={() => {
              setRequest(null);
              setNotice(t("accountDeletion.cancelledNotice"));
              notifyAccountDeletionChanged(source);
            }}
          />
        </div>
      </div>
    </section>
  );
}
