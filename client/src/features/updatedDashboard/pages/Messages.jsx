import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MessageSquare, Send, RefreshCw, Search, Inbox } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { useT } from "../../../i18n";
import {
  getConversations,
  getConversation,
  sendChatMessage,
  markConversationSeen,
} from "../../../api/providerPortalApi";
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
  timeAgo,
  useSnack,
  errorText,
  C,
} from "../ui";

export default function Messages() {
  const t = useT();
  const { user } = useAuth();
  const { snack, showSnack } = useSnack();
  const [searchParams] = useSearchParams();
  const withEmail = searchParams.get("with");
  const conversationParam = searchParams.get("conversation");
  const [conversations, setConversations] = useState([]);
  const [active, setActive] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [search, setSearch] = useState("");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [threadLoading, setThreadLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const threadRef = useRef(null);
  const autoOpenedRef = useRef("");

  const loadConversations = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getConversations();
      setConversations(data.data || []);
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [active]);

  const open = useCallback(async (conversation) => {
    if (!conversation) return;
    setActiveId(conversation.id);
    setThreadLoading(true);
    setError("");
    try {
      const data = await getConversation(conversation.id);
      setActive(data);
      await markConversationSeen(conversation.id);
      setConversations((rows) =>
        rows.map((row) => (row.id === conversation.id ? { ...row, unread: 0 } : row)),
      );
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setThreadLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (loading) return;
    if (!conversationParam && !withEmail) return;
    const key = `${conversationParam || ""}|${withEmail || ""}`;
    if (autoOpenedRef.current === key) return;
    let target = null;
    if (conversationParam) {
      target = conversations.find(
        (conversation) => String(conversation.id) === String(conversationParam),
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
    }
  }, [loading, conversations, conversationParam, withEmail, open]);

  const send = async () => {
    if (!active || !body.trim()) return;
    setSending(true);
    try {
      const message = await sendChatMessage(active.id, body.trim());
      setActive((current) => ({
        ...current,
        conversation: [...(current.conversation || []), message],
      }));
      setBody("");
      loadConversations();
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setSending(false);
    }
  };

  const filtered = useMemo(() => {
    if (!search.trim()) return conversations;
    const needle = search.trim().toLowerCase();
    return conversations.filter((conversation) =>
      (conversation.participants || []).some(
        (participant) =>
          participant.name?.toLowerCase().includes(needle) ||
          participant.email?.toLowerCase().includes(needle),
      ),
    );
  }, [conversations, search]);

  const withMissing =
    Boolean(withEmail) &&
    !loading &&
    !conversations.some((conversation) =>
      (conversation.participants || []).some(
        (participant) => participant.email?.toLowerCase() === withEmail.toLowerCase(),
      ),
    );

  const unread = conversations.reduce((sum, conversation) => sum + (conversation.unread || 0), 0);

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {snack}
      <PageHeader
        title={t("home.messages")}
        subtitle={t("provider.messages.subtitle")}
        actions={
          <Button variant="secondary" icon={RefreshCw} onClick={loadConversations}>
            {t("provider.common.refresh")}
          </Button>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      {withMissing && (
        <div
          style={{
            background: C.light,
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
        <Card style={{ overflow: "hidden", display: "flex", flexDirection: "column", maxHeight: "620px" }}>
          <CardHeader
            title={t("provider.messages.conversations")}
            subtitle={`${t("provider.messages.total", { count: conversations.length })}${unread ? t("provider.messages.unreadSuffix", { count: unread }) : ""}`}
          />
          <div style={{ padding: "10px 12px" }}>
            <div style={{ position: "relative" }}>
              <Search
                size={13}
                color={C.muted}
                style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)" }}
              />
              <Input
                style={{ paddingLeft: "29px" }}
                placeholder={t("provider.messages.searchPlaceholder")}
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
                const participant = conversation.participants[0];
                const selected = activeId === conversation.id;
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
                      alignItems: "center",
                      padding: "10px 13px",
                      border: "none",
                      borderBottom: `1px solid rgba(2,76,238,0.06)`,
                      background: selected ? "rgba(2,76,238,0.06)" : "#fff",
                      cursor: "pointer",
                      textAlign: "left",
                      fontFamily: "'Outfit', sans-serif",
                    }}
                  >
                    <div
                      style={{
                        width: "32px",
                        height: "32px",
                        borderRadius: "50%",
                        background: "rgba(2,76,238,0.10)",
                        color: C.blue,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "11px",
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      {(participant?.name || "C")
                        .split(" ")
                        .map((part) => part[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: "6px" }}>
                        <span style={{ fontSize: "12.5px", fontWeight: 600, color: C.text }}>
                          {participant?.name || t("home.roleClient")}
                        </span>
                        <span style={{ fontSize: "10px", color: C.muted, flexShrink: 0 }}>
                          {timeAgo(conversation.updatedAt, t)}
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: "11px",
                          color: C.muted,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {conversation.lastMessage?.body || t("provider.messages.noMessages")}
                      </div>
                    </div>
                    {conversation.unread > 0 && <Badge tone="red">{conversation.unread}</Badge>}
                  </button>
                );
              })
            )}
          </div>
        </Card>

        <Card style={{ display: "flex", flexDirection: "column", minHeight: "480px", maxHeight: "620px" }}>
          {!active ? (
            <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <EmptyState
                icon={Inbox}
                title={t("provider.messages.selectTitle")}
                text={t("provider.messages.selectText")}
              />
            </div>
          ) : (
            <>
              <CardHeader
                title={active.participants?.[0]?.name || t("provider.messages.conversation")}
                subtitle={active.participants?.[0]?.email || t("home.roleClient")}
              />
              {threadLoading ? (
                <Loading label={t("provider.messages.loadingThread")} />
              ) : (
                <>
                  <div
                    ref={threadRef}
                    style={{ flex: 1, overflowY: "auto", padding: "14px 16px", background: C.light }}
                    className="ga-scroll"
                  >
                    {(active.conversation || []).length === 0 ? (
                      <div style={{ textAlign: "center", fontSize: "12px", color: C.muted, padding: "30px" }}>
                        {t("provider.messages.emptyThread")}
                      </div>
                    ) : (
                      (active.conversation || []).map((message) => {
                        const mine = Number(message.senderId) === Number(user?.id);
                        return (
                          <div
                            key={message.id}
                            style={{
                              display: "flex",
                              justifyContent: mine ? "flex-end" : "flex-start",
                              marginBottom: "8px",
                            }}
                          >
                            <div
                              style={{
                                maxWidth: "75%",
                                background: mine ? C.blue : "#fff",
                                color: mine ? "#fff" : C.text,
                                border: mine ? "none" : `1px solid ${C.border}`,
                                borderRadius: mine ? "12px 12px 3px 12px" : "12px 12px 12px 3px",
                                padding: "8px 11px",
                                fontSize: "12.5px",
                                lineHeight: 1.5,
                                boxShadow: "0 1px 2px rgba(10,15,30,0.04)",
                              }}
                            >
                              <div style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                                {message.body}
                              </div>
                              <div
                                style={{
                                  fontSize: "9.5px",
                                  opacity: 0.7,
                                  marginTop: "3px",
                                  textAlign: "right",
                                }}
                              >
                                {message.timestamp
                                  ? new Date(Number(message.timestamp)).toLocaleTimeString("en-GB", {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })
                                  : ""}
                                {mine && message.seen ? t("provider.messages.seen") : ""}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: "7px",
                      padding: "10px 12px",
                      borderTop: `1px solid ${C.border}`,
                      background: "#fff",
                    }}
                  >
                    <Input
                      placeholder={t("provider.messages.placeholder")}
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
                    <Button icon={Send} loading={sending} onClick={send} disabled={!body.trim()}>
                      {t("provider.common.send")}
                    </Button>
                  </div>
                </>
              )}
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
