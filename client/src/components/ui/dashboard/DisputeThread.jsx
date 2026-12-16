import React from "react";
import { FileText, RotateCcw } from "lucide-react";
import { useT } from "../../../i18n";

function formatWhen(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

function AttachmentList({ attachments, t }) {
  const list = Array.isArray(attachments) ? attachments : [];
  if (list.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {list.map((attachment) => {
        const key = attachment.id || attachment.key || attachment.name;
        const label = attachment.name || t("client.disputeThread.attachment");
        if (attachment.mediaType === "image" && attachment.url) {
          return (
            <a
              key={key}
              href={attachment.url}
              target="_blank"
              rel="noreferrer noopener"
              title={label}
              className="block"
            >
              <img
                src={attachment.url}
                alt={label}
                className="h-20 w-20 rounded-lg border border-ink-200 object-cover"
              />
            </a>
          );
        }
        return (
          <a
            key={key}
            href={attachment.url || undefined}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-xs text-ink-600 hover:text-ink-900"
          >
            <FileText size={13} className="shrink-0" aria-hidden="true" />
            <span className="max-w-[200px] truncate">{label}</span>
          </a>
        );
      })}
    </div>
  );
}

const RESOLUTION_KEYS = {
  buyer_won: "client.resolution.buyerWon",
  provider_won: "client.resolution.providerWon",
  partial_refund: "client.resolution.partialRefund",
  cancelled: "client.status.cancelled",
};

function resolutionLabel(resolution, t) {
  if (!resolution) return "";
  const key = RESOLUTION_KEYS[resolution];
  if (key) {
    const translated = t(key);
    if (translated && translated !== key) return translated;
  }
  return String(resolution).replace(/_/g, " ");
}

function fallbackEvents(dispute) {
  if (!dispute) return [];
  const events = [];
  if (dispute.description || (dispute.clientAttachments || []).length > 0) {
    events.push({
      id: "fallback-opened",
      type: "opened",
      actor: "client",
      at: dispute.createdAt,
      text: dispute.description,
      attachments: dispute.clientAttachments || [],
    });
  }
  if (
    dispute.clientResponse ||
    (dispute.clientResponseAttachments || []).length > 0
  ) {
    events.push({
      id: "fallback-client-reply",
      type: "client_reply",
      actor: "client",
      at: dispute.updatedAt,
      text: dispute.clientResponse,
      attachments: dispute.clientResponseAttachments || [],
    });
  }
  if (
    dispute.providerResponse ||
    (dispute.providerResponseAttachments || []).length > 0
  ) {
    events.push({
      id: "fallback-provider-response",
      type: "provider_response",
      actor: "provider",
      at: dispute.updatedAt,
      text: dispute.providerResponse,
      attachments: dispute.providerResponseAttachments || [],
    });
  }
  if (dispute.resolution) {
    events.push({
      id: "fallback-resolved",
      type: "resolved",
      actor: "admin",
      at: dispute.resolvedAt || dispute.updatedAt,
      text: dispute.resolutionNote,
      meta: {
        resolution: dispute.resolution,
        refundAmount: dispute.resolutionAmount,
      },
    });
  }
  return events;
}

export default function DisputeThread({ dispute, history = null }) {
  const t = useT();
  const source =
    Array.isArray(history) && history.length > 0
      ? history
      : Array.isArray(dispute?.history) && dispute.history.length > 0
        ? dispute.history
        : fallbackEvents(dispute);
  if (source.length === 0) return null;

  const labelFor = (event) => {
    const key = `client.disputeThread.${event.type}`;
    const translated = t(key);
    if (translated && translated !== key) return translated;
    return t("client.disputeThread.update");
  };

  return (
    <ol className="space-y-2" aria-label={t("client.disputeThread.title")}>
      {source.map((event, index) => {
        const meta = event.meta || {};
        const resolution =
          meta.resolution || (event.type === "resolved" ? meta.resolution : null);
        const previousResolution = meta.previousResolution;
        return (
          <li
            key={event.id || `${event.type}-${event.at || index}`}
            className="rounded-xl border border-ink-200 bg-ink-50/60 p-3 text-sm text-ink-700"
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-500">
              <span className="font-semibold text-ink-900">
                {labelFor(event)}
              </span>
              {event.actor && (
                <span className="capitalize">
                  {t(`client.disputeThread.actor.${event.actor}`)}
                </span>
              )}
              {event.at && <span>{formatWhen(event.at)}</span>}
              {event.type === "reopened" && (
                <RotateCcw size={12} aria-hidden="true" />
              )}
            </div>
            {event.type === "reopened" && previousResolution && (
              <p className="mt-1 text-xs text-ink-600">
                {t("client.disputeThread.previousOutcome", {
                  outcome: resolutionLabel(previousResolution, t),
                })}
              </p>
            )}
            {resolution && event.type === "resolved" && (
              <p className="mt-1 text-xs font-semibold text-ink-800">
                {t("client.disputeThread.outcome", {
                  outcome: resolutionLabel(resolution, t),
                })}
              </p>
            )}
            {meta.refundAmount !== null &&
              meta.refundAmount !== undefined && (
                <p className="mt-1 text-xs text-ink-700">
                  {t("client.disputeThread.refundAmount", {
                    amount: Number(meta.refundAmount).toFixed(2),
                  })}
                </p>
              )}
            {event.text && (
              <p className="mt-1.5 whitespace-pre-line leading-6 text-ink-700">
                {event.text}
              </p>
            )}
            <AttachmentList attachments={event.attachments} t={t} />
          </li>
        );
      })}
    </ol>
  );
}
