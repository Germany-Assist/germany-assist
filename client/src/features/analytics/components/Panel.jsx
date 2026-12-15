import React from "react";
import {
  Card,
  CardHeader,
  ErrorState,
  LoadingState,
} from "../../Dashboard/clientUi";
import { useT } from "../../../i18n";

/**
 * Shared chart/table container with consistent loading, empty and error states.
 */
export function Panel({
  title,
  description,
  actions,
  loading = false,
  error = null,
  onRetry,
  empty = false,
  emptyMessage,
  children,
  className = "",
  bodyClassName = "p-5",
}) {
  const t = useT();
  return (
    <Card className={`min-w-0 ${className}`}>
      {(title || actions) && (
        <CardHeader title={title} description={description} actions={actions} />
      )}
      <div className={bodyClassName}>
        {loading ? (
          <LoadingState rows={3} label={t("analytics.common.loading")} />
        ) : error ? (
          <ErrorState
            title={t("analytics.common.errorTitle", "Could not load this panel")}
            message={
              error?.response?.data?.message ||
              error?.message ||
              t("analytics.common.errorBody", "Please try again.")
            }
            onRetry={onRetry}
          />
        ) : empty ? (
          <div className="flex min-h-40 items-center justify-center rounded-xl border border-dashed border-paper-line px-4 text-center text-sm text-ink-500">
            {emptyMessage || t("analytics.common.noData", "No data for this period yet")}
          </div>
        ) : (
          children
        )}
      </div>
    </Card>
  );
}

export default Panel;
