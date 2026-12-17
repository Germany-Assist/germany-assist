import React, { useId } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ChevronDown,
  ExternalLink,
  Mail,
  MailOpen,
} from "lucide-react";
import { formatDateTime, timeAgo } from "../updatedDashboard/ui";
import { isExternalHttpUrl } from "../../utils/safeUrl";
import {
  notificationContent,
  notificationTagLabel,
  resolveNotificationActions,
  resolveNotificationLink,
  sanitizeLegacyNotificationText,
  visualFor,
} from "./notificationViewModel";

const detailText = (value, notification) =>
  value === null || value === undefined
    ? ""
    : sanitizeLegacyNotificationText(String(value), notification);

const isMonoChip = (label, chip) =>
  Boolean(
    (chip && typeof chip === "object" && chip.mono) ||
      /^#/.test(label) ||
      /^(?:[A-Z]{2,}[- ]?)?\d{4,}$/.test(label),
  );

export function NotificationCard({
  notification,
  role,
  t,
  expanded = false,
  marking = false,
  onToggleRead,
  onToggleDetails,
  onNavigate,
}) {
  const titleId = useId();
  const detailsId = useId();
  const source = notification || {};
  const visual = visualFor(source);
  const Icon = visual.Icon;
  const link = resolveNotificationLink(source, role);
  const externalLink = Boolean(link && isExternalHttpUrl(link));
  const content = notificationContent(source, t);
  const actions = resolveNotificationActions(t, source);
  const details = Array.isArray(source.details)
    ? source.details.filter(Boolean)
    : [];
  const chips = Array.isArray(source.chips)
    ? source.chips
        .map((chip) => {
          if (typeof chip === "string") {
            return { label: chip, mono: isMonoChip(chip, null), key: "" };
          }
          if (!chip || typeof chip !== "object") return null;
          const label = chip.label ?? chip.value ?? chip.text ?? "";
          if (!label) return null;
          return {
            label: String(label),
            mono: isMonoChip(String(label), chip),
            key: chip.id || chip.key || "",
          };
        })
        .filter(Boolean)
        .slice(0, 3)
    : [];

  const createdAt = source.createdAt;
  const createdDate = createdAt ? new Date(createdAt) : null;
  const validDate = Boolean(
    createdDate && !Number.isNaN(createdDate.getTime()),
  );
  const iso = validDate ? createdDate.toISOString() : undefined;
  const absolute = validDate ? formatDateTime(createdAt) : "";
  const relative = createdAt ? timeAgo(createdAt, t) : "";
  const timeLabel = relative || absolute;

  const markLabel = source.isRead
    ? t("common.notif.actions.markUnread", "Mark as unread")
    : t("common.notif.actions.markRead", "Mark as read");
  const detailsLabel = expanded
    ? t("common.notif.actions.hideDetails", "Hide details")
    : t("common.notif.actions.details", "Details");
  const urgentLabel = t("common.notif.urgent", "Urgent");
  const tagLabelText = notificationTagLabel(t, source);

  let filledActionUsed = false;
  const renderedActions = actions.map((action, index) => {
    const tone = action.tone || "secondary";
    const filled = ["primary", "danger", "warn"].includes(tone);
    const useFilled = filled && !filledActionUsed;
    if (useFilled) filledActionUsed = true;
    const actionExternal =
      Boolean(action.external) || isExternalHttpUrl(action.link);
    const className = `ga-notif-btn${
      useFilled ? ` ga-notif-btn--${tone}` : ""
    }`;
    const key = `${action.id || action.label || "action"}-${index}`;
    const onClick = () => onNavigate?.(source);
    if (actionExternal) {
      return (
        <a
          key={key}
          href={action.link}
          target="_blank"
          rel="noopener noreferrer"
          className={className}
          onClick={onClick}
        >
          {action.label}
          <ExternalLink size={13} aria-hidden="true" />
        </a>
      );
    }
    return (
      <Link key={key} to={action.link} className={className} onClick={onClick}>
        {action.label}
      </Link>
    );
  });

  const titleContent = (
    <span id={titleId} className="ga-notif-title">
      {content.title}
      {externalLink && (
        <ExternalLink
          size={13}
          className="ga-notif-external"
          aria-hidden="true"
        />
      )}
    </span>
  );

  return (
    <article
      aria-labelledby={titleId}
      className={`ga-notif-card${source.isRead ? "" : " is-unread"}`}
      style={{
        borderInlineStartColor: source.isRead
          ? "transparent"
          : visual.tone.color,
      }}
    >
      <div className="ga-notif-card__inner">
        <span
          className="ga-notif-card__icon"
          style={{
            background: visual.tone.background,
            color: visual.tone.color,
          }}
          aria-hidden="true"
        >
          <Icon size={17} />
        </span>

        <div className="ga-notif-card__body">
          <div className="ga-notif-card__top">
            <span
              className="ga-notif-tag"
              style={{
                background: visual.tone.background,
                color: visual.tone.color,
              }}
            >
              {tagLabelText}
            </span>
            {source.isUrgent && (
              <span className="ga-notif-urgent">
                <AlertTriangle size={12} aria-hidden="true" />
                {urgentLabel}
              </span>
            )}
            {!source.isRead && (
              <span
                className="ga-notif-dot"
                style={{ background: visual.tone.color }}
                aria-hidden="true"
              />
            )}
            {timeLabel && (
              <time
                className="ga-notif-time"
                dateTime={iso}
                title={absolute || undefined}
                aria-label={absolute || undefined}
              >
                {timeLabel}
              </time>
            )}
          </div>

          {link ? (
            externalLink ? (
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="ga-notif-main"
                onClick={() => onNavigate?.(source)}
              >
                {titleContent}
              </a>
            ) : (
              <Link
                to={link}
                className="ga-notif-main"
                onClick={() => onNavigate?.(source)}
              >
                {titleContent}
              </Link>
            )
          ) : (
            <span className="ga-notif-main ga-notif-main--static">
              {titleContent}
            </span>
          )}

          {content.description && (
            <p className="ga-notif-desc">{content.description}</p>
          )}

          {chips.length > 0 && (
            <div className="ga-notif-meta">
              {chips.map((chip, index) => {
                const label = sanitizeLegacyNotificationText(
                  chip.label,
                  source,
                );
                if (!label) return null;
                return (
                  <span
                    key={`${chip.key || label}-${index}`}
                    className={`ga-notif-chip${
                      chip.mono ? " ga-notif-chip--mono" : ""
                    }`}
                  >
                    {label}
                  </span>
                );
              })}
            </div>
          )}

          {(renderedActions.length > 0 || details.length > 0) && (
            <div className="ga-notif-actions">
              {renderedActions}
              {details.length > 0 && (
                <button
                  type="button"
                  className="ga-notif-btn ga-notif-details-toggle"
                  aria-expanded={Boolean(expanded)}
                  aria-controls={detailsId}
                  onClick={() => onToggleDetails?.(source.id)}
                >
                  {detailsLabel}
                  <ChevronDown size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          className="ga-notif-read"
          onClick={() => onToggleRead?.(source)}
          aria-label={markLabel}
          title={markLabel}
          disabled={Boolean(marking)}
          aria-busy={marking ? "true" : undefined}
        >
          {source.isRead ? (
            <Mail size={17} aria-hidden="true" />
          ) : (
            <MailOpen size={17} aria-hidden="true" />
          )}
        </button>
      </div>

      {details.length > 0 && (
        <div
          id={detailsId}
          className="ga-notif-details"
          hidden={!expanded}
          style={expanded ? undefined : { display: "none" }}
        >
          {details.map((detail, index) => {
            const isObject = detail && typeof detail === "object";
            const label = isObject
              ? detailText(detail.label, source)
              : "";
            const value = isObject
              ? detailText(detail.value, source)
              : detailText(detail, source);
            if (!label && !value) return null;
            return (
              <div
                key={`${isObject && detail.id ? detail.id : label || "detail"}-${index}`}
                className="ga-notif-detail-row"
              >
                {label && <strong>{label}:</strong>}
                {value && <span>{value}</span>}
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}

export default NotificationCard;
