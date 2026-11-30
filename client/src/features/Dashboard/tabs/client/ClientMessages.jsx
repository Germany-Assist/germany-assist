import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import {
  ArrowLeft,
  CheckCheck,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../../../../contexts/AuthContext";
import {
  getConversation,
  getConversations,
  markConversationSeen,
  sendChatMessage,
} from "../../../../api/providerPortalApi";
import { useT } from "../../../../i18n/index.jsx";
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
  formatTime,
  timeAgo,
} from "../../clientUi";

function otherParticipant(conversation) {
  return conversation?.participants?.[0] || null;
}
export default function ClientMessages() {
  const t = useT();
  const { accessToken } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedConversation = searchParams.get("conversation") || "";
  const requestedWith = searchParams.get("with") || "";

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
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [listReloadKey, setListReloadKey] = useState(0);
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const textareaRef = useRef(null);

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
      setConversations(response?.data || []);
    } catch (err) {
      setListError(errorText(err, t("client.messages.loadError"), t));
    } finally {
      setListLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations, listReloadKey]);

  // Resolve ?conversation=<id> and ?with=<email|id|name> once conversations are loaded.
  useEffect(() => {
    if (conversations.length === 0) return;
    if (selectedId) return;

    let match = null;
    if (requestedConversation) {
      match = conversations.find(
        (item) => String(item.id) === String(requestedConversation),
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
      setWithNotice("");
      setSelectedId(match.id);
    }
  }, [conversations, selectedId, requestedConversation, requestedWith, t]);

  const loadThread = useCallback(async (conversationId) => {
    setThreadLoading(true);
    setThreadError("");
    setSendError("");
    try {
      const response = await getConversation(conversationId);
      setThread(response);
      setConversations((current) =>
        current.map((item) =>
          item.id === conversationId ? { ...item, unread: 0 } : item,
        ),
      );
      try {
        await markConversationSeen(conversationId);
      } catch {
        // Reading the thread still works even if the seen update fails.
      }
    } catch (err) {
      setThread(null);
      setThreadError(errorText(err, t("client.messages.threadError"), t));
    } finally {
      setThreadLoading(false);
    }
  }, [t]);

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
    const next = new URLSearchParams(searchParams);
    next.delete("with");
    next.set("conversation", String(conversationId));
    setSearchParams(next, { replace: true });
  };

  const closeThread = () => {
    setSelectedId(null);
    setThread(null);
    setSendError("");
    const next = new URLSearchParams(searchParams);
    next.delete("conversation");
    next.delete("with");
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
    const text = body.trim();
    if (!text || sending) return;
    setSending(true);
    setSendError("");
    try {
      const message = await sendChatMessage(selectedId, text);
      setThread((current) =>
        current
          ? {
              ...current,
              conversation: [...(current.conversation || []), message],
            }
          : current,
      );
      setConversations((current) =>
        current.map((item) =>
          item.id === selectedId
            ? {
                ...item,
                lastMessage: message,
                messageCount: (item.messageCount || 0) + 1,
              }
            : item,
        ),
      );
      setBody("");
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
    ? activeParticipant?.name || activeParticipant?.email || t("client.messages.conversation")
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

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid min-h-[32rem] lg:grid-cols-[20rem_minmax(0,1fr)]">
          <section
            aria-label={t("client.messages.listAria")}
            className={`${selectedId ? "hidden lg:flex" : "flex"} min-h-0 flex-col border-b border-slate-200 lg:border-b-0 lg:border-r`}
          >
            <div className="border-b border-slate-100 p-3">
              <label htmlFor="conversation-search" className="sr-only">
                {t("client.messages.searchLabel")}
              </label>
              <div className="relative">
                <Search
                  size={17}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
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
                <LoadingState label={t("client.messages.listLoading")} rows={3} />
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
                      className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-sky-500 hover:text-sky-700"
                    >
                      {t("client.messages.goOrders")}
                    </Link>
                  )
                }
              />
            ) : (
              <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
                {filteredConversations.map((conversation) => {
                  const participant = otherParticipant(conversation);
                  const title =
                    participant?.name ||
                    participant?.email ||
                    t("client.messages.conversation");
                  const preview =
                    conversation.lastMessage?.body ||
                    t("client.messages.noMessagesPreview");
                  const selected = String(selectedId) === String(conversation.id);
                  return (
                    <li key={conversation.id}>
                      <button
                        type="button"
                        onClick={() => selectConversation(conversation.id)}
                        aria-pressed={selected}
                        className={`flex min-h-20 w-full items-start gap-3 px-4 py-3 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-sky-700 ${
                          selected ? "bg-sky-50" : "hover:bg-slate-50"
                        }`}
                      >
                        <Avatar src={participant?.image} name={title} size="md" />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-semibold text-slate-900">
                              {title}
                            </span>
                            <span className="shrink-0 text-xs text-slate-400">
                              {timeAgo(
                                conversation.updatedAt ||
                                  conversation.lastMessage?.timestamp,
                                t,
                              )}
                            </span>
                          </span>
                          <span className="mt-0.5 flex items-center gap-2">
                            <span className="line-clamp-1 flex-1 text-sm text-slate-500">
                              {preview}
                            </span>
                            {conversation.unread > 0 && (
                              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-sky-700 px-1.5 py-0.5 text-[11px] font-bold text-white">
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
                <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-3 py-3 sm:px-4">
                  <button
                    type="button"
                    onClick={closeThread}
                    aria-label={t("client.messages.back")}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 lg:hidden"
                  >
                    <ArrowLeft size={20} aria-hidden="true" />
                  </button>
                  <Avatar
                    src={activeParticipant?.image}
                    name={activeTitle}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {activeTitle}
                    </p>
                    <p className="truncate text-xs text-slate-500">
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
                  <button
                    type="button"
                    onClick={() => loadThread(selectedId)}
                    aria-label={t("client.messages.refreshThread")}
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                  >
                    <RefreshCw size={18} aria-hidden="true" />
                  </button>
                </div>

                <div
                  ref={messagesContainerRef}
                  className="min-h-0 flex-1 overflow-y-auto bg-slate-50/60 px-3 py-4 sm:px-4"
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
                        const own = isOwnMessage(message);
                        return (
                          <li
                            key={message.id || `${message.timestamp}-${message.body}`}
                            className={`flex ${own ? "justify-end" : "justify-start"}`}
                          >
                            <div
                              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm sm:max-w-[75%] ${
                                own
                                  ? "rounded-br-md bg-sky-700 text-white"
                                  : "rounded-bl-md border border-slate-200 bg-white text-slate-800"
                              }`}
                            >
                              <p className="whitespace-pre-line break-words leading-6">
                                {message.body}
                              </p>
                              <p
                                className={`mt-1 flex items-center justify-end gap-1 text-[11px] ${
                                  own ? "text-sky-100" : "text-slate-400"
                                }`}
                              >
                                <time
                                  dateTime={
                                    Number.isFinite(Number(message.timestamp))
                                      ? new Date(Number(message.timestamp)).toISOString()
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

                <form
                  onSubmit={handleSend}
                  className="border-t border-slate-100 bg-white p-3"
                >
                  {sendError && (
                    <div className="mb-2">
                      <InlineNotice tone="error">{sendError}</InlineNotice>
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
                        if (body.trim() && !sending) {
                          handleSend(event);
                        }
                      }
                    }}
                    maxLength={1000}
                    rows={2}
                    placeholder={t("client.messages.placeholder")}
                    className="block w-full resize-none rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
                  />
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-400">
                      {t("client.messages.hint", null, {
                        count: body.length,
                      })}
                    </span>
                    <Button
                      type="submit"
                      icon={Send}
                      loading={sending}
                      disabled={!body.trim()}
                    >
                      {t("client.messages.send")}
                    </Button>
                  </div>
                </form>
              </>
            )}
          </section>
        </div>
      </div>

      <Card className="p-4 text-sm text-slate-500">
        {t("client.messages.disclaimer")}
      </Card>
    </div>
  );
}
