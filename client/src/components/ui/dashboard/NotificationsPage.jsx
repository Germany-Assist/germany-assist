import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  Check,
  CheckCheck,
  ExternalLink,
  Filter,
  MailCheck,
  RefreshCw,
} from "lucide-react";
import {
  getNotifications,
  markAllNotificationsAsRead,
  markNotifications,
} from "../../../api/notificationaApi";
import { useProfile } from "../../../contexts/ProfileContext";
import { useT } from "../../../i18n/index.jsx";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  InlineNotice,
  LoadingState,
  PageHeader,
  Pagination,
  errorText,
  formatDateTime,
  timeAgo,
} from "../../../features/Dashboard/clientUi";

function isSafeUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") return value;
  } catch {
    return null;
  }
  return null;
}

function notificationLink(notification, role) {
  const direct =
    isSafeUrl(notification?.link) || isSafeUrl(notification?.url);
  if (direct) return direct;

  const orderId = notification?.metadata?.orderId;
  const serviceId = notification?.metadata?.serviceId;
  const normalizedRole = String(role || "").toLowerCase();

  if (orderId) return `/dashboard/orders/${orderId}`;
  if (normalizedRole === "client") {
    if (serviceId) return `/service/${serviceId}`;
  }
  if (normalizedRole === "admin" || normalizedRole === "super_admin") {
    if (serviceId) return `/admin/service/${serviceId}`;
  }
  if (normalizedRole.startsWith("service_provider")) {
    if (serviceId) return `/dashboard/services/${serviceId}`;
  }
  return null;
}

