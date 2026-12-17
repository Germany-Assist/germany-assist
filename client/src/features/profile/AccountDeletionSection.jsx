import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  AlertTriangle,
  Info,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useLanguage, useT } from "../../i18n/index.jsx";
import {
  cancelAccountDeletion,
  getAccountDeletionErrorMessage,
  getAccountDeletionStatus,
} from "../../api/accountDeletionApi";
import {
  Badge,
  Button,
  InlineNotice,
  Skeleton,
  formatDateTime,
  formatMoney,
} from "../Dashboard/clientUi";
import { ProfileSection } from "./profileUi";
import AccountDeletionCancelButton from "./AccountDeletionCancelButton";
import AccountDeletionDialog from "./AccountDeletionDialog";
import AccountDeletionFinanceLink from "./AccountDeletionFinanceLink";
import {
  ACCOUNT_DELETION_UPDATED_EVENT,
  activeDeletionRequest,
  blockerMessage,
  envelopeData,
  formatRemaining,
  isAdminRole,
  isFinanceLinkLike,
  isProviderRole,
  normalizeBlockers,
  notifyAccountDeletionChanged,
  reasonLabel,
  remainingMsForRequest,
  statusLabel,
} from "./AccountDeletionShared";

export default function AccountDeletionSection({
  role = "client",
  className = "",
}) {
  const t = useT();
  const { language } = useLanguage();
  const source = useId();
  const statusRequestRef = useRef(0);
  const handledCancelTokenRef = useRef("");
  const [searchParams, setSearchParams] = useSearchParams();
  const admin = isAdminRole(role);
  const provider = isProviderRole(role);

  const [status, setStatus] = useState({
    state: admin ? "ready" : "loading",
    request: null,
    gracePeriodDays: 14,
    deactivated: false,
  });
  const [notice, setNotice] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const loadStatus = useCallback(
    async ({ quiet = false } = {}) => {
      if (admin) return;
      const requestId = ++statusRequestRef.current;
      if (!quiet) {
        setStatus((current) => ({ ...current, state: "loading" }));
      }
      try {
        const result = await getAccountDeletionStatus();
        if (requestId !== statusRequestRef.current) return;
        const data = envelopeData(result);
        const request =
          data?.request && typeof data.request === "object"
            ? data.request
            : null;
        setStatus({
          state: "ready",
          request,
          gracePeriodDays: Number(data?.gracePeriodDays) || 14,
          deactivated: Boolean(data?.deactivated),
        });
      } catch {
        if (requestId !== statusRequestRef.current) return;
        if (quiet) return;
        setStatus({
          state: "error",
          request: null,
          gracePeriodDays: 14,
          deactivated: false,
        });
      }
    },
    [admin],
  );

  useEffect(() => {
    if (admin) return undefined;
    loadStatus();
    const handleUpdated = (event) => {
      if (event?.detail?.source === source) return;
      loadStatus({ quiet: true });
    };
    window.addEventListener(ACCOUNT_DELETION_UPDATED_EVENT, handleUpdated);
    return () => {
      statusRequestRef.current += 1;
      window.removeEventListener(ACCOUNT_DELETION_UPDATED_EVENT, handleUpdated);
    };
  }, [admin, loadStatus, source]);

  // The confirmation email carries a one-time cancel link
  // (/dashboard/profile?cancelToken=...). Consume it once after sign-in and
  // strip it from the URL.
  useEffect(() => {
    if (admin) return;
    const token = searchParams.get("cancelToken");
    if (!token || handledCancelTokenRef.current === token) return;
    handledCancelTokenRef.current = token;
    let cancelled = false;
    (async () => {
      try {
        await cancelAccountDeletion({ cancelToken: token, locale: language });
        if (cancelled) return;
        setStatus((current) => ({ ...current, state: "ready", request: null }));
        setNotice({
          tone: "success",
          message: t("accountDeletion.cancelledNotice"),
        });
        notifyAccountDeletionChanged(source);
      } catch (error) {
        if (cancelled) return;
        setNotice({
          tone: "error",
          message: getAccountDeletionErrorMessage(
            error,
            t("accountDeletion.errors.cancel"),
          ),
        });
      } finally {
        if (!cancelled) {
          const next = new URLSearchParams(searchParams);
          next.delete("cancelToken");
          setSearchParams(next, { replace: true });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [admin, language, searchParams, setSearchParams, source, t]);

  const handleSubmitted = (request) => {
    setDialogOpen(false);
    setStatus((current) => ({
      ...current,
      state: "ready",
      request:
        request && typeof request === "object" ? request : current.request,
    }));
    setNotice({
      tone: "success",
      message: t("accountDeletion.submittedNotice"),
    });
    notifyAccountDeletionChanged(source);
    loadStatus({ quiet: true });
  };

  const handleCancelled = () => {
    setStatus((current) => ({
      ...current,
      state: "ready",
      request: null,
    }));
    setNotice({
      tone: "success",
      message: t("accountDeletion.cancelledNotice"),
    });
    notifyAccountDeletionChanged(source);
    loadStatus({ quiet: true });
  };

  if (admin) {
    return (
      <ProfileSection
        title={t("accountDeletion.section.title")}
        description={t("accountDeletion.admin.body")}
        className={className}
      >
        <div className="flex items-start gap-3 p-5 sm:p-6">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-700">
            <ShieldAlert size={19} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[13px] leading-6 text-ink-700">
              {t("accountDeletion.admin.hint")}
            </p>
          </div>
        </div>
      </ProfileSection>
    );
  }

  const active = activeDeletionRequest(status.request);
  const completed = status.request?.status === "completed";
  const blocked = active?.status === "blocked";
  const activeBlockers = normalizeBlockers(active?.blockers);
  const blockedReason =
    typeof active?.blockedReason === "string" && active.blockedReason.trim()
      ? active.blockedReason.trim()
      : "";
  const scheduledForLabel = active?.scheduledFor
    ? formatDateTime(
        active.scheduledFor,
        t("accountDeletion.status.notAvailable"),
      )
    : t("accountDeletion.status.notAvailable");
  const requestedAtLabel = active?.requestedAt
    ? formatDateTime(
        active.requestedAt,
        t("accountDeletion.status.notAvailable"),
      )
    : t("accountDeletion.status.notAvailable");
  const remainingMs = active ? remainingMsForRequest(active) : null;
  const remainingLabel =
    !blocked && remainingMs !== null
      ? remainingMs <= 0
        ? t("accountDeletion.status.dueSoon")
        : formatRemaining(remainingMs, language)
      : "";
  const activeFinanceLink = isFinanceLinkLike(active?.financeLink)
    ? active.financeLink
    : provider
      ? "/dashboard/finance"
      : null;

  return (
    <>
      <ProfileSection
        title={t("accountDeletion.section.title")}
        description={t("accountDeletion.section.description")}
        className={className}
      >
        {notice?.message && (
          <div className="px-5 pt-4 sm:px-6">
            <InlineNotice tone={notice.tone || "success"}>
              {notice.message}
            </InlineNotice>
          </div>
        )}

        {status.state === "loading" && (
          <div
            role="status"
            aria-live="polite"
            className="space-y-3 p-5 sm:p-6"
          >
            <span className="sr-only">
              {t("accountDeletion.section.loading")}
            </span>
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-11 w-40 rounded-full" />
          </div>
        )}

        {status.state === "error" && (
          <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex min-w-0 items-start gap-2.5">
              <AlertTriangle
                size={17}
                className="mt-0.5 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-ink-900">
                  {t("accountDeletion.section.unavailable")}
                </p>
                <p className="mt-1 text-[12px] leading-5 text-ink-500">
                  {t("accountDeletion.section.unavailableHint")}
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              icon={RefreshCw}
              onClick={() => loadStatus()}
              className="self-start sm:self-center"
            >
              {t("common.retry")}
            </Button>
          </div>
        )}

        {status.state === "ready" && active && (
          <div className="space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 space-y-2">
                <Badge tone={blocked ? "red" : "amber"}>
                  <AlertTriangle size={13} aria-hidden="true" />
                  {statusLabel(active.status, t)}
                </Badge>
                <p className="text-[13px] leading-6 text-ink-700">
                  {blocked
                    ? t("accountDeletion.status.blockedNotice")
                    : t("accountDeletion.status.scheduledBody")}
                </p>
              </div>
            </div>

            <dl className="grid gap-4 sm:grid-cols-2">
              <div className="min-w-0">
                <dt className="text-[12px] font-medium text-ink-500">
                  {t("accountDeletion.status.deletionDate")}
                </dt>
                <dd className="mt-1 break-words text-[14px] font-medium text-ink-950">
                  <time dateTime={active.scheduledFor || undefined}>
                    {scheduledForLabel}
                  </time>
                </dd>
              </div>
              {!blocked && remainingLabel && (
                <div className="min-w-0">
                  <dt className="text-[12px] font-medium text-ink-500">
                    {t("accountDeletion.status.timeRemainingLabel")}
                  </dt>
                  <dd className="mt-1 text-[14px] font-medium text-ink-950">
                    {remainingLabel}
                  </dd>
                </div>
              )}
              <div className="min-w-0">
                <dt className="text-[12px] font-medium text-ink-500">
                  {t("accountDeletion.status.requestedAt")}
                </dt>
                <dd className="mt-1 break-words text-[14px] text-ink-900">
                  <time dateTime={active.requestedAt || undefined}>
                    {requestedAtLabel}
                  </time>
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[12px] font-medium text-ink-500">
                  {t("accountDeletion.status.reason")}
                </dt>
                <dd className="mt-1 break-words text-[14px] text-ink-900">
                  {reasonLabel(active.reasonCategory, t) ||
                    t("accountDeletion.status.notAvailable")}
                </dd>
              </div>
              {active.reasonText && (
                <div className="min-w-0 sm:col-span-2">
                  <dt className="text-[12px] font-medium text-ink-500">
                    {t("accountDeletion.status.note")}
                  </dt>
                  <dd className="mt-1 whitespace-pre-wrap break-words text-[13px] leading-6 text-ink-700">
                    {active.reasonText}
                  </dd>
                </div>
              )}
            </dl>
            <p className="text-[12px] leading-5 text-ink-500">
              {t("accountDeletion.status.localTimeHint")}
            </p>

            {blocked && (blockedReason || activeBlockers.length > 0) && (
              <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-[13px] leading-5 text-rose-900">
                <p className="font-semibold">
                  {t("accountDeletion.status.blockedReason")}
                </p>
                {blockedReason && activeBlockers.length === 0 && (
                  <p className="break-words">{blockedReason}</p>
                )}
                {activeBlockers.length > 0 && (
                  <ul className="space-y-2">
                    {activeBlockers.map((blocker, index) => {
                      const key =
                        blocker.id || blocker.code || `blocker-${index}`;
                      const message = blockerMessage(blocker, t);
                      const hasAmount =
                        blocker.amount !== null &&
                        blocker.amount !== undefined &&
                        blocker.amount !== "" &&
                        Number.isFinite(Number(blocker.amount));
                      return (
                        <li key={key} className="break-words">
                          <span>{message}</span>
                          {hasAmount && (
                            <span className="ms-2 inline-flex items-center gap-1.5 text-[12px]">
                              <span className="font-medium text-rose-800">
                                {t("accountDeletion.blockers.amountLabel")}
                              </span>
                              <span className="font-semibold tabular-nums">
                                <bdi dir="ltr">
                                  {formatMoney(
                                    Number(blocker.amount),
                                    blocker.currency || "EUR",
                                  )}
                                </bdi>
                              </span>
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}

            <div className="flex flex-col gap-3 border-t border-paper-line pt-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
              <div className="min-w-0">
                {activeFinanceLink && (
                  <AccountDeletionFinanceLink
                    to={activeFinanceLink}
                    label={t("accountDeletion.providerFinanceLink")}
                  />
                )}
              </div>
              <div className="flex flex-wrap items-start gap-2">
                {blocked && (
                  <Button
                    variant="secondary"
                    onClick={() => setDialogOpen(true)}
                  >
                    {t("accountDeletion.status.resubmitButton")}
                  </Button>
                )}
                <AccountDeletionCancelButton onCancelled={handleCancelled} />
              </div>
            </div>
          </div>
        )}

        {status.state === "ready" && !active && completed && (
          <div className="p-5 sm:p-6">
            <div className="flex items-start gap-2.5 rounded-xl border border-paper-line bg-paper-subtle p-4 text-[13px] leading-6 text-ink-700">
              <Info size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
              <p className="min-w-0 break-words">
                {t("accountDeletion.status.completedBody")}
              </p>
            </div>
          </div>
        )}

        {status.state === "ready" && !active && !completed && (
          <div className="space-y-4 p-5 sm:p-6">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  size={18}
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <div className="min-w-0 space-y-2">
                  <p className="text-[13px] font-semibold leading-5">
                    {t("accountDeletion.intro.warningTitle")}
                  </p>
                  <p className="text-[13px] leading-6">
                    {t("accountDeletion.intro.warningBody")}
                  </p>
                  <ul className="space-y-2 text-[13px] leading-5">
                    {[
                      "accountDeletion.intro.bullet1",
                      "accountDeletion.intro.bullet2",
                      "accountDeletion.intro.bullet3",
                      "accountDeletion.intro.bullet4",
                    ].map((key) => (
                      <li key={key} className="flex gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-700"
                        />
                        <span className="min-w-0 break-words">{t(key)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <Button
                variant="danger-outline"
                icon={Trash2}
                onClick={() => setDialogOpen(true)}
                className="w-full sm:w-auto"
              >
                {t("accountDeletion.startButton")}
              </Button>
            </div>
          </div>
        )}
      </ProfileSection>

      <AccountDeletionDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSubmitted={handleSubmitted}
        role={role}
        gracePeriodDays={status.gracePeriodDays || 14}
      />
    </>
  );
}
