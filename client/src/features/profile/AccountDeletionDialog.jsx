import React, {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  RefreshCw,
  X,
} from "lucide-react";
import ModalPortal from "../../components/ui/ModalPortal";
import { useDialogA11y } from "../../components/ui/useDialogA11y";
import { useLanguage, useT } from "../../i18n/index.jsx";
import {
  getAccountDeletionBlockers,
  getAccountDeletionErrorMessage,
  getAccountDeletionPrecheck,
  requestAccountDeletion,
  requestFinalBalanceWithdrawal,
  sendAccountDeletionReauthCode,
} from "../../api/accountDeletionApi";
import {
  Button,
  Field,
  InlineNotice,
  Input,
  Skeleton,
  Textarea,
  cx,
  formatDateTime,
  formatMoney,
} from "../Dashboard/clientUi";
import AccountDeletionFinanceLink from "./AccountDeletionFinanceLink";
import {
  REASON_OPTIONS,
  blockerMessage,
  envelopeData,
  extractCreatedRequest,
  isFinanceLinkLike,
  isProviderRole,
  normalizeBlockers,
  previewDeletionDate,
  reasonLabel,
} from "./AccountDeletionShared";

const STEPS = [
  { key: "reason", labelKey: "accountDeletion.step1.label" },
  { key: "blockers", labelKey: "accountDeletion.step2.label" },
  { key: "confirm", labelKey: "accountDeletion.step3.label" },
  { key: "review", labelKey: "accountDeletion.step4.label" },
];

const REASON_ERROR_IDS = {
  reasonCategory: "account-deletion-reason-error",
};

const ACK_ERROR_ID = "account-deletion-ack-error";

