import React, { useState } from "react";
import { useLanguage, useT } from "../../i18n/index.jsx";
import {
  cancelAccountDeletion,
  getAccountDeletionErrorMessage,
} from "../../api/accountDeletionApi";
import { Button } from "../Dashboard/clientUi";

/**
 * Inline two-step confirmation for cancelling a pending deletion request.
 * Cancellation is immediate and never needs a reason.
 */
export default function AccountDeletionCancelButton({
  onCancelled,
  variant = "danger-outline",
  className = "",
}) {
  const t = useT();
  const { language } = useLanguage();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const cancel = async () => {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const result = await cancelAccountDeletion({ locale: language });
      const updated = result?.data ?? null;
      onCancelled?.(updated);
    } catch (err) {
      setError(
        getAccountDeletionErrorMessage(
          err,
          t("accountDeletion.errors.cancel"),
        ),
      );
    } finally {
      setPending(false);
    }
  };

  if (!confirming) {
    return (
      <Button
        variant={variant}
        onClick={() => {
          setError("");
          setConfirming(true);
        }}
        className={className}
      >
        {t("accountDeletion.cancelButton")}
      </Button>
    );
  }

  return (
    <div
      role="group"
      aria-label={t("accountDeletion.cancelButton")}
      className={`min-w-0 max-w-full rounded-xl border border-rose-200 bg-rose-50 p-3 text-start text-[13px] leading-5 text-rose-900 ${className}`}
    >
      <p>{t("accountDeletion.cancelConfirmText")}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          variant="secondary"
          onClick={() => setConfirming(false)}
          disabled={pending}
        >
          {t("accountDeletion.cancelKeep")}
        </Button>
        <Button
          variant="danger"
          loading={pending}
          onClick={cancel}
          disabled={pending}
        >
          {pending
            ? t("accountDeletion.cancelling")
            : t("accountDeletion.cancelConfirm")}
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-2 font-medium text-rose-800">
          {error}
        </p>
      )}
    </div>
  );
}
