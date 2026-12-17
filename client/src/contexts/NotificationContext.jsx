/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useSocket } from "./SocketContext";
import { useProfile } from "./ProfileContext";

const NotificationContext = createContext(null);

const parseNotificationPayload = (data) => {
  if (data === null || data === undefined) return null;
  if (typeof data === "string") {
    const trimmed = data.trim();
    if (!trimmed) return null;
    try {
      const parsed = JSON.parse(trimmed);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? parsed
        : null;
    } catch {
      return null;
    }
  }
  if (typeof data === "object" && !Array.isArray(data)) return data;
  return null;
};

export const NotificationProvider = ({ children }) => {
  const socket = useSocket();
  const { profile, setProfile } = useProfile();
  const [latestNotification, setLatestNotification] = useState(null);
  const [syncVersion, setSyncVersion] = useState(0);
  const nonceRef = useRef(0);
  const channelRef = useRef(null);
  const unreadCount = profile?.unReadNotifications || 0;

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof BroadcastChannel === "undefined"
    ) {
      return undefined;
    }
    const channel = new BroadcastChannel("ga-notifications");
    channelRef.current = channel;
    channel.onmessage = (event) => {
      let data = event?.data;
      if (typeof data === "string") {
        data = parseNotificationPayload(data);
      }
      if (!data || typeof data !== "object" || Array.isArray(data)) return;

      if (data.type === "changed" || data.reason !== undefined) {
        const payload =
          parseNotificationPayload(
            typeof data.payload === "string"
              ? data.payload
              : (data.payload ?? data),
          ) || data;
        if (
          payload &&
          typeof payload.unread === "number" &&
          Number.isFinite(payload.unread)
        ) {
          const nextUnread = Math.max(0, Math.floor(payload.unread));
          setProfile((prev) => {
            if (!prev) return prev;
            if ((Number(prev.unReadNotifications) || 0) === nextUnread) {
              return prev;
            }
            return {
              ...prev,
              unReadNotifications: nextUnread,
            };
          });
        }
        setSyncVersion((version) => version + 1);
        return;
      }

      if (data.type === "notification") {
        const payload = parseNotificationPayload(
          typeof data.payload === "string"
            ? data.payload
            : (data.payload ?? data),
        );
        if (!payload) return;
        nonceRef.current += 1;
        setLatestNotification({
          ...payload,
          receivedAt: Date.now(),
          nonce: nonceRef.current,
        });
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                unReadNotifications:
                  (Number(prev.unReadNotifications) || 0) + 1,
              }
            : prev,
        );
      }
    };
    return () => {
      channel.onmessage = null;
      channel.close();
      if (channelRef.current === channel) channelRef.current = null;
    };
  }, [setProfile]);

  const broadcastChange = useCallback((payload) => {
    const channel = channelRef.current;
    if (!channel) return;
    try {
      channel.postMessage({ type: "changed", ...(payload || {}) });
    } catch {
      // Best-effort same-browser cross-tab transport.
    }
  }, []);

  useEffect(() => {
    if (!socket) return undefined;

    const handleNotification = (data) => {
      const parsed = parseNotificationPayload(data);
      nonceRef.current += 1;
      if (parsed) {
        setLatestNotification({
          ...parsed,
          receivedAt: Date.now(),
          nonce: nonceRef.current,
        });
      }
      // Never create a partial profile object from a socket event. If the
      // profile is still loading, the next profile fetch will include it.
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              unReadNotifications:
                (Number(prev.unReadNotifications) || 0) + 1,
            }
          : prev,
      );
    };

    const handleChanged = (data) => {
      const parsed = parseNotificationPayload(data);
      if (
        parsed &&
        typeof parsed.unread === "number" &&
        Number.isFinite(parsed.unread)
      ) {
        const nextUnread = Math.max(0, Math.floor(parsed.unread));
        setProfile((prev) => {
          if (!prev) return prev;
          if ((Number(prev.unReadNotifications) || 0) === nextUnread) {
            return prev;
          }
          return {
            ...prev,
            unReadNotifications: nextUnread,
          };
        });
      }
      setSyncVersion((version) => version + 1);
    };

    socket.on("notification", handleNotification);
    socket.on("notifications:changed", handleChanged);

    return () => {
      socket.off("notification", handleNotification);
      socket.off("notifications:changed", handleChanged);
    };
  }, [socket, setProfile]);

  return (
    <NotificationContext.Provider
      value={{
        unreadCount,
        latestNotification,
        syncVersion,
        broadcastChange,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  return useContext(NotificationContext);
};
