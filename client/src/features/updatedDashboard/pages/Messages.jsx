import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useSearchParams } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import {
  Send,
  CheckCheck,
  RefreshCw,
  Search,
  Inbox,
  ShoppingBag,
  Wallet,
  Users,
  ExternalLink,
  Paperclip,
  X,
  FileText,
  Download,
  ShieldCheck,
  Phone,
  Tag,
  ArrowLeft,
  Clock,
} from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { useProfile } from "../../../contexts/ProfileContext";
import { useSocket } from "../../../contexts/SocketContext";
import { useUnreadMessages } from "../../../contexts/UnreadMessagesContext";
import { useT } from "../../../i18n";
import {
  getConversations,
  getConversation,
  sendChatMessage,
  markConversationSeen,
  startOrderConversation,
} from "../../../api/providerPortalApi";
import CallOverlay from "../../chat/CallOverlay";
import CallMessage from "../../chat/CallMessage";
import useVoiceCall from "../../chat/useVoiceCall";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Input,
  EmptyState,
  Loading,
  ErrorBox,
  Avatar,
  timeAgo,
  useSnack,
  errorText,
  money,
  formatDateTime,
  useMediaQuery,
  C,
} from "../ui";

const MAX_FILES = 5;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

function formatBytes(value) {
  const bytes = Number(value) || 0;
  if (bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const ORDER_STATUS_KEYS = {
  active: "provider.status.active",
  pending_acceptance: "provider.status.pending",
  pending_completion: "provider.status.delivered",
  completed: "provider.status.completed",
  cancelled: "provider.status.cancelled",
  refunded: "provider.status.refunded",
};

function orderStatusLabel(order, t) {
  const key = ORDER_STATUS_KEYS[order?.status];
  if (key) return t(key);
  return String(order?.status || "").replace(/_/g, " ");
}

function OrderContextCard({ order, compact = false, t }) {
  if (!order) return null;
  return (
    <div
      style={{
        margin: compact ? "6px 0 0" : "0 0 12px",
        padding: compact ? "7px 9px" : "10px 13px",
        borderRadius: "9px",
        border: `1px solid ${C.border}`,
        background: C.light,
        display: "grid",
        gap: compact ? "3px" : "5px",
        fontSize: "12px",
        color: C.muted,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          flexWrap: "wrap",
        }}
      >
        <Link
          to={`/dashboard/orders/${order.orderId}`}
          className="hover:underline"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            color: C.text,
            textDecoration: "none",
            minWidth: 0,
          }}
        >
          <ShoppingBag size={compact ? 11 : 13} color={C.blue} />
          <strong>#{order.orderId}</strong>
          <span style={{ fontWeight: 600 }}>
            {order.serviceTitle ||
              t?.("provider.messages.orderContext.service", "Service") ||
              "Service"}
          </span>
          <ExternalLink size={11} style={{ flexShrink: 0, opacity: 0.7 }} />
        </Link>
        {order.optionLabel && (
          <span style={{ color: C.muted }}>· {order.optionLabel}</span>
        )}
      </div>
      <div
        style={{
          display: "flex",
          gap: "10px",
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <span
          style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}
        >
          <Wallet size={compact ? 10 : 12} />
          {money(order.amount, order.currency)}
        </span>
        <span>
          {order.serviceType === "timeline"
            ? t?.("provider.messages.orderContext.timeline", "Timeline") ||
              "Timeline"
            : t?.("provider.messages.orderContext.oneTime", "One-time") ||
              "One-time"}
        </span>
        {order.provider?.name && (
          <span>
            {t?.("provider.messages.orderContext.provider", "Provider: {name}", {
              name: order.provider.name,
            }) || `Provider: ${order.provider.name}`}
          </span>
        )}
        {order.client?.name && (
          <span>
            {t?.("provider.messages.orderContext.client", "Client: {name}", {
              name: order.client.name,
            }) || `Client: ${order.client.name}`}
          </span>
        )}
        <Badge tone={order.status === "completed" ? "green" : "blue"}>
          {orderStatusLabel(order, t)}
        </Badge>
      </div>
      {(order.acceptanceDeadline || order.dueAt || order.reviewEndsAt) && (
        <div
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
            alignItems: "center",
            fontSize: "12px",
            color: C.muted,
          }}
        >
          {order.status === "pending_acceptance" && order.acceptanceDeadline && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
              <Clock size={compact ? 10 : 12} aria-hidden="true" />
              {t("order.deadline.acceptance", "Accept by {date}", {
                date: formatDateTime(order.acceptanceDeadline),
              })}
            </span>
          )}
          {order.dueAt && order.status !== "cancelled" && order.status !== "refunded" && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
              <Clock size={compact ? 10 : 12} aria-hidden="true" />
              {t("order.deadline.completion", "Complete by {date}", {
                date: formatDateTime(order.dueAt),
              })}
            </span>
          )}
          {order.status === "pending_completion" && order.reviewEndsAt && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
              <Clock size={compact ? 10 : 12} aria-hidden="true" />
              {t("order.deadline.review", "Review ends {date}", {
                date: formatDateTime(order.reviewEndsAt),
              })}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * A pre-sale enquiry is linked to one service but is not order-scoped. Once
 * the buyer orders that service, the same card shows the order context and
 * points at the purchase-gated order thread instead of pretending this
 * conversation carries the order.
 */
function ServiceContextCard({ service, order, t, compact = false }) {
  if (!service) return null;
  return (
    <div
      style={{
        margin: compact ? "6px 0 0" : "0 0 12px",
        padding: compact ? "7px 9px" : "10px 13px",
        borderRadius: "9px",
        border: `1px solid ${C.border}`,
        background: C.light,
        display: "grid",
        gap: compact ? "3px" : "6px",
        fontSize: "12px",
        color: C.muted,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "7px",
          flexWrap: "wrap",
        }}
      >
        {service.thumbnail ? (
          <img
            src={service.thumbnail}
            alt=""
            style={{
              width: compact ? 18 : 24,
              height: compact ? 18 : 24,
              borderRadius: "5px",
              objectFit: "cover",
              flexShrink: 0,
            }}
          />
        ) : (
          <Tag size={compact ? 11 : 13} color={C.blue} />
        )}
        <span style={{ color: C.text, fontWeight: 600 }}>
          {service.title || t("provider.messages.service")}
        </span>
        {service.provider?.name && (
          <span>{t("provider.messages.serviceProvider", { name: service.provider.name })}</span>
        )}
      </div>

      {order ? (
        <>
          <div
            style={{
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <Link
              to={`/dashboard/orders/${order.orderId}`}
              className="hover:underline"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                color: C.text,
                textDecoration: "none",
              }}
            >
              <ShoppingBag size={compact ? 10 : 12} />
              <strong>#{order.orderId}</strong>
              <ExternalLink size={10} style={{ opacity: 0.7 }} />
            </Link>
            <span
              style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}
            >
              <Wallet size={compact ? 10 : 12} />
              {money(order.amount, order.currency)}
            </span>
            <Badge tone={order.status === "completed" ? "green" : "blue"}>
              {orderStatusLabel(order, t)}
            </Badge>
          </div>
          {order.dueAt && (
            <div style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
              <Clock size={compact ? 10 : 12} aria-hidden="true" />
              {t("order.deadline.completion", "Complete by {date}", {
                date: formatDateTime(order.dueAt),
              })}
            </div>
          )}
          {!compact && (
            <div>
              <Button to={`/dashboard/messages?order=${order.orderId}`}
                  variant="secondary"
                  icon={ExternalLink}
                  style={{ padding: "5px 9px", fontSize: "12px" }}
                >
                  {t("provider.messages.openOrderThread")}
                </Button>
            </div>
          )}
        </>
      ) : (
        <div
          style={{
            padding: "7px 9px",
            borderRadius: "7px",
            border: "1px solid rgb(var(--c-amber-200))",
            background: "rgb(var(--c-amber-50))",
            color: "rgb(var(--c-amber-800))",
            lineHeight: 1.5,
          }}
        >
          <strong style={{ display: "block", marginBottom: "2px" }}>
            {t("provider.messages.purchaseRequiredTitle")}
          </strong>
          {t("provider.messages.purchaseRequired")}
        </div>
      )}
    </div>
  );
}

function NoOrderNotice({ t }) {
  return (
    <div
      style={{
        margin: "0 0 12px",
        padding: "10px 13px",
        borderRadius: "9px",
        border: "1px solid rgb(var(--c-amber-200))",
        background: "rgb(var(--c-amber-50))",
        color: "rgb(var(--c-amber-800))",
        fontSize: "12px",
        lineHeight: 1.55,
      }}
    >
      <strong style={{ display: "block", marginBottom: "2px" }}>
        {t("provider.messages.orderMissingTitle")}
      </strong>
      {t("provider.messages.orderMissing")}
    </div>
  );
}

function AttachmentList({ attachments, mine, t }) {
  if (!Array.isArray(attachments) || attachments.length === 0) return null;
  return (
    <div style={{ display: "grid", gap: "6px", marginTop: "2px" }}>
      {attachments.map((attachment) => {
        const isImage =
          attachment.mediaType === "image" && Boolean(attachment.url);
        if (isImage) {
          return (
            <a
              key={attachment.id || attachment.key || attachment.name}
              href={attachment.url}
              target="_blank"
              rel="noopener noreferrer"
              title={attachment.name}
              style={{ display: "block", lineHeight: 0 }}
            >
              <img
                src={attachment.url}
                alt={attachment.name || t("provider.messages.attachment")}
                style={{
                  maxWidth: "240px",
                  maxHeight: "190px",
                  width: "auto",
                  borderRadius: "8px",
                  objectFit: "cover",
                  border: mine ? "1px solid rgb(var(--on-solid) / 0.2)" : `1px solid ${C.border}`,
                }}
              />
            </a>
          );
        }
        return (
          <a
            key={attachment.id || attachment.key || attachment.name}
            href={attachment.url || undefined}
            rel="noopener noreferrer"
            download={attachment.name || undefined}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              minWidth: 0,
              padding: "7px 9px",
              borderRadius: "8px",
              background: mine ? "rgb(var(--on-solid) / 0.12)" : C.soft,
              color: mine ? "rgb(var(--on-solid))" : C.text,
              textDecoration: "none",
            }}
          >
            <FileText size={16} style={{ flexShrink: 0 }} />
            <span
              style={{
                flex: 1,
                minWidth: 0,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                fontSize: "12px",
                fontWeight: 500,
              }}
            >
              {attachment.name || t("provider.messages.attachment")}
            </span>
            <span
              style={{
                flexShrink: 0,
                fontSize: "12px",
                opacity: 0.7,
              }}
            >
              {formatBytes(attachment.size)}
            </span>
            <Download size={13} style={{ flexShrink: 0 }} />
          </a>
        );
      })}
    </div>
  );
}

