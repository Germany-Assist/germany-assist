import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCheck, RefreshCw, Settings2, Undo2 } from "lucide-react";
import {
  getNotifications,
  markAllNotificationsAsRead,
  markNotifications,
} from "../../api/notificationaApi";
import { useProfile } from "../../contexts/ProfileContext";
import { useNotifications } from "../../contexts/NotificationContext";
import { useT } from "../../i18n";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Pagination,
} from "../updatedDashboard/ui";
import NotificationCard from "./NotificationCard";
import NotificationFilters from "./NotificationFilters";
import {
  NOTIFICATION_PAGE_SIZE,
  buildNotificationQuery,
  filtersToSearchParams,
  groupNotificationsByPeriod,
  readFiltersFromSearchParams,
  roleAudience,
} from "./notificationViewModel";

const UNDO_VISIBLE_MS = 10000;
const UNDO_CHUNK_SIZE = 500;

const readErrorMessage = (error, fallback) => {
  const message = error?.response?.data?.message;
  if (Array.isArray(message?.errors)) {
    const text = message.errors
      .map((item) => (typeof item === "string" ? item : item?.msg))
      .filter(Boolean)
      .join(", ");
    if (text) return text;
  }
  if (typeof message === "string" && message.trim()) return message.trim();
  if (typeof message?.publicMessage === "string" && message.publicMessage.trim()) {
    return message.publicMessage.trim();
  }
  if (typeof error?.message === "string" && error.message.trim()) {
    if (!/^(?:network error|request failed with status code)/i.test(error.message.trim())) {
      return error.message.trim();
    }
  }
  return fallback;
};

const normalizeFilters = (searchParams) => {
  const parsed = readFiltersFromSearchParams(searchParams) || {};
  const status = ["unread", "all", "read"].includes(parsed.status)
    ? parsed.status
    : "unread";
  const rawPage = Number(parsed.page);
  return {
    status,
    category: parsed.category || "all",
    period: parsed.period || "all",
    urgent: Boolean(parsed.urgent),
    page:
      Number.isInteger(rawPage) && rawPage >= 1
        ? rawPage
        : 1,
  };
};

const defaultFilters = () =>
  normalizeFilters(new URLSearchParams());

