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
  ArrowLeft,
  CheckCheck,
  Download,
  FileText,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  ExternalLink,
  Phone,
  Paperclip,
  X,
  Clock,
} from "lucide-react";
import { useAuth } from "../../../../contexts/AuthContext";
import { useUnreadMessages } from "../../../../contexts/UnreadMessagesContext";
import {
  getConversation,
  getConversations,
  markConversationSeen,
  sendChatMessage,
  startOrderConversation,
} from "../../../../api/providerPortalApi";
import { useT } from "../../../../i18n/index.jsx";
import CallOverlay from "../../../chat/CallOverlay";
import CallMessage from "../../../chat/CallMessage";
import useVoiceCall from "../../../chat/useVoiceCall";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  InlineNotice,
  Input,
  LoadingState,
  PageHeader,
  errorText,
  formatDateTime,
  formatMoney,
  formatTime,
  statusLabel,
  timeAgo,
} from "../../clientUi";

function otherParticipant(conversation) {
  return conversation?.participants?.[0] || null;
}

function formatBytes(value) {
  const bytes = Number(value) || 0;
  if (bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const MAX_FILES = 5;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

function MessageAttachments({ attachments, own, t }) {
  if (!Array.isArray(attachments) || attachments.length === 0) return null;
  return (
    <div className="mt-2 space-y-2">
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
              className="block"
              title={attachment.name}
            >
              <img
                src={attachment.url}
                alt={attachment.name || t("client.messages.attachment")}
                className="max-h-56 max-w-full rounded-xl border border-paper-line object-cover"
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
            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
              own
                ? "border-on-solid/30 bg-on-solid/10 text-on-solid"
                : "border-ink-300 bg-white text-ink-900"
            }`}
          >
            <FileText size={15} className="shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">
              {attachment.name || t("client.messages.attachment")}
            </span>
            <span className="shrink-0 text-xs opacity-70">
              {formatBytes(attachment.size)}
            </span>
            <Download size={13} className="shrink-0" aria-hidden="true" />
          </a>
        );
      })}
    </div>
  );
}

function OrderContext({ order, t }) {
  if (!order) return null;
  return (
    <div className="rounded-xl border border-paper-line bg-paper-subtle p-3 text-xs text-ink-600">
      <div className="flex flex-wrap items-center gap-2">
        <ShoppingBag size={14} className="text-ink-900" aria-hidden="true" />
        <span className="font-mono font-semibold text-ink-950">
          #{order.orderId}
        </span>
        <span className="font-semibold text-ink-950">
          {order.serviceTitle ||
            t("client.messages.orderContext.service", "Service")}
        </span>
        {order.optionLabel && <span>· {order.optionLabel}</span>}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>{formatMoney(order.amount, order.currency)}</span>
        <span>
          {order.serviceType === "timeline"
            ? t("client.orders.timelineShort", "Timeline")
            : t("client.orders.oneTimeShort", "One-time")}
        </span>
        {order.provider?.name && (
          <span>
            {t("client.messages.orderContext.provider", "Provider: {name}", {
              name: order.provider.name,
            })}
          </span>
        )}
        {order.client?.name && (
          <span>
            {t("client.messages.orderContext.client", "Client: {name}", {
              name: order.client.name,
            })}
          </span>
        )}
        <Badge tone={order.status === "completed" ? "green" : "slate"}>
          {statusLabel(order.status, t)}
        </Badge>
        <Link
          to={`/dashboard/orders/${order.orderId}`}
          className="inline-flex items-center gap-1 font-semibold text-ink-900 hover:text-ink-950"
        >
          {t("client.messages.viewOrder", "View order")}{" "}
          <ExternalLink size={11} aria-hidden="true" />
        </Link>
      </div>
      {(order.acceptanceDeadline || order.dueAt || order.reviewEndsAt) && (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-500">
          {order.status === "pending_acceptance" && order.acceptanceDeadline && (
            <span className="inline-flex items-center gap-1">
              <Clock size={11} aria-hidden="true" />
              {t("order.deadline.acceptance", "Accept by {date}", {
                date: formatDateTime(order.acceptanceDeadline),
              })}
            </span>
          )}
          {order.dueAt && order.status !== "cancelled" && order.status !== "refunded" && (
            <span className="inline-flex items-center gap-1">
              <Clock size={11} aria-hidden="true" />
              {t("order.deadline.completion", "Complete by {date}", {
                date: formatDateTime(order.dueAt),
              })}
            </span>
          )}
          {order.status === "pending_completion" && order.reviewEndsAt && (
            <span className="inline-flex items-center gap-1">
              <Clock size={11} aria-hidden="true" />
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
export default function ClientMessages() {
  const t = useT();
  const { accessToken } = useAuth();
  const { syncConversations, markConversationRead } = useUnreadMessages() || {};
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedConversation = searchParams.get("conversation") || "";
  const requestedWith = searchParams.get("with") || "";
  const requestedOrder = searchParams.get("order") || "";

  const [conversations, setConversations] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [search, setSearch] = useState("");
  const [withNotice, setWithNotice] = useState("");

  const [selectedId, setSelectedId] = useState(null);
  const [thread, setThread] = useState(null);
  const [threadLoading, setThreadLoading] = useState(false);
  const [threadError, setThreadError] = useState("");
  const [body, setBody] = useState("");
  const [files, setFiles] = useState([]);
  const [fileError, setFileError] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [listReloadKey, setListReloadKey] = useState(0);
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const orderResolvedRef = useRef("");
  const autoOpenedQueryRef = useRef("");
  const threadRequestRef = useRef(0);

  const pickFiles = (event) => {
    const picked = Array.from(event.target.files || []);
    event.target.value = "";
    if (picked.length === 0) return;
    setFileError("");
    setFiles((current) => {
      const next = [...current];
      for (const file of picked) {
        if (next.length >= MAX_FILES) {
          setFileError(t("client.messages.tooManyFiles", { count: MAX_FILES }));
          break;
        }
        if (file.size > MAX_FILE_BYTES) {
          setFileError(
            t("client.messages.fileTooLarge", { name: file.name }),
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

  const currentUserId = useMemo(() => {
    if (!accessToken) return null;
    try {
      return jwtDecode(accessToken)?.id ?? null;
    } catch {
      return null;
    }
  }, [accessToken]);

  const loadConversations = useCallback(async () => {
    setListLoading(true);
    setListError("");
    try {
      const response = await getConversations();
      const rows = response?.data || [];
      setConversations(rows);
      syncConversations?.(rows);
    } catch (err) {
      setListError(errorText(err, t("client.messages.loadError"), t));
    } finally {
      setListLoading(false);
    }
  }, [syncConversations, t]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations, listReloadKey]);

  // Resolve ?conversation=<id>, ?with=<email|id|name> and ?order=<orderId>
  // once conversations are loaded. Order links always open the order thread,
  // creating it on the server the first time.
  useEffect(() => {
    if (!requestedConversation && !requestedWith && !requestedOrder) {
      autoOpenedQueryRef.current = "";
      return;
    }
    if (selectedId) return;
    if (listLoading) return;
    const queryKey = `${requestedConversation}|${requestedWith}|${requestedOrder}`;
    if (autoOpenedQueryRef.current === queryKey) return;

    let match = null;
    if (requestedConversation) {
      match = conversations.find(
        (item) => String(item.id) === String(requestedConversation),
      );
    }
    if (!match && requestedOrder) {
      match = conversations.find(
        (item) => String(item.orderId) === String(requestedOrder),
      );
    }
    if (!match && requestedWith) {
      const needle = requestedWith.trim().toLowerCase();
      match = conversations.find((item) => {
        if (String(item.id) === requestedWith) return true;
        return (item.participants || []).some(
          (participant) =>
            String(participant.id) === requestedWith ||
            participant.email?.toLowerCase() === needle ||
            participant.name?.toLowerCase() === needle,
        );
      });
      if (!match) {
        setWithNotice(
          t("client.messages.notFound", null, { value: requestedWith }),
        );
      }
    }
    if (match) {
      autoOpenedQueryRef.current = queryKey;
      setWithNotice("");
      setSelectedId(match.id);
      return;
    }
    if (requestedOrder && orderResolvedRef.current !== requestedOrder) {
      orderResolvedRef.current = requestedOrder;
      autoOpenedQueryRef.current = queryKey;
      (async () => {
        try {
          const conversation = await startOrderConversation(requestedOrder);
          setConversations((current) => [conversation, ...current]);
          setSelectedId(conversation.id);
        } catch (err) {
          orderResolvedRef.current = "";
          autoOpenedQueryRef.current = "";
          setWithNotice(errorText(err, t("client.messages.loadError"), t));
        }
      })();
    }
  }, [
    conversations,
    selectedId,
    listLoading,
    requestedConversation,
    requestedWith,
    requestedOrder,
    t,
  ]);

  const loadThread = useCallback(
    async (conversationId) => {
      const requestId = ++threadRequestRef.current;
      setThreadLoading(true);
      setThreadError("");
      setSendError("");
      try {
        const response = await getConversation(conversationId);
        if (requestId !== threadRequestRef.current) return;
        setThread(response);
        setConversations((current) =>
          current.map((item) =>
            item.id === conversationId ? { ...item, unread: 0 } : item,
          ),
        );
        try {
          await markConversationSeen(conversationId);
          markConversationRead?.(conversationId);
        } catch {
          // Reading the thread still works even if the seen update fails.
        }
      } catch (err) {
        if (requestId !== threadRequestRef.current) return;
        setThread(null);
        setThreadError(errorText(err, t("client.messages.threadError"), t));
      } finally {
        if (requestId === threadRequestRef.current) {
          setThreadLoading(false);
        }
      }
    },
    [markConversationRead, t],
  );

  const handleCallEnded = useCallback(() => {
    if (selectedId) loadThread(selectedId);
    setListReloadKey((key) => key + 1);
  }, [selectedId, loadThread]);

  const voice = useVoiceCall({
    token: accessToken,
    currentUserId,
    onCallEnded: handleCallEnded,
  });

  useEffect(() => {
    if (!selectedId) {
      setThread(null);
      return;
    }
    loadThread(selectedId);
  }, [selectedId, loadThread]);

  useEffect(() => {
    if (thread?.conversation?.length) {
      const container = messagesContainerRef.current;
      if (container) container.scrollTop = container.scrollHeight;
    }
  }, [thread?.conversation?.length, thread?.id]);

  const selectConversation = (conversationId) => {
    setSelectedId(conversationId);
    setWithNotice("");
    setSendError("");
    setBody("");
    setFiles([]);
    setFileError("");
    const next = new URLSearchParams(searchParams);
    next.delete("with");
    next.delete("order");
    next.set("conversation", String(conversationId));
    setSearchParams(next, { replace: true });
  };

  const closeThread = () => {
    threadRequestRef.current += 1;
    setSelectedId(null);
    setThread(null);
    setSendError("");
    setThreadLoading(false);
    const next = new URLSearchParams(searchParams);
    next.delete("conversation");
    next.delete("with");
    next.delete("order");
    setSearchParams(next, { replace: true });
  };

  const filteredConversations = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return conversations;
    return conversations.filter((conversation) => {
      const participant = otherParticipant(conversation);
      return (
        participant?.name?.toLowerCase().includes(needle) ||
        participant?.email?.toLowerCase().includes(needle) ||
        conversation.lastMessage?.body?.toLowerCase().includes(needle)
      );
    });
  }, [conversations, search]);

  const handleSend = async (event) => {
    event.preventDefault();
    if (!selectedId) return;
    const targetId = selectedId;
    const text = body.trim();
    if ((!text && files.length === 0) || sending) return;
    setSending(true);
    setSendError("");
    setFileError("");
    try {
      const message = await sendChatMessage(targetId, text, files);
      setThread((current) =>
        current && String(current.id) === String(targetId)
          ? {
              ...current,
              conversation: [...(current.conversation || []), message],
            }
          : current,
      );
      setConversations((current) =>
        current.map((item) =>
          item.id === targetId
            ? {
                ...item,
                lastMessage: message,
                messageCount: (item.messageCount || 0) + 1,
                updatedAt: new Date().toISOString(),
              }
            : item,
        ),
      );
      if (String(selectedId) === String(targetId)) {
        setBody("");
        setFiles([]);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
      textareaRef.current?.focus();
    } catch (err) {
      setSendError(errorText(err, t("client.messages.sendError"), t));
    } finally {
      setSending(false);
    }
  };

  const messages = useMemo(() => {
    const list = thread?.conversation || [];
    return [...list].sort((a, b) => Number(a.timestamp) - Number(b.timestamp));
  }, [thread]);

  const isOwnMessage = (message) => {
    if (currentUserId !== null) {
      return Number(message.senderId) === Number(currentUserId);
    }
    const otherIds = new Set(
      (thread?.participants || []).map((participant) => String(participant.id)),
    );
    return !otherIds.has(String(message.senderId));
  };

  const hasOrder =
    Boolean(thread?.orderId) ||
    Boolean(thread?.lastMessage?.orderId) ||
    messages.some((message) => Boolean(message.orderId));

  const activeParticipant = otherParticipant(thread);
  const activeTitle = thread
    ? activeParticipant?.name ||
      activeParticipant?.email ||
      t("client.messages.conversation")
    : "";

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("home.messages")}
        description={t("client.messages.description")}
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            loading={listLoading}
            onClick={() => {
              setListReloadKey((key) => key + 1);
              if (selectedId) loadThread(selectedId);
            }}
          >
            {t("client.common.refresh")}
          </Button>
        }
      />

      {withNotice && <InlineNotice tone="error">{withNotice}</InlineNotice>}

      <div className="overflow-hidden rounded-2xl border border-paper-line bg-white">
        <div className="grid min-h-[32rem] lg:grid-cols-[20rem_minmax(0,1fr)]">
          <section
            aria-label={t("client.messages.listAria")}
            className={`${selectedId ? "hidden lg:flex" : "flex"} min-h-0 flex-col border-b border-ink-200 lg:border-b-0 lg:border-r`}
          >
            <div className="border-b border-ink-100 p-3">
              <label htmlFor="conversation-search" className="sr-only">
                {t("client.messages.searchLabel")}
              </label>
              <div className="relative">
                <Search
                  size={17}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"
                  aria-hidden="true"
                />
                <Input
                  id="conversation-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t("client.messages.searchPlaceholder")}
                  className="pl-10"
                />
              </div>
            </div>

            {listError ? (
              <div className="p-4">
                <ErrorState
                  title={t("client.messages.listUnavailable")}
                  message={listError}
                  onRetry={() => setListReloadKey((key) => key + 1)}
                />
              </div>
            ) : listLoading ? (
              <div className="p-4">
                <LoadingState
                  label={t("client.messages.listLoading")}
                  rows={3}
                />
              </div>
            ) : filteredConversations.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title={
                  search
                    ? t("client.messages.noMatchTitle")
                    : t("client.messages.noConversationsTitle")
                }
                description={
                  search
                    ? t("client.messages.noMatchBody")
                    : t("client.messages.noConversationsBody")
                }
                action={
                  !search && (
                    <Link
                      to="/dashboard/orders"
                      className="inline-flex min-h-11 items-center rounded-xl border border-ink-300 bg-white px-4 py-2.5 text-sm font-semibold text-ink-700 hover:border-brand-600 hover:text-ink-900"
                    >
                      {t("client.messages.goOrders")}
                    </Link>
                  )
                }
              />
            ) : (
              <ul className="min-h-0 flex-1 divide-y divide-ink-100 overflow-y-auto">
                {filteredConversations.map((conversation) => {
                  const participant = otherParticipant(conversation);
                  const title =
                    participant?.name ||
                    participant?.email ||
                    t("client.messages.conversation");
                  const preview =
                    conversation.lastMessage?.type === "call"
                      ? t("calls.preview")
                      : conversation.lastMessage?.body ||
                        (conversation.lastMessage?.attachments?.length === 1
                      ? conversation.lastMessage.attachments[0]?.name ||
                        t("client.messages.attachmentPreviewOne")
                      : conversation.lastMessage?.attachments?.length > 1
                        ? t("client.messages.attachmentPreviewMany", {
                            count: conversation.lastMessage.attachments.length,
                          })
                        : t("client.messages.noMessagesPreview"));
                  const selected =
                    String(selectedId) === String(conversation.id);
                  return (
                    <li key={conversation.id}>
                      <button
                        type="button"
                        onClick={() => selectConversation(conversation.id)}
                        aria-pressed={selected}
                        className={`flex min-h-20 w-full items-start gap-3 px-4 py-3 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink-900 ${
                          selected ? "bg-brand-50" : "hover:bg-paper-subtle"
                        }`}
                      >
                        <Avatar
                          src={participant?.image}
                          name={title}
                          size="md"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-semibold text-ink-950">
                              {title}
                            </span>
                            <span className="shrink-0 text-xs text-ink-500">
                              {timeAgo(
                                conversation.updatedAt ||
                                  conversation.lastMessage?.timestamp,
                                t,
                              )}
                            </span>
                          </span>
                          <span className="mt-0.5 flex items-center gap-2">
                            <span className="min-w-0 flex-1">
                              <span className="line-clamp-1 block text-sm text-ink-500">
                                {preview}
                              </span>
                              {conversation.order && (
                                <span className="mt-0.5 line-clamp-1 block text-xs font-semibold text-ink-900">
                                  #{conversation.order.orderId} ·{" "}
                                  {conversation.order.serviceTitle}
                                </span>
                              )}
                            </span>
                            {conversation.unread > 0 && (
                              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-solid px-1.5 py-0.5 text-xs font-bold text-white">
                                {conversation.unread}
                              </span>
                            )}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section
            aria-label={t("client.messages.conversation")}
            className={`${selectedId ? "flex" : "hidden lg:flex"} min-h-0 flex-col`}
          >
            {!selectedId ? (
              <div className="flex flex-1 items-center justify-center">
                <EmptyState
                  icon={MessageSquare}
                  title={t("client.messages.selectTitle")}
                  description={t("client.messages.selectBody")}
                />
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-3 border-b border-ink-100 px-3 py-3 sm:px-4">
                  <button
                    type="button"
                    onClick={closeThread}
                    aria-label={t("client.messages.back")}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-ink-500 hover:bg-ink-100 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 lg:hidden"
                  >
                    <ArrowLeft size={20} aria-hidden="true" />
                  </button>
                  <Avatar
                    src={activeParticipant?.image}
                    name={activeTitle}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink-950">
                      {activeTitle}
                    </p>
                    <p className="truncate text-xs text-ink-500">
                      {activeParticipant?.email ||
                        t("client.messages.serviceProvider")}
                    </p>
                  </div>
                  {hasOrder && (
                    <Badge tone="green">
                      <ShieldCheck size={12} aria-hidden="true" />
                      {t("client.messages.orderConversation")}
                    </Badge>
                  )}
                  <Button
                    variant="secondary"
                    icon={Phone}
                    onClick={() => voice.startCall(thread)}
                    aria-label={t("calls.startAria")}
                    title={t("calls.start")}
                  >
                    {t("calls.start")}
                  </Button>
                  <button
                    type="button"
                    onClick={() => loadThread(selectedId)}
                    aria-label={t("client.messages.refreshThread")}
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-ink-500 hover:bg-ink-100 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                  >
                    <RefreshCw size={18} aria-hidden="true" />
                  </button>
                </div>

                {thread?.order && (
                  <div className="border-b border-ink-100 px-3 py-3 sm:px-4">
                    <OrderContext order={thread.order} t={t} />
                  </div>
                )}

                <div
                  ref={messagesContainerRef}
                  className="min-h-0 flex-1 overflow-y-auto bg-paper-subtle px-3 py-4 sm:px-4"
                >
                  {threadError ? (
                    <ErrorState
                      title={t("client.messages.threadUnavailable")}
                      message={threadError}
                      onRetry={() => loadThread(selectedId)}
                    />
                  ) : threadLoading ? (
                    <LoadingState
                      label={t("client.messages.threadLoading")}
                      rows={3}
                    />
                  ) : messages.length === 0 ? (
                    <EmptyState
                      icon={MessageSquare}
                      title={t("client.messages.noMessagesTitle")}
                      description={t("client.messages.noMessagesBody")}
                    />
                  ) : (
                    <ul className="space-y-3">
                      {messages.map((message) => {
                        if (message.type === "call") {
                          return (
                            <li
                              key={
                                message.id ||
                                `call-${message.callId || message.timestamp}`
                              }
                            >
                              <CallMessage
                                message={message}
                                t={t}
                                currentUserId={currentUserId}
                                onCallBack={() => voice.startCall(thread)}
                              />
                            </li>
                          );
                        }
                        const own = isOwnMessage(message);
                        return (
                          <li
                            key={
                              message.id ||
                              `${message.timestamp}-${message.body}`
                            }
                            data-testid="chat-message"
                            data-message-id={message.id}
                            data-mine={own ? "true" : "false"}
                            className={`flex ${own ? "justify-end" : "justify-start"}`}
                          >
                            <div
                              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm sm:max-w-[75%] ${
                                own
                                  ? "rounded-br-md bg-solid text-on-solid"
                                  : "rounded-bl-md border border-paper-line bg-white text-ink-900"
                              }`}
                            >
                              {message.body && (
                                <p className="whitespace-pre-line break-words leading-6">
                                  {message.body}
                                </p>
                              )}
                              <MessageAttachments
                                attachments={message.attachments}
                                own={own}
                                t={t}
                              />
                              <p
                                className={`mt-1 flex items-center justify-end gap-1 text-xs ${
                                  own ? "text-on-solid" : "text-ink-500"
                                }`}
                              >
                                <time
                                  dateTime={
                                    Number.isFinite(Number(message.timestamp))
                                      ? new Date(
                                          Number(message.timestamp),
                                        ).toISOString()
                                      : undefined
                                  }
                                  title={formatDateTime(message.timestamp)}
                                >
                                  {formatTime(message.timestamp)}
                                </time>
                                {own && (
                                  <span className="inline-flex items-center gap-0.5">
                                    <CheckCheck size={13} aria-hidden="true" />
                                    {message.seen
                                      ? t("client.messages.seen")
                                      : t("client.messages.sent")}
                                  </span>
                                )}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </ul>
                  )}
                </div>

                {!threadError && (
                <form
                  onSubmit={handleSend}
                  className="border-t border-ink-100 bg-white p-3"
                >
                  {sendError && (
                    <div className="mb-2">
                      <InlineNotice tone="error">{sendError}</InlineNotice>
                    </div>
                  )}
                  {fileError && (
                    <div role="alert" className="mb-2 text-xs text-rose-700">
                      {fileError}
                    </div>
                  )}
                  {files.length > 0 && (
                    <div className="mb-2 flex flex-wrap gap-2">
                      {files.map((file, index) => (
                        <span
                          key={`${file.name}-${file.size}-${file.lastModified}`}
                          className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-paper-line bg-paper-subtle px-2.5 py-1.5 text-xs text-ink-600"
                        >
                          <FileText size={13} aria-hidden="true" />
                          <span className="max-w-[180px] truncate">
                            {file.name}
                          </span>
                          <span className="text-xs text-ink-500">
                            {formatBytes(file.size)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeFile(index)}
                            aria-label={t(
                              "client.messages.removeAttachment",
                              "Remove {name}",
                              { name: file.name },
                            )}
                            className="inline-flex h-6 w-6 items-center justify-center rounded text-ink-500 hover:text-ink-950"
                          >
                            <X size={12} aria-hidden="true" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  <label htmlFor="message-body" className="sr-only">
                    {t("client.messages.messageLabel")}
                  </label>
                  <textarea
                    id="message-body"
                    ref={textareaRef}
                    value={body}
                    onChange={(event) => setBody(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        if ((body.trim() || files.length > 0) && !sending) {
                          handleSend(event);
                        }
                      }
                    }}
                    maxLength={1000}
                    rows={2}
                    placeholder={t("client.messages.placeholder")}
                    className="block w-full resize-none rounded-xl border border-ink-300 px-3.5 py-2.5 text-sm text-ink-950 placeholder:text-ink-400 focus:border-brand-700 focus:outline-none focus:ring-1 focus:ring-brand-700"
                  />
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        hidden
                        accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                        onChange={pickFiles}
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={sending}
                        aria-label={t(
                          "client.messages.attach",
                          "Attach files",
                        )}
                        title={t("client.messages.attach", "Attach files")}
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-ink-300 bg-white text-ink-600 transition hover:border-brand-600 hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 disabled:opacity-50"
                      >
                        <Paperclip size={16} aria-hidden="true" />
                      </button>
                      <span className="truncate text-xs text-ink-500">
                        {t("client.messages.hint", null, {
                          count: body.length,
                        })}
                      </span>
                    </div>
                    <Button
                      type="submit"
                      icon={Send}
                      loading={sending}
                      disabled={!body.trim() && files.length === 0}
                    >
                      {t("client.messages.send")}
                    </Button>
                  </div>
                </form>
                )}
              </>
            )}
          </section>
        </div>
      </div>

      <Card className="p-4 text-sm text-ink-500">
        {t("client.messages.disclaimer")}
      </Card>
      <CallOverlay voice={voice} t={t} />
    </div>
  );
}