function messagePreview(conversation, t) {
  const last = conversation.lastMessage;
  if (!last) return t("provider.messages.noMessages");
  if (last.type === "call") return t("calls.preview");
  if (last.body) return last.body;
  const count = Array.isArray(last.attachments) ? last.attachments.length : 0;
  if (count === 1)
    return (
      last.attachments[0]?.name || t("provider.messages.attachmentPreviewOne")
    );
  if (count > 1) return t("provider.messages.attachmentPreviewMany", { count });
  return t("provider.messages.noMessages");
}

function otherParticipant(conversation) {
  const participants = conversation?.participants || [];
  return (
    participants.find((participant) => participant.role === "client") ||
    participants[0] ||
    null
  );
}

function senderForMessage(message, active) {
  const participants = active?.participants || [];
  const fromList = participants.find(
    (participant) => String(participant.id) === String(message.senderId),
  );
  return {
    id: message.senderId,
    name:
      message.sender?.name ||
      fromList?.name ||
      fromList?.email ||
      "",
    email: message.sender?.email || fromList?.email || "",
    image: message.sender?.image || fromList?.image || null,
    role: message.sender?.role || fromList?.role || null,
  };
}

export default function Messages() {
  const t = useT();
  const isNarrow = useMediaQuery("(max-width: 899px)");
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const { accessToken } = useAuth();
  const { profile } = useProfile();
  const socket = useSocket();
  const { syncConversations, markConversationRead } = useUnreadMessages() || {};
  const { snack, showSnack } = useSnack();
  const [searchParams] = useSearchParams();
  const withEmail = searchParams.get("with");
  const conversationParam = searchParams.get("conversation");
  const orderParam = searchParams.get("order");
  const [conversations, setConversations] = useState([]);
  const [active, setActive] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [search, setSearch] = useState("");
  const [body, setBody] = useState("");
  const [files, setFiles] = useState([]);
  const [fileError, setFileError] = useState("");
  const [loading, setLoading] = useState(true);
  const [threadLoading, setThreadLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const threadRef = useRef(null);
  const fileInputRef = useRef(null);
  const autoOpenedRef = useRef("");
  const autoSelectedReadRef = useRef(false);
  const openRequestRef = useRef(0);
  const listRequestRef = useRef(0);
  const activeIdRef = useRef(null);
  const activeRef = useRef(null);
  const conversationsRef = useRef([]);
  const currentUserIdRef = useRef(null);

  const currentUserId = useMemo(() => {
    // The profile id is hash-encoded for display, while message senderIds are
    // numeric user ids from the token. Always prefer the numeric token id so
    // the current user's own messages render on the sent side.
    if (accessToken) {
      try {
        const tokenId = jwtDecode(accessToken)?.id;
        if (tokenId != null) return tokenId;
      } catch {
        // Fall through to a numeric profile id when the token is unreadable.
      }
    }
    if (profile?.id != null && /^\d+$/.test(String(profile.id))) {
      return profile.id;
    }
    return null;
  }, [accessToken, profile?.id]);

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);
  useEffect(() => {
    activeRef.current = active;
  }, [active]);
  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);
  useEffect(() => {
    currentUserIdRef.current = currentUserId;
  }, [currentUserId]);

  const loadConversations = useCallback(
    async (options = {}) => {
      const silent = Boolean(options?.silent);
      const requestId = ++listRequestRef.current;
      if (!silent) setLoading(true);
      if (!silent) setError("");
      try {
        const data = await getConversations();
        if (requestId !== listRequestRef.current) return;
        const rows = data.data || [];
        setConversations(rows);
        conversationsRef.current = rows;
        syncConversations?.(rows);
      } catch (err) {
        if (requestId !== listRequestRef.current) return;
        if (!silent) setError(errorText(err, t));
      } finally {
        if (requestId === listRequestRef.current) {
          setLoading(false);
        }
      }
    },
    [syncConversations, t],
  );

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [active?.conversation?.length, activeId]);

  const open = useCallback(
    async (conversation) => {
      if (!conversation) return;
      const requestId = ++openRequestRef.current;
      setActiveId(conversation.id);
      setActive((current) =>
        current?.id === conversation.id ? current : null,
      );
      setThreadLoading(true);
      setError("");
      setBody("");
      setFiles([]);
      setFileError("");
      try {
        const data = await getConversation(conversation.id);
        if (requestId !== openRequestRef.current) return;
        setActive(data);
        try {
          await markConversationSeen(conversation.id);
          markConversationRead?.(conversation.id);
          if (requestId !== openRequestRef.current) return;
          setConversations((rows) =>
            rows.map((row) =>
              row.id === conversation.id ? { ...row, unread: 0 } : row,
            ),
          );
        } catch {
          // The thread is still readable if the read receipt fails.
        }
      } catch (err) {
        if (requestId !== openRequestRef.current) return;
        setError(errorText(err, t));
      } finally {
        if (requestId === openRequestRef.current) {
          setThreadLoading(false);
        }
      }
    },
    [markConversationRead, t],
  );

  // Live portal chat updates. The server emits `chat:message` and `chat:seen`
  // only to the authenticated user rooms of the conversation's participants.
  // All listeners are removed on unmount and the polling interval below keeps
  // the thread fresh when sockets are unavailable (tests, flaky networks).
  useEffect(() => {
    if (!socket || typeof socket.on !== "function") return undefined;

    const handleIncomingMessage = (payload) => {
      const message = payload?.message;
      const conversationId = payload?.conversationId ?? message?.conId;
      if (!conversationId || !message?.id) return;
      const currentId = currentUserIdRef.current;
      const senderIsSelf =
        currentId != null && Number(message.senderId) === Number(currentId);
      const isActive =
        String(activeIdRef.current || "") === String(conversationId);

      setActive((current) => {
        if (!current || String(current.id) !== String(conversationId)) {
          return current;
        }
        const list = Array.isArray(current.conversation)
          ? current.conversation
          : [];
        if (list.some((item) => item.id === message.id)) return current;
        return { ...current, conversation: [...list, message] };
      });

      const exists = conversationsRef.current.some(
        (row) => String(row.id) === String(conversationId),
      );
      if (!exists) {
        loadConversations({ silent: true });
      } else {
        setConversations((rows) => {
          const next = rows.map((row) => {
            if (String(row.id) !== String(conversationId)) return row;
            const alreadyLast = row.lastMessage?.id === message.id;
            const unread =
              senderIsSelf || isActive
                ? row.unread || 0
                : (row.unread || 0) + 1;
            return {
              ...row,
              lastMessage: message,
              messageCount: alreadyLast
                ? row.messageCount
                : (row.messageCount || 0) + 1,
              updatedAt: new Date().toISOString(),
              unread,
            };
          });
          return [...next].sort(
            (a, b) =>
              new Date(b.updatedAt || 0).getTime() -
              new Date(a.updatedAt || 0).getTime(),
          );
        });
      }

      if (!senderIsSelf && isActive) {
        markConversationSeen(conversationId)
          .then(() => {
            markConversationRead?.(conversationId);
            setConversations((rows) =>
              rows.map((row) =>
                String(row.id) === String(conversationId)
                  ? { ...row, unread: 0 }
                  : row,
              ),
            );
          })
          .catch(() => {
            // The message stays visible even if the receipt update fails.
          });
      }
    };

    const handleSeen = (payload) => {
      const conversationId = payload?.conversationId;
      const readerId = payload?.userId;
      if (!conversationId) return;
      const currentId = currentUserIdRef.current;
      const readerIsSelf =
        currentId != null && Number(readerId) === Number(currentId);

      setConversations((rows) =>
        rows.map((row) => {
          if (String(row.id) !== String(conversationId)) return row;
          const next = { ...row };
          if (readerIsSelf) next.unread = 0;
          if (
            !readerIsSelf &&
            row.lastMessage &&
            currentId != null &&
            Number(row.lastMessage.senderId) === Number(currentId)
          ) {
            next.lastMessage = { ...row.lastMessage, seen: true };
          }
          return next;
        }),
      );

      setActive((current) => {
        if (!current || String(current.id) !== String(conversationId)) {
          return current;
        }
        return {
          ...current,
          conversation: (current.conversation || []).map((message) => {
            if (currentId == null) return message;
            const mine = Number(message.senderId) === Number(currentId);
            if (readerIsSelf && !mine) return { ...message, seen: true };
            if (!readerIsSelf && mine) return { ...message, seen: true };
            return message;
          }),
        };
      });
    };

    socket.on("chat:message", handleIncomingMessage);
    socket.on("chat:seen", handleSeen);
    return () => {
      socket.off("chat:message", handleIncomingMessage);
      socket.off("chat:seen", handleSeen);
    };
  }, [socket, loadConversations, markConversationRead]);

  // Polling fallback for environments without a live socket connection.
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      loadConversations({ silent: true });
      const openId = activeIdRef.current;
      if (!openId) return;
      getConversation(openId)
        .then((data) => {
          if (String(activeIdRef.current || "") !== String(openId)) return;
          if (!activeRef.current) return;
          setActive((current) =>
            current && String(current.id) === String(openId)
              ? data
              : current,
          );
          const currentId = currentUserIdRef.current;
          const hasNewForMe = (data?.conversation || []).some(
            (message) =>
              currentId != null &&
              Number(message.senderId) !== Number(currentId) &&
              message.seen === false,
          );
          if (hasNewForMe) {
            markConversationSeen(openId)
              .then(() => {
                markConversationRead?.(openId);
                setConversations((rows) =>
                  rows.map((row) =>
                    String(row.id) === String(openId)
                      ? { ...row, unread: 0 }
                      : row,
                  ),
                );
              })
              .catch(() => {});
          }
        })
        .catch(() => {});
    }, 20000);
    return () => window.clearInterval(interval);
  }, [loadConversations, markConversationRead]);

  const handleCallEnded = useCallback(() => {
    if (activeId) open({ id: activeId });
    loadConversations();
  }, [activeId, open, loadConversations]);

  const voice = useVoiceCall({
    token: accessToken,
    currentUserId,
    onCallEnded: handleCallEnded,
  });

  useEffect(() => {
    if (loading) return;
    if (!conversationParam && !withEmail && !orderParam) return;
    const key = `${conversationParam || ""}|${withEmail || ""}|${orderParam || ""}`;
    if (autoOpenedRef.current === key) return;
    let target = null;
    if (conversationParam) {
      target = conversations.find(
        (conversation) => String(conversation.id) === String(conversationParam),
      );
    }
    if (!target && orderParam) {
      // Only the purchase-gated order thread matches an order deep link. A
      // pre-sale service enquiry can also surface the order context, but it
      // must not be opened in place of the real order thread.
      target = conversations.find(
        (conversation) =>
          conversation.context === "order" &&
          String(conversation.orderId) === String(orderParam),
      );
    }
    if (!target && withEmail) {
      const needle = withEmail.toLowerCase();
      target = conversations.find((conversation) =>
        (conversation.participants || []).some(
          (participant) => participant.email?.toLowerCase() === needle,
        ),
      );
    }
    if (target) {
      autoOpenedRef.current = key;
      open(target);
      return;
    }
    if (orderParam) {
      autoOpenedRef.current = key;
      (async () => {
        try {
          const conversation = await startOrderConversation(orderParam);
          await loadConversations();
          await open(conversation);
        } catch (err) {
          showSnack(errorText(err, t), "error");
        }
      })();
    }
  }, [
    loading,
    conversations,
    conversationParam,
    withEmail,
    orderParam,
    open,
    loadConversations,
    showSnack,
    t,
  ]);

  // On desktop only, open the newest conversation when it is already read and
  // no deep-link parameter was supplied. Never auto-open an unread thread,
  // because opening a thread marks it as seen.
  useEffect(() => {
    if (!isDesktop || loading || autoSelectedReadRef.current) return;
    if (conversationParam || orderParam || withEmail) return;
    if (activeId) return;
    if (!conversations.length) return;
    autoSelectedReadRef.current = true;
    const newest = [...conversations].sort(
      (a, b) =>
        new Date(b.updatedAt || 0).getTime() -
        new Date(a.updatedAt || 0).getTime(),
    )[0];
    if (!newest) return;
    const unreadCount =
      newest.unread == null ? 0 : Number(newest.unread);
    if (!Number.isFinite(unreadCount) || unreadCount > 0) return;
    open(newest);
  }, [
    isDesktop,
    loading,
    conversationParam,
    orderParam,
    withEmail,
    activeId,
    conversations,
    open,
  ]);

  const pickFiles = (event) => {
    const picked = Array.from(event.target.files || []);
    event.target.value = "";
    if (picked.length === 0) return;

    setFileError("");
    setFiles((current) => {
      const next = [...current];
      for (const file of picked) {
        if (next.length >= MAX_FILES) {
          setFileError(t("provider.messages.tooManyFiles", { count: MAX_FILES }));
          break;
        }
        if (file.size > MAX_FILE_BYTES) {
          setFileError(
            t("provider.messages.fileTooLarge", { name: file.name }),
          );
          continue;
        }
        const duplicate = next.some(
          (item) =>
            item.name === file.name &&
            item.size === file.size &&
            item.lastModified === file.lastModified,
        );
        if (!duplicate) next.push(file);
      }
      return next;
    });
  };

  const removeFile = (index) => {
    setFiles((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setFileError("");
  };

  const send = async () => {
    if (!active || sending) return;
    const targetId = active.id;
    const text = body.trim();
    if (!text && files.length === 0) return;
    setSending(true);
    setFileError("");
    try {
      const message = await sendChatMessage(targetId, text, files);
      setActive((current) => {
        if (!current || current.id !== targetId) return current;
        const list = current.conversation || [];
        if (list.some((item) => item.id === message.id)) return current;
        return {
          ...current,
          conversation: [...list, message],
        };
      });
      setConversations((rows) =>
        rows.map((row) => {
          if (row.id !== targetId) return row;
          const alreadyLast = row.lastMessage?.id === message.id;
          return {
            ...row,
            lastMessage: message,
            messageCount: alreadyLast
              ? row.messageCount
              : (row.messageCount || 0) + 1,
            updatedAt: new Date().toISOString(),
          };
        }),
      );
      setBody("");
      setFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setSending(false);
    }
  };

  const filtered = useMemo(() => {
    if (!search.trim()) return conversations;
    const needle = search.trim().toLowerCase();
    return conversations.filter(
      (conversation) =>
        (conversation.participants || []).some(
          (participant) =>
            participant.name?.toLowerCase().includes(needle) ||
            participant.email?.toLowerCase().includes(needle),
        ) ||
        conversation.order?.serviceTitle?.toLowerCase().includes(needle) ||
        conversation.service?.title?.toLowerCase().includes(needle) ||
        conversation.orderId?.toLowerCase?.().includes(needle) ||
        messagePreview(conversation, t).toLowerCase().includes(needle),
    );
  }, [conversations, search, t]);

  const withMissing =
    Boolean(withEmail) &&
    !loading &&
    !conversations.some((conversation) =>
      (conversation.participants || []).some(
        (participant) =>
          participant.email?.toLowerCase() === withEmail.toLowerCase(),
      ),
    );

  const unread = conversations.reduce(
    (sum, conversation) => sum + (conversation.unread || 0),
    0,
  );

  const activeParticipant = otherParticipant(active);
  const activeName =
    active?.context === "timeline"
      ? t("provider.messages.cohortChat", "Cohort chat")
      : activeParticipant?.name ||
        activeParticipant?.email ||
        t("provider.messages.conversation");
  const messages = useMemo(() => {
    const list = active?.conversation || [];
    return [...list].sort((a, b) => Number(a.timestamp) - Number(b.timestamp));
  }, [active]);
  const showSenderIdentity =
    active?.context === "timeline" || (active?.participants || []).length > 1;

  return (
    <div className="ga-page-enter">
      {snack}
      <PageHeader
        title={t("home.messages")}
        subtitle={t("provider.messages.subtitle")}
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            loading={loading}
            onClick={() => {
              loadConversations();
              if (active) open(active);
            }}
          >
            {t("provider.common.refresh")}
          </Button>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      {withMissing && (
        <div
          style={{
            background: C.white,
            border: `1px solid ${C.border}`,
            borderRadius: "9px",
            padding: "10px 13px",
            marginBottom: "12px",
            fontSize: "12px",
            color: C.muted,
            lineHeight: 1.55,
          }}
        >
          {t("provider.messages.missingConversation", { email: withEmail })}
        </div>
      )}

      <div
        className="ga-grid-2"
        style={{
          display: "grid",
          gridTemplateColumns: "300px 1fr",
          gap: "12px",
          alignItems: "stretch",
        }}
      >
        <Card
          style={{
            overflow: "hidden",
            display: isNarrow && active ? "none" : "flex",
            flexDirection: "column",
            maxHeight: isNarrow ? "none" : "620px",
          }}
        >
          <CardHeader
            title={t("provider.messages.conversations")}
            subtitle={`${t("provider.messages.total", { count: conversations.length })}${unread ? t("provider.messages.unreadSuffix", { count: unread }) : ""}`}
          />
          <div style={{ padding: "10px 12px" }}>
            <div style={{ position: "relative" }}>
              <Search
                size={13}
                color={C.muted}
                style={{
                  position: "absolute",
                  left: "10px",
                  top: "50%",
                  transform: "translateY(-50%)",
                }}
              />
              <Input
                style={{ paddingLeft: "29px" }}
                placeholder={t("provider.messages.searchPlaceholder")}
                aria-label={t("provider.messages.searchPlaceholder")}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>
          <div style={{ flex: 1, overflowY: "auto" }} className="ga-scroll">
            {loading ? (
              <Loading label={t("provider.messages.loading")} />
            ) : filtered.length === 0 ? (
              <EmptyState
                title={t("provider.messages.emptyTitle")}
                text={t("provider.messages.emptyText")}
              />
            ) : (
              filtered.map((conversation) => {
                const participant = otherParticipant(conversation);
                const selected = activeId === conversation.id;
                const name =
                  participant?.name || t("home.roleClient");
                return (
                  <button
                    key={conversation.id}
                    type="button"
                    onClick={() => open(conversation)}
                    className="ga-row"
                    style={{
                      width: "100%",
                      display: "flex",
                      gap: "9px",
                      alignItems: "flex-start",
                      padding: "10px 13px",
                      border: "none",
                      borderBottom: `1px solid rgb(var(--paper-line))`,
                      background: selected
                        ? "rgb(var(--paper-subtle))"
                        : "rgb(var(--white))",
                      cursor: "pointer",
                      textAlign: "left",
                      fontFamily: "inherit",
                    }}
                  >
                    <Avatar
                      src={participant?.image}
                      name={name}
                      size={34}
                      style={{ marginTop: "1px" }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: "6px",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "12.5px",
                            fontWeight: 600,
                            color: C.text,
                          }}
                        >
                          {name}
                        </span>
                        <span
                          style={{
                            fontSize: "12px",
                            color: C.muted,
                            flexShrink: 0,
                          }}
                        >
                          {timeAgo(conversation.updatedAt, t)}
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          color: C.muted,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {messagePreview(conversation, t)}
                      </div>
                      {conversation.order ? (
                        <div
                          style={{
                            marginTop: "3px",
                            display: "flex",
                            alignItems: "center",
                            gap: "4px",
                            fontSize: "12px",
                            color: C.blue,
                            fontWeight: 600,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          <ShoppingBag size={10} style={{ flexShrink: 0 }} />
                          <span
                            style={{
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            #{conversation.order.orderId} ·{" "}
                            {conversation.order.serviceTitle}
                          </span>
                        </div>
                      ) : conversation.service ? (
                        <div
                          style={{
                            marginTop: "3px",
                            display: "flex",
                            alignItems: "center",
                            gap: "4px",
                            fontSize: "12px",
                            color: C.blue,
                            fontWeight: 600,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          <Tag size={10} style={{ flexShrink: 0 }} />
                          <span
                            style={{
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {conversation.service.title}
                          </span>
                        </div>
                      ) : conversation.context === "timeline" ? (
                        <div
                          style={{
                            marginTop: "3px",
                            display: "flex",
                            alignItems: "center",
                            gap: "4px",
                            fontSize: "12px",
                            color: C.blue,
                            fontWeight: 600,
                          }}
                        >
                          <Users size={10} style={{ flexShrink: 0 }} />
                          <span>{t("provider.messages.cohortChat", "Cohort chat")}</span>
                        </div>
                      ) : (
                        <div
                          style={{
                            marginTop: "3px",
                            fontSize: "12px",
                            color: "rgb(var(--c-amber-800))",
                            fontWeight: 600,
                          }}
                        >
                          {t("provider.messages.generalEnquiry")}
                        </div>
                      )}
                    </div>
                    {conversation.unread > 0 && (
                      <Badge tone="red">{conversation.unread}</Badge>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </Card>

        <Card
          style={{
            display: isNarrow && !active ? "none" : "flex",
            flexDirection: "column",
            height: isNarrow ? "calc(100dvh - 250px)" : undefined,
            minHeight: isNarrow ? "380px" : "480px",
            maxHeight: isNarrow ? "none" : "620px",
          }}
        >
          {!active ? (
            <div
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <EmptyState
                icon={Inbox}
                title={t("provider.messages.selectTitle")}
                text={t("provider.messages.selectText")}
              />
            </div>
          ) : (
            <>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "12px 15px",
                  borderBottom: `1px solid ${C.border}`,
                }}
              >
                {isNarrow && (
                  <Button
                    variant="secondary"
                    icon={ArrowLeft}
                    onClick={() => {
                      setActive(null);
                      setActiveId(null);
                    }}
                    aria-label={t("provider.messages.backToList")}
                    style={{ padding: "0 10px", flexShrink: 0 }}
                  />
                )}
                <Avatar
                  src={activeParticipant?.image}
                  name={activeName}
                  size={38}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "7px",
                      flexWrap: "wrap",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "13.5px",
                        fontWeight: 600,
                        color: C.text,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {activeName}
                    </span>
                    {active.order ? (
                      <Badge tone="green">
                        <ShieldCheck size={11} />
                        {t("provider.messages.orderLinked")}
                      </Badge>
                    ) : active.context === "timeline" ? (
                      <Badge tone="blue">
                        <Users size={11} />
                        {t("provider.messages.cohortChat", "Cohort chat")}
                      </Badge>
                    ) : active.service ? (
                      <Badge tone="blue">
                        <Tag size={11} />
                        {t("provider.messages.serviceEnquiry")}
                      </Badge>
                    ) : (
                      <Badge tone="warn">
                        {t("provider.messages.generalEnquiry")}
                      </Badge>
                    )}
                  </div>
                  <div
                    style={{
                      fontSize: "12px",
                      color: C.muted,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {active.context === "timeline"
                      ? t("provider.messages.cohortChatHint", "")
                      : activeParticipant?.email || t("home.roleClient")}
                  </div>
                </div>
                {active.context !== "timeline" &&
                  (active.participants || []).length <= 1 && (
                    <Button
                      variant="secondary"
                      icon={Phone}
                      onClick={() => voice.startCall(active)}
                      aria-label={t("calls.startAria")}
                      title={t("calls.start")}
                      style={{ padding: "0 11px", flexShrink: 0 }}
                    />
                  )}
              </div>

              <div style={{ padding: "10px 15px 0" }}>
                {active.context === "timeline" ? (
                  <div
                    style={{
                      margin: "0 0 12px",
                      padding: "10px 13px",
                      borderRadius: "9px",
                      border: `1px solid ${C.border}`,
                      background: C.light,
                      color: C.text,
                      fontSize: "12px",
                      lineHeight: 1.55,
                    }}
                  >
                    {t(
                      "provider.messages.cohortChatHint",
                      "This conversation is the shared chat for an enrolled course cohort. Everyone enrolled in the cohort can read and write here.",
                    )}
                  </div>
                ) : active.service ? (
                  <ServiceContextCard
                    service={active.service}
                    order={active.order}
                    t={t}
                  />
                ) : active.order ? (
                  <OrderContextCard order={active.order} t={t} />
                ) : (
                  <NoOrderNotice t={t} />
                )}
                <div
                  style={{
                    display: "flex",
                    gap: "8px",
                    flexWrap: "wrap",
                    alignItems: "center",
                    marginBottom: "10px",
                  }}
                >
                  {active.order && (
                    <Button to={`/dashboard/orders/${active.order.orderId}`}
                        variant="secondary"
                        icon={ExternalLink}
                        style={{ padding: "5px 9px", fontSize: "12px" }}
                      >
                        {t("provider.messages.viewOrder")}
                      </Button>
                  )}
                  {active.order && (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        fontSize: "12px",
                        color: C.muted,
                      }}
                    >
                      <Users size={12} />
                      {active.order.client?.name || t("home.roleClient")} ↔{" "}
                      {active.order.provider?.name ||
                        t("provider.role.serviceProvider")}
                    </span>
                  )}
                </div>
              </div>

              {threadLoading ? (
                <Loading label={t("provider.messages.loadingThread")} />
              ) : (
                <>
                  <div
                    ref={threadRef}
                    style={{
                      flex: 1,
                      overflowY: "auto",
                      padding: "14px 16px",
                      background: C.light,
                    }}
                    className="ga-scroll"
                  >
                    {messages.length === 0 ? (
                      <div
                        style={{
                          textAlign: "center",
                          fontSize: "12px",
                          color: C.muted,
                          padding: "30px",
                        }}
                      >
                        {t("provider.messages.emptyThread")}
                      </div>
                    ) : (
                      messages.map((message) => {
                        if (message.type === "call") {
                          return (
                            <CallMessage
                              key={message.id}
                              message={message}
                              t={t}
                              currentUserId={currentUserId}
                              onCallBack={() => voice.startCall(active)}
                            />
                          );
                        }
                        const mine =
                          currentUserId !== null
                            ? Number(message.senderId) ===
                              Number(currentUserId)
                            : !(active.participants || []).some(
                                (participant) =>
                                  Number(participant.id) ===
                                  Number(message.senderId),
                              );
                        const sender = !mine
                          ? senderForMessage(message, active)
                          : null;
                        const senderName =
                          sender?.name || sender?.email || activeName;
                        return (
                          <div
                            key={message.id}
                            data-testid="chat-message"
                            data-message-id={message.id}
                            data-mine={mine ? "true" : "false"}
                            style={{
                              display: "flex",
                              gap: "7px",
                              justifyContent: mine ? "flex-end" : "flex-start",
                              alignItems: "flex-end",
                              marginBottom: "10px",
                            }}
                          >
                            {!mine && (
                              <Avatar
                                src={
                                  showSenderIdentity
                                    ? sender?.image
                                    : activeParticipant?.image
                                }
                                name={
                                  showSenderIdentity ? senderName : activeName
                                }
                                size={26}
                              />
                            )}
                            <div
                              style={{
                                maxWidth: "78%",
                                display: "flex",
                                flexDirection: "column",
                                alignItems: mine ? "flex-end" : "flex-start",
                                gap: "3px",
                              }}
                            >
                              {!mine && showSenderIdentity && (
                                <span
                                  style={{
                                    fontSize: "12px",
                                    fontWeight: 600,
                                    color: C.muted,
                                    maxWidth: "100%",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {senderName}
                                </span>
                              )}
                              <div
                                style={{
                                  maxWidth: "100%",
                                  background: mine
                                    ? C.blue
                                    : "rgb(var(--white))",
                                  color: mine
                                    ? "rgb(var(--on-solid))"
                                    : C.text,
                                  border: mine
                                    ? "none"
                                    : `1px solid ${C.border}`,
                                  borderRadius: mine
                                    ? "12px 12px 3px 12px"
                                    : "12px 12px 12px 3px",
                                  padding: "8px 11px",
                                  fontSize: "12.5px",
                                  lineHeight: 1.5,
                                }}
                              >
                                {message.body && (
                                  <div
                                    style={{
                                      whiteSpace: "pre-wrap",
                                      wordBreak: "break-word",
                                    }}
                                  >
                                    {message.body}
                                  </div>
                                )}
                                <AttachmentList
                                  attachments={message.attachments}
                                  mine={mine}
                                  t={t}
                                />
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "flex-end",
                                    gap: "4px",
                                    fontSize: "12px",
                                    opacity: 0.75,
                                    marginTop: "4px",
                                    textAlign: "right",
                                  }}
                                >
                                  {message.timestamp
                                    ? new Date(
                                        Number(message.timestamp),
                                      ).toLocaleTimeString("en-GB", {
                                        hour: "2-digit",
                                        minute: "2-digit",
                                      })
                                    : ""}
                                  {mine && (
                                    <span
                                      style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "2px",
                                      }}
                                    >
                                      <CheckCheck
                                        size={12}
                                        aria-hidden="true"
                                      />
                                      {message.seen
                                        ? t("provider.messages.seen")
                                        : t("provider.messages.sent")}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                  <div
                    style={{
                      display: "grid",
                      gap: "7px",
                      padding: "10px 12px",
                      borderTop: `1px solid ${C.border}`,
                      background: C.white,
                    }}
                  >
                    {fileError && (
                      <div
                        role="alert"
                        style={{
                          fontSize: "12px",
                          color: C.red,
                          lineHeight: 1.45,
                        }}
                      >
                        {fileError}
                      </div>
                    )}
                    {files.length > 0 && (
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "6px",
                        }}
                      >
                        {files.map((file, index) => (
                          <span
                            key={`${file.name}-${file.size}-${file.lastModified}`}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "5px",
                              maxWidth: "100%",
                              padding: "4px 5px 4px 8px",
                              borderRadius: "7px",
                              background: C.light,
                              border: `1px solid ${C.border}`,
                              fontSize: "12px",
                              color: C.muted,
                            }}
                          >
                            <FileText size={12} style={{ flexShrink: 0 }} />
                            <span
                              style={{
                                maxWidth: "180px",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {file.name}
                            </span>
                            <span style={{ flexShrink: 0 }}>
                              {formatBytes(file.size)}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeFile(index)}
                              aria-label={t("provider.messages.removeAttachment", {
                                name: file.name,
                              })}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                width: "18px",
                                height: "18px",
                                border: "none",
                                borderRadius: "5px",
                                background: "transparent",
                                color: C.muted,
                                cursor: "pointer",
                                padding: 0,
                              }}
                            >
                              <X size={12} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    <div style={{ display: "flex", gap: "7px", alignItems: "center" }}>
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        hidden
                        accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                        onChange={pickFiles}
                      />
                      <Button
                        variant="secondary"
                        icon={Paperclip}
                        onClick={() => fileInputRef.current?.click()}
                        disabled={sending}
                        aria-label={t("provider.messages.attach")}
                        title={t("provider.messages.attach")}
                        style={{ padding: "0 10px", flexShrink: 0 }}
                      />
                      <Input
                        placeholder={t("provider.messages.placeholder")}
                        aria-label={t("provider.messages.placeholder")}
                        value={body}
                        maxLength={1000}
                        onChange={(event) => setBody(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" && !event.shiftKey) {
                            event.preventDefault();
                            send();
                          }
                        }}
                      />
                      <Button
                        icon={Send}
                        loading={sending}
                        onClick={send}
                        disabled={!body.trim() && files.length === 0}
                      >
                        {t("provider.common.send")}
                      </Button>
                    </div>
                    <div style={{ fontSize: "12px", color: C.muted }}>
                      {t("provider.messages.attachHint", { count: MAX_FILES })}
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </Card>
      </div>
      <CallOverlay voice={voice} t={t} />
    </div>
  );
}
