import React, { useState } from "react";
import { ChevronLeft, FileText, Image as ImageIcon, Send } from "lucide-react";
import { useLanguage, useT } from "../../../../i18n/index.jsx";
import { Modal } from "../../../updatedDashboard/ui";
import { hasCoverImage, isVideoAsset } from "../listingOptions";
import {
  formatHours,
  formatSessionDate,
  formatSessionTimeRange,
  normalizeSessions,
  sessionCountLabel,
  summarizeSessions,
} from "../../sessions";

const meetingLinkLabel = (link) => {
  if (!link) return "";
  try {
    const url = new URL(link);
    const path = url.pathname && url.pathname !== "/" ? url.pathname : "";
    return `${url.hostname}${path}`;
  } catch {
    return link;
  }
};

const formatEuro = (value) => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  return `€${amount.toLocaleString("de-DE", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

/**
 * Step 3 — review the listing the way a client will see it, then save it as a
 * draft or send it to the GA team for review.
 */
const StepReview = ({
  data,
  categories = [],
  subcategories = [],
  onBack,
  onSubmit,
  isEditMode = false,
  currentStatus = "draft",
  submitting = false,
  submitErrors = [],
}) => {
  const t = useT();
  const { language } = useLanguage();
  const [confirmLiveReview, setConfirmLiveReview] = useState(false);
  const isService = data.type === "oneTime";
  const isLive = isEditMode && currentStatus === "approved";

  const category = categories.find((item) => item.id === data.category);
  const subcategory = subcategories.find((item) => item.id === data.subcategory);
  const categoryLabel = category?.label || "—";
  const subcategoryLabel = subcategory?.label || "";

  const pricing = isService ? data.variants || [] : data.timelines || [];
  const prices = pricing
    .map((item) => Number(item.price))
    .filter((price) => Number.isFinite(price) && price > 0);
  const lowestPrice = prices.length ? Math.min(...prices) : null;

  const cover = (data.assets || []).find((asset) => !isVideoAsset(asset));

  const rows = [
    {
      label: t("service.create.review.typeRow"),
      value: isService
        ? t("service.create.type.service")
        : t("service.create.type.course"),
    },
    { label: t("service.create.review.titleRow"), value: data.title || "—" },
    {
      label: t("service.create.review.categoryRow"),
      value: subcategoryLabel
        ? `${categoryLabel} → ${subcategoryLabel}`
        : categoryLabel,
    },
    {
      label: t("service.create.review.priceRow"),
      value:
        lowestPrice === null
          ? "—"
          : `${formatEuro(lowestPrice)} ${
              isService
                ? t("service.create.review.perService")
                : t("service.create.review.perCourse")
            }`,
    },
    {
      label: t("service.create.review.modeRow"),
      value: data.deliveryMode
        ? t(`service.create.delivery.${data.deliveryMode}`)
        : "—",
    },
  ];

  if (isService) {
    const deliveryTime = Number(pricing[0]?.deliveryTime) || 0;
    rows.push({
      label: t("service.create.review.deadlineRow"),
      value: deliveryTime
        ? t("service.create.review.deadlineValue", { days: deliveryTime })
        : "—",
    });

    const sessions = normalizeSessions(data.sessions);
    const schedule = summarizeSessions(sessions);
    rows.push({
      label: t("service.create.review.sessionsRow"),
      value: schedule.sessionCount
        ? t("service.create.review.sessionsValue", {
            sessions: sessionCountLabel(schedule.sessionCount, t),
            hours: formatHours(schedule.totalMinutes),
          })
        : t("service.create.review.sessionsNone"),
    });
    if (schedule.sessionCount > 0) {
      rows.push({
        label: t("service.create.review.firstSessionRow"),
        value: `${formatSessionDate(schedule.sessions[0].date, language, {
          year: "numeric",
        })} · ${formatSessionTimeRange(schedule.sessions[0])}`,
      });
    }
    rows.push({
      label: t("service.create.review.meetingLinkRow"),
      value: data.meetingLink
        ? meetingLinkLabel(data.meetingLink)
        : t("service.create.review.none"),
    });
  } else {
    const cohort = pricing[0];
    rows.push({
      label: t("service.create.review.scheduleRow"),
      value: cohort
        ? `${cohort.label || "—"} · ${formatDate(cohort.startDate)} – ${formatDate(
            cohort.endDate,
          )} · ${t("service.create.review.seats", {
            count: Number(cohort.maxParticipants) || 0,
          })}`
        : "—",
    });

    const courseSchedule = summarizeSessions(
      pricing.flatMap((timeline) => timeline.sessions || []),
    );
    rows.push({
      label: t("service.create.review.courseSessionsRow"),
      value: courseSchedule.sessionCount
        ? t("service.create.review.courseSessionsValue", {
            sessions: sessionCountLabel(courseSchedule.sessionCount, t),
            hours: formatHours(courseSchedule.totalMinutes),
          })
        : t("service.create.review.sessionsNone"),
    });
    if (courseSchedule.sessionCount > 0) {
      const firstSession = [...courseSchedule.sessions].sort(
        (a, b) =>
          String(a.date).localeCompare(String(b.date)) ||
          String(a.start).localeCompare(String(b.start)),
      )[0];
      rows.push({
        label: t("service.create.review.firstSessionRow"),
        value: `${formatSessionDate(firstSession.date, language, {
          year: "numeric",
        })} · ${formatSessionTimeRange(firstSession)}`,
      });
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">{t("service.create.review.eyebrow")}</p>
        <h2 className="mt-3 text-2xl font-medium leading-tight tracking-[-0.02em] text-ink-950">
          {t("service.create.review.summaryTitle")}
        </h2>
        <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">
          {t("service.create.review.summarySubtitle")}
        </p>
      </div>

      <div className="grid gap-2 rounded-xl border border-paper-line bg-paper-subtle p-5">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex flex-col gap-0.5 border-b border-paper-line py-2 last:border-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
          >
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-500">
              {row.label}
            </span>
            <span className="text-[13px] font-medium text-ink-950 sm:text-right">
              {row.value}
            </span>
          </div>
        ))}

        <div className="flex flex-col gap-2 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-500">
            {t("service.create.review.thumbnailRow")}
          </span>
          {hasCoverImage(data.assets) && cover ? (
            <img
              src={cover.url}
              alt={data.title || t("service.create.review.thumbnailRow")}
              className="h-16 w-[85px] rounded-lg border border-paper-line object-cover"
            />
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[12.5px] text-ink-400">
              <ImageIcon size={14} aria-hidden="true" />
              {t("service.create.review.none")}
            </span>
          )}
        </div>
      </div>

      {submitErrors.length > 0 && (
        <div
          role="alert"
          aria-live="assertive"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800"
        >
          <p className="m-0 text-[13px] font-semibold">
            {t("service.create.review.submitErrorTitle")}
          </p>
          <p className="mt-1 text-[12px] leading-relaxed text-red-700">
            {t("service.create.review.submitErrorHint")}
          </p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-[12.5px] leading-relaxed">
            {submitErrors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="text-[12.5px] leading-relaxed text-ink-500">
        {t("service.create.review.timingHint")}
      </p>

      <div className="flex flex-col gap-3 border-t border-paper-line pt-6 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={onBack}
          aria-label={t("common.back")}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-paper-line text-ink-600 transition-colors hover:border-ink-300 hover:text-ink-950"
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={submitting}
            onClick={() => onSubmit("draft")}
            className={
              isLive
                ? "btn-primary order-1 disabled:opacity-40 sm:order-2"
                : "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-paper-line bg-white px-5 text-[13px] font-medium text-ink-700 transition-colors hover:border-ink-300 disabled:opacity-40"
            }
          >
            <FileText size={15} aria-hidden="true" />
            {isEditMode
              ? isLive
                ? t("service.create.review.saveLiveChanges")
                : t("service.create.review.saveChanges")
              : t("service.create.review.saveDraft")}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() =>
              isLive ? setConfirmLiveReview(true) : onSubmit("review")
            }
            className={
              isLive
                ? "order-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-paper-line bg-white px-5 text-[13px] font-medium text-ink-700 transition-colors hover:border-ink-300 disabled:opacity-40 sm:order-1"
                : "btn-primary disabled:opacity-40"
            }
          >
            <Send size={15} aria-hidden="true" />
            {submitting
              ? t("service.create.review.submitting")
              : isEditMode
                ? t("service.create.review.submitForReview")
                : t("service.create.review.publish")}
          </button>
        </div>
      </div>
      <Modal
        open={confirmLiveReview}
        onClose={() => !submitting && setConfirmLiveReview(false)}
        title={t("service.create.review.liveReviewTitle")}
        width={460}
      >
        <p className="m-0 text-[13px] leading-relaxed text-ink-600">
          {t("service.create.review.liveReviewBody", {
            title: data.title || t("service.create.review.titleRow"),
          })}
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            disabled={submitting}
            onClick={() => setConfirmLiveReview(false)}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-paper-line bg-white px-4 text-[13px] font-medium text-ink-700 transition-colors hover:border-ink-300 disabled:opacity-40"
          >
            {t("service.create.review.keepLive")}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              setConfirmLiveReview(false);
              onSubmit("review");
            }}
            className="btn-primary disabled:opacity-40"
          >
            <Send size={15} aria-hidden="true" />
            {submitting
              ? t("service.create.review.submitting")
              : t("service.create.review.liveReviewConfirm")}
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default StepReview;
