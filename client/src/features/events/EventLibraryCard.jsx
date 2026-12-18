import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Clock, ExternalLink, Play, Video } from "lucide-react";
import { useT } from "../../i18n";
import {
  eventDateLabel,
  eventHasRecording,
  eventHostName,
  eventTimeLabel,
  formatEventDate,
} from "./eventUtils";
import { RecordingProviderBadge } from "./RecordingQuickAdd";

export default function EventLibraryCard({ event, linkToEvent = true }) {
  const t = useT();
  const [imageFailed, setImageFailed] = useState(false);
  const url = eventHasRecording(event) ? event.recordingUrl : "";
  const host = eventHostName(event);
  const publishedDate = event.recordingPublishedAt
    ? formatEventDate(event.recordingPublishedAt)
    : "";

  return (
    <article className="ga-card flex flex-col gap-4 p-4 sm:flex-row">
      <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl border border-paper-line bg-paper-subtle sm:h-24 sm:w-40">
        {event.thumbnail && !imageFailed ? (
          <img
            src={event.thumbnail}
            alt={t("public.events.coverAlt", "Cover for {title}", {
              title: event.title,
            })}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-ink-400">
            <Video className="h-6 w-6" aria-hidden="true" />
          </div>
        )}
        {url && (
          <span
            className="absolute inset-0 flex items-center justify-center bg-ink-950/35"
            aria-hidden="true"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-solid text-on-solid">
              <Play className="h-4 w-4" aria-hidden="true" />
            </span>
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-[15px] font-semibold leading-snug text-ink-950">
            {linkToEvent ? (
              <Link
                to={`/events/${event.id}`}
                className="hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
              >
                {event.title}
              </Link>
            ) : (
              event.title
            )}
          </h3>
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[12px] font-semibold ${
              url
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >
            {url
              ? t("provider.eventLibrary.recorded", "Recording available")
              : t(
                  "provider.eventLibrary.recordingPendingBadge",
                  "Recording pending",
                )}
            {url && publishedDate
              ? ` · ${t("provider.eventLibrary.publishedOn", "published {date}", {
                  date: publishedDate,
                })}`
              : ""}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-500">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            {eventDateLabel(event)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {eventTimeLabel(event)}
          </span>
          <span>
            {t("provider.eventLibrary.host", "Host: {host}", { host })}
          </span>
        </div>

        {event.description && (
          <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-ink-600">
            {event.description}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-3">
          {url ? (
            <>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-solid px-4 text-[13px] font-semibold text-on-solid transition-colors hover:bg-solid-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
              >
                {t("provider.eventLibrary.openRecording", "Watch recording")}
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <RecordingProviderBadge url={url} t={t} />
            </>
          ) : (
            <p
              role="note"
              className="rounded-lg border border-paper-line bg-paper-subtle px-3 py-2 text-[12px] leading-relaxed text-ink-500"
            >
              {t(
                "provider.eventLibrary.recordingPending",
                "The recording will appear here once it is published.",
              )}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