function NotificationSkeleton({ label }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      style={{ display: "grid", gap: "6px" }}
    >
      <span className="sr-only">{label}</span>
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="ga-notif-card" aria-hidden="true">
          <div className="ga-notif-card__inner">
            <span className="ga-notif-card__icon animate-pulse bg-ink-100" />
            <div className="ga-notif-card__body">
              <div className="mb-2 h-3 w-24 animate-pulse rounded bg-ink-100" />
              <div className="h-3.5 w-2/3 animate-pulse rounded bg-ink-100" />
              <div className="mt-2 h-3 w-full animate-pulse rounded bg-ink-100" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function NotificationsCentre({
  role = "client",
  audience,
} = {}) {
  const t = useT();
  const tRef = useRef(t);
  tRef.current = t;
  const { profile, setProfile } = useProfile() || {};
  const notificationContext = useNotifications();
  const latestNotification = notificationContext?.latestNotification || null;
  const syncVersion = notificationContext?.syncVersion;

  const effectiveRole = profile?.role || role || "client";
  const roleKey = String(effectiveRole || "").toLowerCase();
  const audienceKind = roleAudience(effectiveRole);
  const isSuperAdmin =
    roleKey === "super_admin" || audience === "super_admin";
  const isProvider =
    audienceKind === "provider" ||
    roleKey.startsWith("service_provider") ||
    audience === "provider";
  const isAdmin =
    !isProvider &&
    (roleKey === "admin" ||
      isSuperAdmin ||
      audienceKind === "admin" ||
      audience === "admin");
  const isClient = !isAdmin && !isProvider;
  const viewRole =
    isProvider && !roleKey.startsWith("service_provider")
      ? "service_provider_root"
      : effectiveRole;

  const subtitle = isSuperAdmin
    ? t(
        "admin.notifications.superAdminSubtitle",
        t(
          "admin.notifications.subtitle",
          "Shared operations inbox for service approvals and disputes. Marking an item read changes it for every admin.",
        ),
      )
    : isAdmin
      ? t(
          "admin.notifications.subtitle",
          "Shared operations inbox for service approvals and disputes. Marking an item read changes it for every admin.",
        )
      : isProvider
        ? t(
            "provider.notifications.subtitle",
            "Order, dispute, payment and verification updates for your team.",
          )
        : t(
            "client.notifications.description",
            "Order, dispute and account updates. Open one to jump straight to the related page.",
          );
  const scopeNote = isAdmin
    ? t(
        "admin.notifications.sharedNote",
        "Read state is shared with every admin and super admin.",
      )
    : isProvider
      ? t(
          "provider.notifications.teamScope",
          "Read state and notification settings apply to your whole team.",
        )
      : "";

  const [searchParams, setSearchParams] = useSearchParams();
  const setSearchParamsRef = useRef(setSearchParams);
  setSearchParamsRef.current = setSearchParams;

  const filters = useMemo(
    () => normalizeFilters(searchParams),
    [searchParams],
  );
  const filtersRef = useRef(filters);
  filtersRef.current = filters;
  const filtersKey = `${filters.status}|${filters.category}|${filters.period}|${filters.urgent ? "1" : "0"}|${filters.page}`;

  const [notifications, setNotifications] = useState([]);
  const notificationsRef = useRef(notifications);
  notificationsRef.current = notifications;
  const [meta, setMeta] = useState({
    total: 0,
    pages: 1,
    page: 1,
    limit: NOTIFICATION_PAGE_SIZE,
    unread: 0,
  });
  const metaRef = useRef(meta);
  metaRef.current = meta;
  const [initialLoading, setInitialLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [markingIds, setMarkingIds] = useState(() => new Set());
  const markingIdsRef = useRef(new Set());
  const [markingAll, setMarkingAll] = useState(false);
  const [undoBusy, setUndoBusy] = useState(false);
  const [undoIds, setUndoIds] = useState([]);
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [liveCue, setLiveCue] = useState(false);

  const mountedRef = useRef(true);
  const requestRef = useRef(0);
  const hasLoadedRef = useRef(false);
  const undoTimerRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (undoTimerRef.current) {
        window.clearTimeout(undoTimerRef.current);
        undoTimerRef.current = null;
      }
    };
  }, []);

  const syncProfileUnread = useCallback(
    (value) => {
      const numeric = Number(value);
      if (!Number.isFinite(numeric) || typeof setProfile !== "function") {
        return;
      }
      const next = Math.max(0, Math.floor(numeric));
      setProfile((current) => {
        if (!current) return current;
        if ((Number(current.unReadNotifications) || 0) === next) {
          return current;
        }
        return { ...current, unReadNotifications: next };
      });
    },
    [setProfile],
  );

  const applyUrlFilters = useCallback((nextFilters) => {
    setSearchParamsRef.current(filtersToSearchParams(nextFilters), {
      replace: true,
    });
  }, []);

  const loadFeed = useCallback(async () => {
    const activeFilters = filtersRef.current;
    const requestId = ++requestRef.current;
    const firstLoad = !hasLoadedRef.current;
    setIsFetching(true);
    setError("");
    if (firstLoad) setInitialLoading(true);
    let clamped = false;
    try {
      const query = buildNotificationQuery({
        ...activeFilters,
        page: activeFilters.page,
      });
      const data = await getNotifications(query);
      if (requestId !== requestRef.current || !mountedRef.current) return null;
      setLiveCue(false);
      const rows = Array.isArray(data?.notifications)
        ? data.notifications
        : [];
      const rawMeta =
        data?.meta && typeof data.meta === "object" ? data.meta : {};
      const limit =
        Number(rawMeta.limit) || Number(NOTIFICATION_PAGE_SIZE) || 20;
      const total = Number.isFinite(Number(rawMeta.total))
        ? Number(rawMeta.total)
        : rows.length;
      const rawPages = Number(rawMeta.pages ?? rawMeta.totalPages);
      const pages = Math.max(
        1,
        Number.isFinite(rawPages) && rawPages >= 1
          ? Math.floor(rawPages)
          : Math.ceil(total / limit) || 1,
      );
      const nextMeta = {
        ...rawMeta,
        total,
        pages,
        page: Math.max(1, Number(rawMeta.page) || activeFilters.page),
        limit,
      };

      if (activeFilters.page > pages) {
        clamped = true;
        setMeta({ ...nextMeta, page: pages });
        if (typeof rawMeta.unread === "number") {
          syncProfileUnread(rawMeta.unread);
        }
        applyUrlFilters({ ...activeFilters, page: pages });
        return { ...nextMeta, page: pages };
      }

      setNotifications(rows);
      setMeta(nextMeta);
      hasLoadedRef.current = true;
      if (typeof rawMeta.unread === "number") {
        syncProfileUnread(rawMeta.unread);
      }
      return nextMeta;
    } catch (err) {
      if (requestId !== requestRef.current || !mountedRef.current) return null;
      setError(
        readErrorMessage(
          err,
          tRef.current(
            "common.notif.errors.load",
            "Could not load notifications.",
          ),
        ),
      );
    } finally {
      if (requestId === requestRef.current && mountedRef.current) {
        setIsFetching(false);
        if (!clamped) setInitialLoading(false);
      }
    }
    return null;
  }, [applyUrlFilters, syncProfileUnread]);

  useEffect(() => {
    loadFeed();
  }, [filtersKey, loadFeed]);

  const updateFilters = useCallback(
    (patch = {}) => {
      const currentFilters = filtersRef.current;
      applyUrlFilters({ ...currentFilters, ...patch, page: 1 });
    },
    [applyUrlFilters],
  );

  const goToPage = useCallback(
    (nextPage) => {
      const currentFilters = filtersRef.current;
      const target = Math.max(1, Math.floor(Number(nextPage) || 1));
      applyUrlFilters({ ...currentFilters, page: target });
    },
    [applyUrlFilters],
  );

  const clearFilters = useCallback(() => {
    applyUrlFilters({ ...defaultFilters(), page: 1 });
  }, [applyUrlFilters]);

  const unread = Math.max(0, Number(meta?.unread) || 0);
  const totalPages = useMemo(() => {
    const rawPages = Number(meta?.pages ?? meta?.totalPages);
    if (Number.isFinite(rawPages) && rawPages >= 1) {
      return Math.floor(rawPages);
    }
    const total = Number(meta?.total) || notifications.length;
    const limit = Number(NOTIFICATION_PAGE_SIZE) || 20;
    return Math.max(1, Math.ceil(total / limit));
  }, [meta, notifications.length]);
  const currentPage = Math.max(1, Number(meta?.page) || filters.page);

  const groups = useMemo(
    () => groupNotificationsByPeriod(notifications),
    [notifications],
  );

  const hasNarrowingFilters =
    Boolean(filters.category && filters.category !== "all") ||
    Boolean(filters.period && filters.period !== "all") ||
    Boolean(filters.urgent);
  const hasActiveFilters =
    hasNarrowingFilters || filters.status === "read";

  const toggleDetails = useCallback((id) => {
    if (id === null || id === undefined) return;
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const changeReadState = async (
    notification,
    nextRead,
    { announceSuccess = true, errorKey = "common.notif.errors.toggle" } = {},
  ) => {
    if (!notification || notification.id === undefined) return;
    if (markingIdsRef.current.has(notification.id)) return;
    markingIdsRef.current.add(notification.id);
    setMarkingIds(new Set(markingIdsRef.current));
    if (announceSuccess) {
      setActionError("");
      setAnnouncement("");
    }
    try {
      await markNotifications([notification.id], nextRead ? "read" : "unread");
      const currentFilters = filtersRef.current;
      const removing = currentFilters.status === "unread" && nextRead;
      const shouldClamp =
        removing &&
        notificationsRef.current.length === 1 &&
        currentFilters.page > 1;
      const currentUnread =
        typeof metaRef.current?.unread === "number"
          ? metaRef.current.unread
          : 0;
      const nextUnread = Math.max(0, currentUnread + (nextRead ? -1 : 1));
      if (mountedRef.current) {
        setNotifications((rows) => {
          if (removing) {
            return rows.filter((row) => row.id !== notification.id);
          }
          return rows.map((row) =>
            row.id === notification.id ? { ...row, isRead: nextRead } : row,
          );
        });
        setMeta((current) => ({
          ...current,
          unread:
            typeof current?.unread === "number"
              ? Math.max(0, current.unread + (nextRead ? -1 : 1))
              : current?.unread,
          total:
            removing && typeof current?.total === "number"
              ? Math.max(0, current.total - 1)
              : current?.total,
        }));
        syncProfileUnread(nextUnread);
        if (announceSuccess) {
          setAnnouncement(
            nextRead
              ? tRef.current(
                  "common.notif.status.markedRead",
                  "Notification marked as read.",
                )
              : tRef.current(
                  "common.notif.status.markedUnread",
                  "Notification marked as unread.",
                ),
          );
        }
        if (shouldClamp) {
          goToPage(currentFilters.page - 1);
        } else {
          loadFeed();
        }
      } else {
        syncProfileUnread(nextUnread);
      }
      notificationContext?.broadcastChange?.({
        reason: nextRead ? "read" : "unread",
        count: 1,
        unread: nextUnread,
      });
    } catch (err) {
      if (mountedRef.current) {
        setActionError(
          readErrorMessage(
            err,
            tRef.current(
              errorKey,
              "Could not update the notification.",
            ),
          ),
        );
      }
    } finally {
      markingIdsRef.current.delete(notification.id);
      if (mountedRef.current) setMarkingIds(new Set(markingIdsRef.current));
    }
  };

  const toggleRead = (notification) => {
    if (!notification) return;
    void changeReadState(notification, !notification.isRead, {
      announceSuccess: true,
      errorKey: "common.notif.errors.toggle",
    });
  };

  const handleNavigate = (notification) => {
    if (!notification || notification.isRead) return;
    void changeReadState(notification, true, {
      announceSuccess: false,
      errorKey: "common.notif.errors.markRead",
    });
  };

  const markAll = async () => {
    if (markingAll || undoBusy || unread <= 0) return;
    setMarkingAll(true);
    setActionError("");
    setAnnouncement("");
    try {
      const response = await markAllNotificationsAsRead();
      if (!mountedRef.current) return;
      const ids = Array.isArray(response?.markedReadIds)
        ? response.markedReadIds.filter(
            (id) => id !== null && id !== undefined && id !== "",
          )
        : [];
      if (ids.length > 0) {
        if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
        setUndoIds(ids);
        undoTimerRef.current = window.setTimeout(() => {
          undoTimerRef.current = null;
          if (mountedRef.current) setUndoIds([]);
        }, UNDO_VISIBLE_MS);
      } else {
        setUndoIds([]);
      }
      const loaded = await loadFeed();
      notificationContext?.broadcastChange?.({
        reason: "markAll",
        count: ids.length || 1,
        unread: Number(loaded?.unread) || 0,
      });
    } catch (err) {
      if (mountedRef.current) {
        setActionError(
          readErrorMessage(
            err,
            tRef.current(
              "common.notif.errors.markAll",
              "Could not mark notifications as read.",
            ),
          ),
        );
      }
    } finally {
      if (mountedRef.current) setMarkingAll(false);
    }
  };

  const undoMarkAll = async () => {
    if (undoBusy || markingAll || undoIds.length === 0) return;
    const ids = undoIds.slice();
    setUndoBusy(true);
    setActionError("");
    setAnnouncement("");
    try {
      for (let index = 0; index < ids.length; index += UNDO_CHUNK_SIZE) {
        const chunk = ids.slice(index, index + UNDO_CHUNK_SIZE);
        await markNotifications(chunk, "unread");
      }
      if (!mountedRef.current) return;
      if (undoTimerRef.current) {
        window.clearTimeout(undoTimerRef.current);
        undoTimerRef.current = null;
      }
      setUndoIds([]);
      setAnnouncement(
        tRef.current(
          "common.notif.undo.undone",
          "Unread notifications restored.",
        ),
      );
      const loaded = await loadFeed();
      notificationContext?.broadcastChange?.({
        reason: "unread",
        count: ids.length,
        unread: Number(loaded?.unread) || 0,
      });
    } catch (err) {
      if (mountedRef.current) {
        setActionError(
          readErrorMessage(
            err,
            tRef.current(
              "common.notif.errors.toggle",
              "Could not update the notification.",
            ),
          ),
        );
      }
    } finally {
      if (mountedRef.current) setUndoBusy(false);
    }
  };

  const handleRefresh = () => {
    setActionError("");
    loadFeed();
  };

  const liveMarker = latestNotification
    ? `${latestNotification.receivedAt || ""}:${latestNotification.nonce || ""}:${latestNotification.id || ""}`
    : "";
  const liveMarkerRef = useRef(liveMarker);
  const liveInitializedRef = useRef(false);
  useEffect(() => {
    if (!liveInitializedRef.current) {
      liveInitializedRef.current = true;
      liveMarkerRef.current = liveMarker;
      return;
    }
    if (!liveMarker || liveMarker === liveMarkerRef.current) return;
    liveMarkerRef.current = liveMarker;
    setLiveCue(true);
  }, [liveMarker]);

  const lastSyncRef = useRef(
    typeof syncVersion === "number" ? syncVersion : null,
  );
  useEffect(() => {
    if (typeof syncVersion !== "number") return;
    if (lastSyncRef.current === null) {
      lastSyncRef.current = syncVersion;
      return;
    }
    if (lastSyncRef.current === syncVersion) return;
    lastSyncRef.current = syncVersion;
    loadFeed();
  }, [syncVersion, loadFeed]);

  const renderEmpty = () => {
    if (hasActiveFilters) {
      return (
        <Card>
          <EmptyState
            title={t(
              "common.notif.empty.filteredTitle",
              "No notifications match these filters",
            )}
            text={t(
              "common.notif.empty.filteredBody",
              "Try a different status, category or time period.",
            )}
            action={
              <Button variant="secondary" onClick={clearFilters}>
                {t("common.notif.filters.clear", "Clear filters")}
              </Button>
            }
          />
        </Card>
      );
    }

    if (filters.status === "unread") {
      let title;
      let text;
      if (isClient) {
        title = t(
          "client.general.caughtUp",
          t("common.notif.empty.unreadTitle", "You're all caught up"),
        );
        text = t(
          "client.notifications.emptyUnreadBody",
          t(
            "common.notif.empty.unreadBody",
            "There are no unread notifications right now.",
          ),
        );
      } else if (isAdmin) {
        title = t(
          "admin.notifications.emptyTitle",
          t("common.notif.empty.unreadTitle", "You're all caught up"),
        );
        text = t(
          "admin.notifications.emptyBody",
          t(
            "common.notif.empty.unreadBody",
            "There are no unread notifications right now.",
          ),
        );
      } else {
        title = t(
          "provider.notifications.emptyTitle",
          t("common.notif.empty.unreadTitle", "You're all caught up"),
        );
        text = t(
          "provider.notifications.emptyText",
          t(
            "common.notif.empty.unreadBody",
            "There are no unread notifications right now.",
          ),
        );
      }
      return (
        <Card>
          <EmptyState
            title={title}
            text={text}
            action={
              <Button
                variant="secondary"
                onClick={() => updateFilters({ status: "all" })}
              >
                {t("client.notifications.viewAll", "View all notifications")}
              </Button>
            }
          />
        </Card>
      );
    }

    let title;
    let text;
    if (isClient) {
      title = t("client.notifications.emptyTitle", "No notifications yet");
      text = t(
        "client.notifications.emptyBody",
        "Order, dispute and account updates will appear here.",
      );
    } else if (isAdmin) {
      title = t(
        "admin.notifications.emptyTitle",
        t("common.notif.empty.allTitle", "No notifications yet"),
      );
      text = t(
        "admin.notifications.emptyBody",
        t(
          "common.notif.empty.allBody",
          "When something happens on your account, it will appear here.",
        ),
      );
    } else {
      title = t(
        "provider.notifications.emptyTitle",
        t("common.notif.empty.allTitle", "No notifications yet"),
      );
      text = t(
        "provider.notifications.emptyText",
        t(
          "common.notif.empty.allBody",
          "When something happens on your account, it will appear here.",
        ),
      );
    }
    return (
      <Card>
        <EmptyState title={title} text={text} />
      </Card>
    );
  };

  const secondaryActions = (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        flexWrap: "wrap",
      }}
    >
      <Button
        variant="secondary"
        icon={RefreshCw}
        loading={isFetching}
        onClick={handleRefresh}
        aria-label={t("common.notif.actions.refresh", "Refresh")}
      >
        {t("common.notif.actions.refresh", "Refresh")}
      </Button>
      {isProvider && (
        <Button
          variant="secondary"
          icon={Settings2}
          to="/dashboard/settings?section=notifications"
        >
          {t(
            "common.notif.actions.notificationSettings",
            "Notification settings",
          )}
        </Button>
      )}
    </div>
  );

  return (
    <div className="ga-page-enter" style={{ textAlign: "start" }}>
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      <PageHeader
        title={t("common.notif.title", "Notifications")}
        subtitle={
          <>
            <span>{subtitle}</span>
            {scopeNote && (
              <span className="mt-1 block text-[12px] leading-relaxed text-ink-500">
                {scopeNote}
              </span>
            )}
          </>
        }
        actions={
          <>
            <Badge tone={unread > 0 ? "red" : "gray"}>
              {t("common.notif.counts.unread", "{count} unread", {
                count: unread,
              })}
            </Badge>
            <Button
              icon={CheckCheck}
              loading={markingAll}
              disabled={unread === 0 || markingAll || undoBusy}
              onClick={markAll}
              aria-busy={markingAll ? "true" : undefined}
            >
              {markingAll
                ? t(
                    "common.notif.actions.markingAll",
                    "Marking all as read…",
                  )
                : t("common.notif.actions.markAll", "Mark all as read")}
            </Button>
            {secondaryActions}
          </>
        }
      />

      {liveCue && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-[13px] text-blue-800">
          <span role="status" aria-live="polite" className="min-w-0 flex-1">
            {t("common.notif.live.newNotification", "New notification received")}
          </span>
          <Button variant="secondary" icon={RefreshCw} onClick={handleRefresh}>
            {t(
              "common.notif.live.refresh",
              "New notifications — Refresh",
            )}
          </Button>
        </div>
      )}

      {undoIds.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-paper-line bg-white px-4 py-3 text-[13px] text-ink-800">
          <span role="status" aria-live="polite" className="min-w-0 flex-1">
            {t("common.notif.undo.done", "All notifications marked as read.")}
          </span>
          <Button
            variant="secondary"
            icon={Undo2}
            loading={undoBusy}
            disabled={undoBusy || markingAll}
            onClick={undoMarkAll}
            aria-label={t(
              "common.notif.actions.undoMarkAll",
              "Undo mark all as read",
            )}
            aria-busy={undoBusy ? "true" : undefined}
          >
            {t("common.notif.actions.undo", "Undo")}
          </Button>
        </div>
      )}

      {error && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] leading-relaxed text-rose-800">
          <span role="alert" className="min-w-0 flex-1">
            {error}
          </span>
          <Button
            variant="secondary"
            icon={RefreshCw}
            loading={isFetching}
            onClick={() => loadFeed()}
          >
            {t("common.retry", "Retry")}
          </Button>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] leading-relaxed text-rose-800"
        >
          {actionError}
        </div>
      )}

      <NotificationFilters
        filters={filters}
        onChange={updateFilters}
        meta={meta}
        t={t}
      />

      {isFetching && !initialLoading && (
        <div className="mb-2 flex justify-end text-[12px] leading-relaxed text-ink-500">
          <span role="status" aria-live="polite">
            {t("common.notif.states.updating", "Updating…")}
          </span>
        </div>
      )}

      {initialLoading && notifications.length === 0 ? (
        <NotificationSkeleton
          label={t("common.notif.states.loading", "Loading notifications…")}
        />
      ) : (
        <>
          {notifications.length > 0 ? (
            <div
              aria-busy={isFetching ? "true" : undefined}
              style={{
                opacity: isFetching ? 0.7 : 1,
                transition: "opacity 0.15s ease",
                display: "grid",
                gap: "6px",
              }}
            >
              {groups.map((group) => {
                const headingId = `notif-group-${group.key}`;
                return (
                  <section
                    key={group.key}
                    aria-labelledby={headingId}
                    style={{ display: "grid" }}
                  >
                    <h2 id={headingId} className="ga-notif-section">
                      {t(
                        `common.notif.filters.${group.key}`,
                        group.key,
                      )}
                    </h2>
                    <div style={{ display: "grid", gap: "6px" }}>
                      {group.items.map((notification) => (
                        <NotificationCard
                          key={notification.id}
                          notification={notification}
                          role={viewRole}
                          t={t}
                          expanded={expandedIds.has(notification.id)}
                          marking={markingIds.has(notification.id)}
                          onToggleRead={toggleRead}
                          onToggleDetails={toggleDetails}
                          onNavigate={handleNavigate}
                        />
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          ) : !isFetching && !error ? (
            renderEmpty()
          ) : null}

          {totalPages > 1 && (
            <nav aria-label={t("common.notif.pagination", "Notifications pagination")}>
              <Pagination
                page={currentPage}
                pages={totalPages}
                loading={isFetching}
                onPrevious={() => goToPage(currentPage - 1)}
                onNext={() => goToPage(currentPage + 1)}
                style={{
                  marginTop: "12px",
                  border: "1px solid rgb(var(--paper-line))",
                  borderRadius: "9px",
                  background: "rgb(var(--white))",
                }}
              />
            </nav>
          )}
        </>
      )}
    </div>
  );
}