export default function AccountDeletionDialog({
  open,
  onClose,
  onSubmitted,
  role = "client",
  gracePeriodDays = 14,
}) {
  const t = useT();
  const { language } = useLanguage();
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef(null);
  const bodyRef = useRef(null);
  const stepHeadingRef = useRef(null);
  const precheckRequestRef = useRef(0);
  const initialStepRef = useRef(true);

  const [step, setStep] = useState(1);
  const [reasonCategory, setReasonCategory] = useState("");
  const [reasonText, setReasonText] = useState("");
  const [confirmationPhrase, setConfirmationPhrase] = useState("");
  const [acks, setAcks] = useState({
    gracePeriod: false,
    immediateDeactivation: false,
    financialRecordsRetained: false,
  });
  const [reauth, setReauth] = useState({
    password: "",
    emailCode: "",
    totpCode: "",
  });
  const [errors, setErrors] = useState({});
  const [precheck, setPrecheck] = useState({ status: "idle", data: null });
  const [blockersOverride, setBlockersOverride] = useState(null);
  const [stepNotice, setStepNotice] = useState(null);
  const [codeState, setCodeState] = useState({
    sending: false,
    sent: false,
    error: "",
    message: "",
  });
  const [withdrawState, setWithdrawState] = useState({
    busy: false,
    requested: false,
    error: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const loadPrecheck = useCallback(async () => {
    const requestId = ++precheckRequestRef.current;
    setPrecheck({ status: "loading", data: null });
    setBlockersOverride(null);
    setStepNotice(null);
    try {
      const result = await getAccountDeletionPrecheck();
      if (requestId !== precheckRequestRef.current) return;
      const data = envelopeData(result);
      const looksValid =
        data &&
        (Array.isArray(data.blockers) ||
          data.eligibility ||
          data.reAuth ||
          data.finalBalanceWithdrawal);
      if (!looksValid) {
        setPrecheck({ status: "error", data: null });
        return;
      }
      setPrecheck({ status: "ready", data });
    } catch {
      if (requestId !== precheckRequestRef.current) return;
      setPrecheck({ status: "error", data: null });
    }
  }, []);

  const resetDialogState = useCallback(() => {
    setStep(1);
    setReasonCategory("");
    setReasonText("");
    setConfirmationPhrase("");
    setAcks({
      gracePeriod: false,
      immediateDeactivation: false,
      financialRecordsRetained: false,
    });
    setReauth({ password: "", emailCode: "", totpCode: "" });
    setErrors({});
    setPrecheck({ status: "idle", data: null });
    setBlockersOverride(null);
    setStepNotice(null);
    setCodeState({ sending: false, sent: false, error: "", message: "" });
    setWithdrawState({
      busy: false,
      requested: false,
      error: "",
      message: "",
    });
    setSubmitting(false);
    setSubmitError("");
  }, []);

  useEffect(() => {
    if (!open) {
      precheckRequestRef.current += 1;
      resetDialogState();
      return;
    }
    resetDialogState();
    loadPrecheck();
  }, [open, loadPrecheck, resetDialogState]);

  useEffect(() => {
    if (!open) {
      initialStepRef.current = true;
      return;
    }
    if (initialStepRef.current) {
      initialStepRef.current = false;
      return;
    }
    stepHeadingRef.current?.focus?.({ preventScroll: true });
    if (bodyRef.current && typeof bodyRef.current.scrollTo === "function") {
      bodyRef.current.scrollTo({ top: 0 });
    }
  }, [step, open]);

  const requestClose = () => {
    if (submitting) return;
    onClose?.();
  };

  useDialogA11y(open, requestClose, dialogRef);

  if (!open) return null;

  const precheckData = precheck.data;
  const blockers = blockersOverride ?? normalizeBlockers(precheckData?.blockers);
  const eligibility = precheckData?.eligibility || {};
  const recentLockRaw = eligibility.recentAuthLockUntil;
  const recentLockTime = recentLockRaw
    ? new Date(recentLockRaw).getTime()
    : Number.NaN;
  const recentLockActive =
    Number.isFinite(recentLockTime) && recentLockTime > Date.now();
  const eligibilityBlocked =
    eligibility.canRequest === false || recentLockActive;
  const canProceed =
    precheck.status === "ready" && blockers.length === 0 && !eligibilityBlocked;

  const reAuth = precheckData?.reAuth;
  const hasReAuthInfo =
    reAuth && typeof reAuth === "object" && !Array.isArray(reAuth);
  const requiresPassword = hasReAuthInfo
    ? Boolean(reAuth.requiresPassword)
    : true;
  const requiresEmailCode = hasReAuthInfo
    ? Boolean(reAuth.requiresEmailCode)
    : false;
  const requiresTotp = hasReAuthInfo ? Boolean(reAuth.requiresTotp) : false;
  const hasAnyReauth = requiresPassword || requiresEmailCode || requiresTotp;

  const availableBalanceNumber = Number(precheckData?.availableBalance);
  const currency = precheckData?.currency || "EUR";
  const hasAvailableBalance =
    Number.isFinite(availableBalanceNumber) && availableBalanceNumber > 0;
  const finalBalance = precheckData?.finalBalanceWithdrawal || {};
  const finalBalanceEligible =
    Boolean(finalBalance.eligible) &&
    hasAvailableBalance &&
    availableBalanceNumber < 50;
  const finalBalanceAmount = Number(
    finalBalance.amount ?? precheckData?.availableBalance ?? 0,
  );
  const finalBalanceCurrency = finalBalance.currency || currency;
  const finalBalanceCanWithdraw = finalBalance.canWithdraw !== false;
  const formattedFinalBalance = formatMoney(
    finalBalanceAmount,
    finalBalanceCurrency,
  );

  const baseFinanceLink = isFinanceLinkLike(precheckData?.financeLink)
    ? precheckData.financeLink
    : null;
  const providerFinanceLink = isProviderRole(role)
    ? "/dashboard/finance"
    : null;
  const roleFinanceLink = baseFinanceLink || providerFinanceLink;
  const blockerFinanceLinks = blockers
    .map((blocker) => blocker.financeLink)
    .filter(isFinanceLinkLike);
  const topBlockerFinanceLink =
    blockerFinanceLinks[0] || roleFinanceLink || null;
  const showFinalBalanceFinanceLink =
    Boolean(roleFinanceLink) &&
    (blockers.length === 0 || topBlockerFinanceLink !== roleFinanceLink);

  const clearError = (key) => {
    setErrors((current) => {
      if (!current[key]) return current;
      return { ...current, [key]: "" };
    });
  };

  const validateStep1 = () => {
    const next = {};
    if (!reasonCategory) {
      next.reasonCategory = t("accountDeletion.reason.required");
    }
    if (reasonCategory === "other" && !reasonText.trim()) {
      next.reasonText = t("accountDeletion.reason.noteRequiredError");
    } else if (reasonText.length > 500) {
      next.reasonText = t("accountDeletion.reason.noteTooLong");
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const validateStep3 = () => {
    const next = {};
    const requiredPhrase = t("accountDeletion.confirm.phrase");
    if (confirmationPhrase.trim() !== requiredPhrase) {
      next.confirmationPhrase = t("accountDeletion.confirm.phraseMismatch");
    }
    if (
      !acks.gracePeriod ||
      !acks.immediateDeactivation ||
      !acks.financialRecordsRetained
    ) {
      next.acknowledgements = t("accountDeletion.confirm.ackError");
    }
    if (requiresPassword && !reauth.password) {
      next.password = t("accountDeletion.confirm.passwordRequired");
    }
    if (requiresEmailCode && !reauth.emailCode.trim()) {
      next.emailCode = t("accountDeletion.confirm.emailCodeRequired");
    }
    if (requiresTotp) {
      const code = reauth.totpCode.trim();
      if (!code) {
        next.totpCode = t("accountDeletion.confirm.totpRequired");
      } else if (!/^\d{6}$/.test(code)) {
        next.totpCode = t("accountDeletion.confirm.totpFormat");
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleNext = () => {
    if (submitting) return;
    if (step === 1) {
      if (!validateStep1()) return;
      setErrors({});
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!canProceed) return;
      setErrors({});
      setStep(3);
      return;
    }
    if (step === 3) {
      if (!validateStep3()) return;
      setErrors({});
      setStep(4);
    }
  };

  const handleBack = () => {
    if (submitting || step <= 1) return;
    setSubmitError("");
    setErrors({});
    setStep((current) => Math.max(1, current - 1));
  };

  const handleSendCode = async () => {
    if (codeState.sending) return;
    setCodeState({ sending: true, sent: false, error: "", message: "" });
    try {
      await sendAccountDeletionReauthCode({ locale: language });
      setCodeState({
        sending: false,
        sent: true,
        error: "",
        message: t("accountDeletion.confirm.codeSent"),
      });
    } catch (err) {
      setCodeState({
        sending: false,
        sent: false,
        error: getAccountDeletionErrorMessage(
          err,
          t("accountDeletion.confirm.codeSendError"),
        ),
        message: "",
      });
    }
  };

  const handleFinalWithdrawal = async () => {
    if (withdrawState.busy || withdrawState.requested) return;
    const amount = Number(finalBalanceAmount);
    if (!Number.isFinite(amount) || amount <= 0) return;
    setWithdrawState({ busy: true, requested: false, error: "", message: "" });
    try {
      await requestFinalBalanceWithdrawal(amount);
      setWithdrawState({
        busy: false,
        requested: true,
        error: "",
        message: t("accountDeletion.blockers.finalBalanceRequested"),
      });
      await loadPrecheck();
    } catch (err) {
      setWithdrawState({
        busy: false,
        requested: false,
        error: getAccountDeletionErrorMessage(
          err,
          t("accountDeletion.blockers.finalBalanceError"),
        ),
        message: "",
      });
    }
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const payload = {
        reasonCategory,
        reasonText: reasonText.trim(),
        confirmationPhrase: confirmationPhrase.trim(),
        acknowledgements: {
          gracePeriod: Boolean(acks.gracePeriod),
          immediateDeactivation: Boolean(acks.immediateDeactivation),
          financialRecordsRetained: Boolean(acks.financialRecordsRetained),
        },
        locale: language,
      };
      if (requiresPassword) payload.password = reauth.password;
      if (requiresEmailCode) payload.emailCode = reauth.emailCode.trim();
      if (requiresTotp) payload.totpCode = reauth.totpCode.trim();
      const result = await requestAccountDeletion(payload);
      const created = extractCreatedRequest(result);
      onSubmitted?.(created);
    } catch (err) {
      const serverBlockers = normalizeBlockers(
        getAccountDeletionBlockers(err),
      );
      if (serverBlockers.length > 0) {
        setBlockersOverride(serverBlockers);
        setStepNotice({
          tone: "warning",
          message: getAccountDeletionErrorMessage(
            err,
            t("accountDeletion.errors.blocked"),
          ),
        });
        setStep(2);
      } else {
        setSubmitError(
          getAccountDeletionErrorMessage(
            err,
            t("accountDeletion.errors.submit"),
          ),
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const requiredPhrase = t("accountDeletion.confirm.phrase");
  const previewIso = previewDeletionDate(gracePeriodDays);
  const previewLabel = formatDateTime(
    previewIso,
    t("accountDeletion.status.notAvailable"),
  );

  const renderConsequences = () => (
    <ul className="space-y-2 text-[13px] leading-5 text-ink-600">
      {[
        "accountDeletion.intro.bullet1",
        "accountDeletion.intro.bullet2",
        "accountDeletion.intro.bullet3",
        "accountDeletion.intro.bullet4",
      ].map((key) => (
        <li key={key} className="flex gap-2">
          <span
            aria-hidden="true"
            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ink-400"
          />
          <span className="min-w-0 break-words">{t(key)}</span>
        </li>
      ))}
    </ul>
  );

  const renderStep1 = () => (
    <div className="space-y-5">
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
            {renderConsequences()}
          </div>
        </div>
      </div>

      <fieldset
        className="space-y-2"
        aria-describedby={
          errors.reasonCategory ? REASON_ERROR_IDS.reasonCategory : undefined
        }
      >
        <legend className="text-[13px] font-medium text-ink-900">
          {t("accountDeletion.reason.label")}
          <span className="ms-1 text-rose-600" aria-hidden="true">
            *
          </span>
        </legend>
        <div className="space-y-1.5">
          {REASON_OPTIONS.map((option, index) => {
            const id = `account-deletion-reason-${option}`;
            return (
              <label
                key={option}
                htmlFor={id}
                className={cx(
                  "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-[13px] transition motion-reduce:transition-none",
                  reasonCategory === option
                    ? "border-brand-600 bg-brand-50 text-ink-950"
                    : "border-ink-300 bg-white text-ink-700 hover:border-brand-600",
                )}
              >
                <input
                  id={id}
                  type="radio"
                  name="account-deletion-reason"
                  value={option}
                  checked={reasonCategory === option}
                  data-autofocus={index === 0 ? true : undefined}
                  onChange={(event) => {
                    setReasonCategory(event.target.value);
                    clearError("reasonCategory");
                  }}
                  className="h-4 w-4 shrink-0 border-ink-300 text-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                />
                <span className="min-w-0 break-words">
                  {t(`accountDeletion.reason.${option}`)}
                </span>
              </label>
            );
          })}
        </div>
        {errors.reasonCategory && (
          <p
            id={REASON_ERROR_IDS.reasonCategory}
            role="alert"
            className="text-xs font-medium leading-5 text-rose-700"
          >
            {errors.reasonCategory}
          </p>
        )}
      </fieldset>

      <Field
        label={t("accountDeletion.reason.noteLabel")}
        required={reasonCategory === "other"}
        hint={
          reasonCategory === "other"
            ? t("accountDeletion.reason.noteRequired")
            : t("accountDeletion.reason.noteOptional")
        }
        error={errors.reasonText}
      >
        <Textarea
          id="account-deletion-reason-text"
          value={reasonText}
          onChange={(event) => {
            setReasonText(event.target.value.slice(0, 500));
            clearError("reasonText");
          }}
          maxLength={500}
          rows={4}
          placeholder={t("accountDeletion.reason.notePlaceholder")}
        />
      </Field>
      <p
        role="note"
        className="flex items-start gap-2 rounded-lg border border-paper-line bg-paper-subtle px-3 py-2.5 text-[12px] leading-5 text-ink-600"
      >
        <Info
          size={15}
          className="mt-0.5 shrink-0 text-ink-500"
          aria-hidden="true"
        />
        <span className="min-w-0 break-words">
          {t("accountDeletion.reason.sensitiveWarning")}
        </span>
      </p>
      <p
        className="text-end text-[12px] tabular-nums text-ink-500"
        aria-live="polite"
      >
        {t("accountDeletion.reason.counter", { count: reasonText.length })}
      </p>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-5">
      {withdrawState.message && (
        <InlineNotice tone="success">{withdrawState.message}</InlineNotice>
      )}
      {withdrawState.error && (
        <InlineNotice tone="error">{withdrawState.error}</InlineNotice>
      )}

      {precheck.status === "loading" && (
        <div
          role="status"
          aria-live="polite"
          className="space-y-3 rounded-xl border border-paper-line bg-paper-subtle p-4"
        >
          <span className="sr-only">
            {t("accountDeletion.dialog.precheckLoading")}
          </span>
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-11 w-40 rounded-lg" />
        </div>
      )}

      {precheck.status === "error" && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-[13px] leading-5 text-rose-900"
        >
          <p className="flex items-start gap-2.5">
            <AlertTriangle
              size={17}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <span>{t("accountDeletion.errors.precheck")}</span>
          </p>
          <Button
            variant="secondary"
            icon={RefreshCw}
            onClick={loadPrecheck}
            className="mt-3"
          >
            {t("common.retry")}
          </Button>
        </div>
      )}

      {precheck.status === "ready" && (
        <>
          {stepNotice?.message && (
            <InlineNotice tone={stepNotice.tone || "warning"}>
              {stepNotice.message}
            </InlineNotice>
          )}

          {recentLockActive && (
            <InlineNotice tone="warning">
              {t("accountDeletion.blockers.recentAuthLock", {
                date: formatDateTime(
                  recentLockRaw,
                  t("accountDeletion.status.notAvailable"),
                ),
              })}
            </InlineNotice>
          )}

          {eligibility.canRequest === false &&
            blockers.length === 0 &&
            !recentLockActive && (
              <InlineNotice tone="warning">
                {t("accountDeletion.blockers.notEligible")}
              </InlineNotice>
            )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            {hasAvailableBalance ? (
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-700">
                <span className="font-medium text-ink-600">
                  {t("accountDeletion.blockers.availableBalance")}
                </span>
                <span className="font-semibold tabular-nums text-ink-950">
                  <bdi dir="ltr">
                    {formatMoney(availableBalanceNumber, currency)}
                  </bdi>
                </span>
              </p>
            ) : (
              <span />
            )}
            <Button
              variant="ghost"
              icon={RefreshCw}
              onClick={loadPrecheck}
              disabled={precheck.status !== "ready"}
            >
              {t("accountDeletion.blockers.checkAgain")}
            </Button>
          </div>

          {blockers.length === 0 ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-[13px] leading-5 text-emerald-800">
              <CheckCircle2
                size={18}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="font-semibold">
                  {t("accountDeletion.blockers.clearTitle")}
                </p>
                <p className="mt-0.5">
                  {t("accountDeletion.blockers.clearBody")}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <h4 className="text-[13px] font-semibold text-ink-950">
                {t("accountDeletion.status.blockersTitle")}
              </h4>
              <ul className="space-y-2.5">
                {blockers.map((blocker, index) => {
                  const key =
                    blocker.id || blocker.code || `blocker-${index}`;
                  const message = blockerMessage(blocker, t);
                  const hasAmount =
                    blocker.amount !== null &&
                    blocker.amount !== undefined &&
                    blocker.amount !== "" &&
                    Number.isFinite(Number(blocker.amount));
                  const blockerLink = isFinanceLinkLike(blocker.financeLink)
                    ? blocker.financeLink
                    : null;
                  return (
                    <li
                      key={key}
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] leading-5 text-rose-900"
                    >
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle
                          size={16}
                          className="mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <p className="break-words font-medium">{message}</p>
                          {hasAmount && (
                            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px]">
                              <span className="font-medium text-rose-800">
                                {t("accountDeletion.blockers.amountLabel")}
                              </span>
                              <span className="font-semibold tabular-nums">
                                <bdi dir="ltr">
                                  {formatMoney(
                                    Number(blocker.amount),
                                    blocker.currency || currency,
                                  )}
                                </bdi>
                              </span>
                            </p>
                          )}
                          {blockerLink &&
                            blockerLink !== topBlockerFinanceLink && (
                              <AccountDeletionFinanceLink
                                to={blockerLink}
                                label={t(
                                  "accountDeletion.blockers.openFinance",
                                )}
                              />
                            )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {topBlockerFinanceLink && (
                <AccountDeletionFinanceLink
                  to={topBlockerFinanceLink}
                  label={t("accountDeletion.blockers.openFinance")}
                />
              )}
            </div>
          )}

          {finalBalanceEligible && (
            <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
              <div className="flex flex-col gap-1">
                <p className="text-[13px] font-semibold">
                  {t("accountDeletion.blockers.finalBalanceTitle")}
                </p>
                <p className="text-[15px] font-semibold tabular-nums text-ink-950">
                  <bdi dir="ltr">{formattedFinalBalance}</bdi>
                </p>
                <p className="text-[13px] leading-5">
                  {t("accountDeletion.blockers.finalBalanceBody")}
                </p>
              </div>
              {!finalBalanceCanWithdraw && (
                <p className="text-[12px] leading-5 text-amber-900">
                  {t("accountDeletion.blockers.finalBalanceNoPayout")}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  variant="secondary"
                  loading={withdrawState.busy}
                  disabled={
                    withdrawState.busy ||
                    withdrawState.requested ||
                    !finalBalanceCanWithdraw
                  }
                  onClick={handleFinalWithdrawal}
                >
                  {withdrawState.busy
                    ? t("accountDeletion.blockers.finalBalanceRequesting")
                    : t("accountDeletion.blockers.finalBalanceButton")}
                </Button>
                {showFinalBalanceFinanceLink && (
                  <AccountDeletionFinanceLink
                    to={roleFinanceLink}
                    label={t("accountDeletion.blockers.openFinance")}
                  />
                )}
              </div>
            </div>
          )}

          {precheck.status === "ready" && !canProceed && blockers.length > 0 && (
            <p role="status" className="text-[12px] leading-5 text-ink-500">
              {t("accountDeletion.blockers.nextDisabled")}
            </p>
          )}
          {precheck.status === "ready" &&
            !canProceed &&
            blockers.length === 0 && (
              <p role="status" className="text-[12px] leading-5 text-ink-500">
                {t("accountDeletion.blockers.nextDisabled")}
              </p>
            )}
        </>
      )}
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-5">
      <section aria-labelledby="account-deletion-phrase-heading" className="space-y-2.5">
        <h4
          id="account-deletion-phrase-heading"
          className="text-[13px] font-semibold text-ink-950"
        >
          {t("accountDeletion.confirm.phraseTitle")}
        </h4>
        <p className="text-[13px] leading-5 text-ink-600">
          {t("accountDeletion.confirm.phraseHint", {
            phrase: requiredPhrase,
          })}
        </p>
        <p className="select-all rounded-lg border border-paper-line bg-paper-subtle px-3.5 py-2.5 text-center text-[15px] font-semibold tracking-[0.04em] text-ink-950">
          {requiredPhrase}
        </p>
        <Field
          label={t("accountDeletion.confirm.phraseLabel")}
          required
          error={errors.confirmationPhrase}
        >
          <Input
            id="account-deletion-confirmation-phrase"
            value={confirmationPhrase}
            onChange={(event) => {
              setConfirmationPhrase(event.target.value);
              clearError("confirmationPhrase");
            }}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
          />
        </Field>
      </section>

      <fieldset
        className="space-y-2.5 border-t border-paper-line pt-5"
        aria-describedby={errors.acknowledgements ? ACK_ERROR_ID : undefined}
      >
        <legend className="text-[13px] font-semibold text-ink-950">
          {t("accountDeletion.confirm.ackTitle")}
        </legend>
        <div className="space-y-1">
          {[
            {
              key: "gracePeriod",
              id: "account-deletion-ack-grace",
              labelKey: "accountDeletion.confirm.ackGrace",
            },
            {
              key: "immediateDeactivation",
              id: "account-deletion-ack-deactivation",
              labelKey: "accountDeletion.confirm.ackDeactivation",
            },
            {
              key: "financialRecordsRetained",
              id: "account-deletion-ack-financial",
              labelKey: "accountDeletion.confirm.ackFinancial",
            },
          ].map((item) => (
            <label
              key={item.key}
              htmlFor={item.id}
              className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg px-1 py-2 text-[13px] leading-5 text-ink-700"
            >
              <input
                id={item.id}
                type="checkbox"
                checked={Boolean(acks[item.key])}
                onChange={(event) => {
                  const checked = event.target.checked;
                  setAcks((current) => ({
                    ...current,
                    [item.key]: checked,
                  }));
                  clearError("acknowledgements");
                }}
                className="mt-0.5 h-5 w-5 shrink-0 rounded border-ink-300 text-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
              />
              <span className="min-w-0 break-words">{t(item.labelKey)}</span>
            </label>
          ))}
        </div>
        {errors.acknowledgements && (
          <p
            id={ACK_ERROR_ID}
            role="alert"
            className="text-xs font-medium leading-5 text-rose-700"
          >
            {errors.acknowledgements}
          </p>
        )}
      </fieldset>

      {hasAnyReauth && (
        <fieldset className="space-y-4 border-t border-paper-line pt-5">
          <legend className="text-[13px] font-semibold text-ink-950">
            {t("accountDeletion.confirm.reauthTitle")}
          </legend>

          {requiresPassword && (
            <Field
              label={t("accountDeletion.confirm.passwordLabel")}
              hint={t("accountDeletion.confirm.passwordHint")}
              required
              error={errors.password}
            >
              <Input
                id="account-deletion-password"
                type="password"
                autoComplete="current-password"
                value={reauth.password}
                onChange={(event) => {
                  setReauth((current) => ({
                    ...current,
                    password: event.target.value,
                  }));
                  clearError("password");
                }}
              />
            </Field>
          )}

          {requiresEmailCode && (
            <div className="space-y-2.5">
              <Field
                label={t("accountDeletion.confirm.emailCodeLabel")}
                hint={t("accountDeletion.confirm.emailCodeHint")}
                required
                error={errors.emailCode}
              >
                <Input
                  id="account-deletion-email-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={reauth.emailCode}
                  onChange={(event) => {
                    setReauth((current) => ({
                      ...current,
                      emailCode: event.target.value,
                    }));
                    clearError("emailCode");
                  }}
                />
              </Field>
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  variant="secondary"
                  loading={codeState.sending}
                  disabled={codeState.sending}
                  onClick={handleSendCode}
                >
                  {codeState.sending
                    ? t("accountDeletion.confirm.sendingCode")
                    : codeState.sent
                      ? t("accountDeletion.confirm.resendCode")
                      : t("accountDeletion.confirm.sendCode")}
                </Button>
                {codeState.message && (
                  <p
                    role="status"
                    className="text-xs font-medium text-emerald-700"
                  >
                    {codeState.message}
                  </p>
                )}
              </div>
              {codeState.error && (
                <p role="alert" className="text-xs font-medium text-rose-700">
                  {codeState.error}
                </p>
              )}
            </div>
          )}

          {requiresTotp && (
            <Field
              label={t("accountDeletion.confirm.totpLabel")}
              hint={t("accountDeletion.confirm.totpHint")}
              required
              error={errors.totpCode}
            >
              <Input
                id="account-deletion-totp"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={reauth.totpCode}
                onChange={(event) => {
                  setReauth((current) => ({
                    ...current,
                    totpCode: event.target.value.replace(/\s+/g, ""),
                  }));
                  clearError("totpCode");
                }}
              />
            </Field>
          )}
        </fieldset>
      )}
    </div>
  );

  const renderStep4 = () => (
    <div className="space-y-5">
      <section aria-labelledby="account-deletion-summary-heading">
        <h4
          id="account-deletion-summary-heading"
          className="text-[13px] font-semibold text-ink-950"
        >
          {t("accountDeletion.review.summaryTitle")}
        </h4>
        <dl className="mt-3 grid gap-4 rounded-xl border border-paper-line bg-paper-subtle p-4 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-[12px] font-medium text-ink-500">
              {t("accountDeletion.review.reason")}
            </dt>
            <dd className="mt-1 break-words text-[14px] font-medium text-ink-950">
              {reasonLabel(reasonCategory, t)}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[12px] font-medium text-ink-500">
              {t("accountDeletion.review.deletionDate")}
            </dt>
            <dd className="mt-1 text-[14px] font-medium text-ink-950">
              <time dateTime={previewIso}>{previewLabel}</time>
            </dd>
            <p className="mt-1 text-[12px] leading-5 text-ink-500">
              {t("accountDeletion.review.deletionDateHint")}
            </p>
          </div>
          <div className="min-w-0 sm:col-span-2">
            <dt className="text-[12px] font-medium text-ink-500">
              {t("accountDeletion.review.note")}
            </dt>
            <dd className="mt-1 whitespace-pre-wrap break-words text-[14px] leading-6 text-ink-800">
              {reasonText.trim() || t("accountDeletion.review.noNote")}
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="account-deletion-next-heading">
        <h4
          id="account-deletion-next-heading"
          className="text-[13px] font-semibold text-ink-950"
        >
          {t("accountDeletion.review.consequencesTitle")}
        </h4>
        <ul className="mt-2 space-y-2 text-[13px] leading-5 text-ink-600">
          {[
            "accountDeletion.review.consequence1",
            "accountDeletion.review.consequence2",
            "accountDeletion.review.consequence3",
            "accountDeletion.review.consequence4",
          ].map((key) => (
            <li key={key} className="flex gap-2">
              <span
                aria-hidden="true"
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ink-400"
              />
              <span className="min-w-0 break-words">{t(key)}</span>
            </li>
          ))}
        </ul>
      </section>

      {submitError && <InlineNotice tone="error">{submitError}</InlineNotice>}
    </div>
  );

  return (
    <ModalPortal>
      <div
        className="ga-modal-overlay fixed inset-0 z-[200] flex items-start justify-center overflow-y-auto bg-ink-950/60 p-3 sm:p-6"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) requestClose();
        }}
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={descriptionId}
          tabIndex={-1}
          className="flex max-h-[calc(100dvh-24px)] w-full max-w-[640px] flex-col overflow-hidden rounded-2xl border border-paper-line bg-white shadow-lift outline-none sm:max-h-[calc(100dvh-48px)]"
        >
          <div className="flex shrink-0 items-start gap-3 border-b border-paper-line px-5 py-4 sm:px-6">
            <div className="min-w-0 flex-1">
              <h2
                id={titleId}
                className="text-[17px] font-semibold tracking-[-0.01em] text-ink-950"
              >
                {t("accountDeletion.dialog.title")}
              </h2>
              <p
                id={descriptionId}
                className="mt-1 text-[13px] leading-5 text-ink-500"
              >
                {t("accountDeletion.dialog.description")}
              </p>
            </div>
            <button
              type="button"
              onClick={requestClose}
              disabled={submitting}
              aria-label={t("accountDeletion.dialog.close")}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink-300 bg-white text-ink-600 transition hover:border-brand-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <nav
            aria-label={t("accountDeletion.steps.ariaLabel")}
            className="shrink-0 border-b border-paper-line bg-paper-subtle px-5 py-3 sm:px-6"
          >
            <p className="sr-only">
              {t("accountDeletion.steps.progress", {
                current: step,
                total: STEPS.length,
              })}
            </p>
            <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STEPS.map((item, index) => {
                const number = index + 1;
                const current = number === step;
                const complete = number < step;
                return (
                  <li
                    key={item.key}
                    aria-current={current ? "step" : undefined}
                    className="flex min-w-0 items-center gap-2"
                  >
                    <span
                      className={cx(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums",
                        current
                          ? "border-brand-700 bg-brand-50 text-brand-800"
                          : complete
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-paper-line bg-white text-ink-500",
                      )}
                    >
                      {number}
                    </span>
                    <span
                      className={cx(
                        "min-w-0 text-[12px] leading-4",
                        current
                          ? "font-semibold text-ink-950"
                          : "text-ink-500",
                      )}
                    >
                      {t(item.labelKey)}
                    </span>
                  </li>
                );
              })}
            </ol>
          </nav>

          <div
            ref={bodyRef}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6"
          >
            <h3
              ref={stepHeadingRef}
              tabIndex={-1}
              className="mb-1 text-[15px] font-semibold tracking-[-0.01em] text-ink-950 outline-none"
            >
              {t(`accountDeletion.step${step}.title`)}
            </h3>
            <p className="mb-4 text-[13px] leading-5 text-ink-500">
              {t(`accountDeletion.step${step}.description`)}
            </p>
            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}
            {step === 4 && renderStep4()}
          </div>

          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-paper-line bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            {step > 1 && (
              <Button
                variant="secondary"
                onClick={handleBack}
                disabled={submitting}
              >
                {t("common.back")}
              </Button>
            )}
            {step < 4 ? (
              <Button
                onClick={handleNext}
                disabled={step === 2 ? !canProceed : submitting}
              >
                {t("common.continue")}
              </Button>
            ) : (
              <Button
                variant="danger"
                loading={submitting}
                disabled={submitting}
                onClick={handleSubmit}
              >
                {submitting
                  ? t("accountDeletion.dialog.submitting")
                  : t("accountDeletion.dialog.submit")}
              </Button>
            )}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
