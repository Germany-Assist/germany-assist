/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLocation } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import { getConversations } from "../api/providerPortalApi";
import { useAuth } from "./AuthContext";
import { useProfile } from "./ProfileContext";
import { useSocket } from "./SocketContext";

const UnreadMessagesContext = createContext(null);

const MESSAGE_ROLES = new Set([
  "client",
  "service_provider_root",
  "service_provider_rep",
]);

const isDashboardPath = (pathname = "") =>
  pathname === "/dashboard" || pathname.startsWith("/dashboard/");

const normalizeUnread = (value) => {
  const count = Number(value);
  if (!Number.isFinite(count) || count <= 0) return 0;
  return Math.floor(count);
};

const countByConversation = (rows = []) => {
  const next = {};
  if (!Array.isArray(rows)) return next;
  rows.forEach((conversation) => {
    if (conversation?.id == null) return;
    const unread = normalizeUnread(conversation.unread);
    if (unread > 0) next[String(conversation.id)] = unread;
  });
  return next;
};

/**
 * Tracks the total unread message count for the dashboard sidebar without
 * blocking any page. The sidebar highlights the Messages tab while the count
 * is above zero.
 *
 * The full conversation list is already the source of truth for the client
 * home, overview and Messages pages; this provider reuses it when a client or
 * provider enters the dashboard, then keeps the count current from the live
 * chat socket events. Messages pages call syncConversations() after loading
 * the list and markConversationRead() after a thread is marked seen.
 */
export const UnreadMessagesProvider = ({ children }) => {
  const { accessToken } = useAuth();
  const { profile } = useProfile();
  const socket = useSocket();
  const location = useLocation();
  const [unreadByConversation, setUnreadByConversation] = useState({});
  const countedMessageIdsRef = useRef(new Set());
  const requestVersionRef = useRef(0);
  // Conversations touched by a live socket event while a list request is in
  // flight. The response must not overwrite those newer live updates.
  const liveTouchedRef = useRef(new Set());

  const role = profile?.role;
  const eligible = MESSAGE_ROLES.has(role);
  const authenticated = Boolean(accessToken);
  const onDashboard = isDashboardPath(location.pathname);

  const currentUserId = useMemo(() => {
    if (accessToken) {
      try {
        const tokenId = jwtDecode(accessToken)?.id;
        if (tokenId != null) return tokenId;
      } catch {
        // Fall back to a numeric profile id when the token is unreadable.
      }
    }
    if (profile?.id != null && /^\d+$/.test(String(profile.id))) {
      return profile.id;
    }
    return null;
  }, [accessToken, profile?.id]);

  const unreadCount = useMemo(
    () =>
      Object.values(unreadByConversation).reduce(
        (total, value) => total + normalizeUnread(value),
        0,
      ),
    [unreadByConversation],
  );

  const syncConversations = useCallback((rows = []) => {
    requestVersionRef.current += 1;
    const touched = new Set(liveTouchedRef.current);
    liveTouchedRef.current.clear();
    setUnreadByConversation((current) => {
      const next = countByConversation(rows);
      touched.forEach((key) => {
        const value = normalizeUnread(current[key]);
        if (value > 0) next[key] = value;
        else delete next[key];
      });
      return next;
    });
  }, []);

  const markConversationRead = useCallback((conversationId) => {
    if (conversationId == null) return;
    const key = String(conversationId);
    liveTouchedRef.current.add(key);
    setUnreadByConversation((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }, []);

  useEffect(() => {
    if (!eligible || !authenticated) {
      countedMessageIdsRef.current.clear();
      liveTouchedRef.current.clear();
      setUnreadByConversation({});
      return undefined;
    }
    if (!onDashboard) return undefined;

    let cancelled = false;
    const requestVersion = requestVersionRef.current + 1;
    requestVersionRef.current = requestVersion;
    liveTouchedRef.current.clear();

    getConversations()
      .then((response) => {
        if (cancelled || requestVersion !== requestVersionRef.current) return;
        const touched = new Set(liveTouchedRef.current);
        liveTouchedRef.current.clear();
        setUnreadByConversation((current) => {
          const next = countByConversation(response?.data || []);
          touched.forEach((key) => {
            const value = normalizeUnread(current[key]);
            if (value > 0) next[key] = value;
            else delete next[key];
          });
          return next;
        });
      })
      .catch(() => {
        // The count is a quiet sidebar hint; keep the shell usable on failure.
      });

    return () => {
      cancelled = true;
    };
  }, [eligible, authenticated, onDashboard, role, profile?.id]);

  useEffect(() => {
    if (
      !eligible ||
      !authenticated ||
      !onDashboard ||
      !socket ||
      typeof socket.on !== "function"
    ) {
      return undefined;
    }

    const handleIncomingMessage = (payload) => {
      const message = payload?.message;
      const conversationId = payload?.conversationId ?? message?.conId;
      if (!conversationId || !message?.id) return;
      if (
        currentUserId != null &&
        Number(message.senderId) === Number(currentUserId)
      ) {
        return;
      }
      const messageKey = `${conversationId}:${message.id}`;
      if (countedMessageIdsRef.current.has(messageKey)) return;
      countedMessageIdsRef.current.add(messageKey);
      if (countedMessageIdsRef.current.size > 200) {
        const oldest = countedMessageIdsRef.current.values().next().value;
        countedMessageIdsRef.current.delete(oldest);
      }
      const key = String(conversationId);
      liveTouchedRef.current.add(key);
      setUnreadByConversation((current) => ({
        ...current,
        [key]: normalizeUnread(current[key]) + 1,
      }));
    };

    const handleSeen = (payload) => {
      const conversationId = payload?.conversationId;
      const readerId = payload?.userId;
      if (!conversationId || readerId == null || currentUserId == null) return;
      if (Number(readerId) !== Number(currentUserId)) return;
      const key = String(conversationId);
      liveTouchedRef.current.add(key);
      setUnreadByConversation((current) => {
        if (!current[key]) return current;
        const next = { ...current };
        delete next[key];
        return next;
      });
    };

    socket.on("chat:message", handleIncomingMessage);
    socket.on("chat:seen", handleSeen);
    return () => {
      socket.off("chat:message", handleIncomingMessage);
      socket.off("chat:seen", handleSeen);
    };
  }, [eligible, authenticated, onDashboard, socket, currentUserId]);

  return (
    <UnreadMessagesContext.Provider
      value={{
        unreadCount,
        syncConversations,
        markConversationRead,
      }}
    >
      {children}
    </UnreadMessagesContext.Provider>
  );
};

export const useUnreadMessages = () => useContext(UnreadMessagesContext);