function humanizeTag(value) {
  return String(value || "")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function NotificationsPage({ role = "client" }) {
  const t = useT();
  const { profile, setProfile } = useProfile();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeTone, setNoticeTone] = useState("success");
  const [markingId, setMarkingId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await getNotifications({
        page,
        limit: 10,
        isRead: filter === "unread" ? false : "all",
      });
      setNotifications(response?.notifications || []);
      setMeta(response?.meta || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(errorText(err, t("client.notifications.loadError"), t));
    } finally {
      setLoading(false);
    }
  }, [filter, page, t]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const unreadCount = useMemo(
    () => Number(profile?.unReadNotifications) || 0,
    [profile?.unReadNotifications],
  );

  const currentFilterUnread = useMemo(
    () => notifications.filter((item) => !item.isRead).length,
    [notifications],
  );

  const adjustUnreadCount = (delta) => {
    setProfile((current) =>
      current
        ? {
            ...current,
            unReadNotifications: Math.max(
              0,
              (Number(current.unReadNotifications) || 0) + delta,
            ),
          }
        : current,
    );
  };

  const handleMarkRead = async (notification) => {
    if (!notification || notification.isRead) return;
    setMarkingId(notification.id);
    setNotice("");
    setNoticeTone("success");
    try {
      await markNotifications([notification.id]);
      setNotifications((current) =>
        filter === "unread"
          ? current.filter((item) => item.id !== notification.id)
          : current.map((item) =>
              item.id === notification.id ? { ...item, isRead: true } : item,
            ),
      );
      adjustUnreadCount(-1);
    } catch (err) {
      setNoticeTone("error");
      setNotice(errorText(err, t("client.notifications.markReadError"), t));
    } finally {
      setMarkingId(null);
    }
  };

  const handleOpen = async (notification, link) => {
    if (!notification.isRead) {
      try {
        await handleMarkRead(notification);
      } catch {
        // Navigation should still work if marking read fails.
      }
    }
    if (link) navigate(link);
  };

  const handleMarkAll = async () => {
    if (markingAll) return;
    setMarkingAll(true);
    setNotice("");
    setNoticeTone("success");
    try {
      await markAllNotificationsAsRead();
      setProfile((current) =>
        current ? { ...current, unReadNotifications: 0 } : current,
      );
      setNotice(t("client.notifications.markAllSuccess"));
      setReloadKey((key) => key + 1);
    } catch (err) {
      setNoticeTone("error");
      setNotice(errorText(err, t("client.notifications.markAllError"), t));
    } finally {
      setMarkingAll(false);
    }
  };

  const filterButtons = [
    { value: "all", label: t("client.notifications.all") },
    { value: "unread", label: t("client.notifications.unread") },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("client.notifications.title")}
        description={t("client.notifications.description")}
        actions={
          <>
            <Button
              variant="secondary"
              icon={RefreshCw}
              loading={loading}
              onClick={() => setReloadKey((key) => key + 1)}
            >
              {t("client.common.refresh")}
            </Button>
            <Button
              icon={MailCheck}
              loading={markingAll}
              onClick={handleMarkAll}
              disabled={unreadCount === 0 && currentFilterUnread === 0}
            >
              {t("client.notifications.markAll")}
            </Button>
          </>
        }
      />

      {notice && <InlineNotice tone={noticeTone}>{notice}</InlineNotice>}

      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-sm text-ink-500">
          <Filter size={15} aria-hidden="true" />
          {t("client.notifications.show")}
        </span>
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label={t("client.notifications.filterAria")}
        >
          {filterButtons.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={filter === option.value}
              onClick={() => {
                setFilter(option.value);
                setPage(1);
              }}
              className={`inline-flex min-h-11 items-center rounded-xl border px-4 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
                filter === option.value
                  ? "border-solid bg-solid text-white"
                  : "border-ink-300 bg-white text-ink-600 hover:border-ink-500 hover:text-ink-900"
              }`}
            >
              {option.label}
              {option.value === "unread" && unreadCount > 0 && (
                <span
                  className={`ml-2 rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                    filter === "unread"
                      ? "bg-white/20 text-white"
                      : "bg-ink-100 text-ink-950"
                  }`}
                >
                  {unreadCount}
                </span>
              )}
            </button>
          ))}
        </div>
        {!loading && !error && (
          <span className="ml-auto text-sm text-ink-500">
            {t("client.notifications.unreadOnPage", null, {
              count: currentFilterUnread,
            })}
          </span>
        )}
      </div>

      {error ? (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : loading ? (
        <LoadingState label={t("client.notifications.loading")} rows={4} />
      ) : notifications.length === 0 ? (
        <Card>
          <EmptyState
            icon={filter === "unread" ? CheckCheck : Bell}
            title={
              filter === "unread"
                ? t("client.general.caughtUp")
                : t("client.notifications.emptyTitle")
            }
            description={
              filter === "unread"
                ? t("client.notifications.emptyUnreadBody")
                : t("client.notifications.emptyBody")
            }
            action={
              filter === "unread" && (
                <Button variant="secondary" onClick={() => setFilter("all")}>
                  {t("client.notifications.viewAll")}
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <>
          <ul className="space-y-3">
            {notifications.map((notification) => {
              const link = notificationLink(
                notification,
                profile?.role || role,
              );
              const externalLink = Boolean(link && /^https?:\/\//i.test(link));
              const busy = markingId === notification.id;
              const tag = notification.tag || notification.category;
              const hasDistinctTitle = Boolean(
                notification.title &&
                  notification.title !== notification.message,
              );
              const heading =
                notification.title || notification.message || "";
              return (
                <li key={notification.id}>
                  <Card
                    className={`p-4 sm:p-5 ${
                      notification.isRead ? "" : "border-ink-200 bg-ink-50/40"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          notification.isRead
                            ? "bg-ink-100 text-ink-500"
                            : "bg-ink-100 text-ink-900"
                        }`}
                      >
                        <Bell size={18} aria-hidden="true" />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {!notification.isRead && (
                            <Badge tone="sky">
                              {t("client.notifications.unread")}
                            </Badge>
                          )}
                          {notification.isRead && (
                            <Badge tone="slate">
                              {t("client.notifications.read")}
                            </Badge>
                          )}
                          {tag && (
                            <Badge tone="slate">
                              {t(
                                `common.notif.tag.${tag}`,
                                humanizeTag(tag),
                              )}
                            </Badge>
                          )}
                          <time
                            dateTime={
                              notification.createdAt
                                ? new Date(notification.createdAt).toISOString()
                                : undefined
                            }
                            title={formatDateTime(notification.createdAt)}
                            className="text-xs text-ink-500"
                          >
                            {timeAgo(notification.createdAt, t)}
                          </time>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-ink-900">
                          {heading}
                        </p>
                        {hasDistinctTitle && (
                          <p className="mt-1 text-sm leading-6 text-ink-600">
                            {notification.message}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-ink-500">
                          {formatDateTime(notification.createdAt)}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          {link ? (
                            externalLink ? (
                              <a
                                href={link}
                                target="_blank"
                                rel="noreferrer"
                                onClick={() => {
                                  if (!notification.isRead) {
                                    handleMarkRead(notification);
                                  }
                                }}
                                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-solid px-4 py-2.5 text-sm font-semibold text-white hover:bg-solid-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                              >
                                {t("client.notifications.open")}
                                <ExternalLink size={15} aria-hidden="true" />
                              </a>
                            ) : (
                              <Link
                                to={link}
                                onClick={(event) => {
                                  if (!notification.isRead) {
                                    event.preventDefault();
                                    handleOpen(notification, link);
                                  }
                                }}
                                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-solid px-4 py-2.5 text-sm font-semibold text-white hover:bg-solid-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                              >
                                {t("client.notifications.open")}
                                <ExternalLink size={15} aria-hidden="true" />
                              </Link>
                            )
                          ) : null}
                          {!notification.isRead && (
                            <Button
                              variant="secondary"
                              icon={Check}
                              loading={busy}
                              onClick={() => handleMarkRead(notification)}
                            >
                              {t("client.notifications.markRead")}
                            </Button>
                          )}
                        </div>
                      </div>

                      <ArrowRight
                        size={17}
                        className="mt-2 hidden shrink-0 text-ink-300 sm:block"
                        aria-hidden="true"
                      />
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>

          <Card>
            <Pagination
              page={meta.page || page}
              totalPages={meta.pages || meta.totalPages || 1}
              onChange={setPage}
              label={t("client.notifications.pagination")}
            />
          </Card>
        </>
      )}
    </div>
  );
}
