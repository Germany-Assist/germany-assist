import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  ExternalLink,
  MessageSquare,
  Paperclip,
  Pin,
  RefreshCw,
  Send,
  Users,
  X,
} from "lucide-react";
import PLACEHOLDER from "../../../assets/placeholders/placeholder.png";
import {
  createTimelinePost,
  providerPrivateView,
  serviceProviderGetAllOrders,
  viewTimeline,
} from "../../../api/serviceProviderApis";
import {
  getTimelineConversation,
  startTimelineConversation,
} from "../../../api/providerPortalApi";
import TimelineView from "../../timeline/timelineView";
import {
  TIMELINE_ATTACHMENT_ACCEPT,
  addTimelineFiles,
  timelineAttachmentErrorText,
  validateTimelineFiles,
} from "../../timeline/attachmentRules";
import { useT } from "../../../i18n";
import { primaryOrderDeadline } from "../../../utils/orderDeadline";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Tabs,
  Avatar,
  EmptyState,
  Loading,
  ErrorBox,
  Pagination,
  Textarea,
  money,
  formatDate,
  useSnack,
  errorText,
  isNotFoundError,
} from "../ui";

const MEMBER_LIMIT = 20;
const FEED_PAGE_SIZE = 10;

const orderStatus = (order) => {
  if (
    order.dispute &&
    ["open", "in_review"].includes(String(order.dispute.status || ""))
  ) {
    return { labelKey: "home.disputed", tone: "red" };
  }
  switch (order.status) {
    case "active":
      return { labelKey: "provider.status.active", tone: "blue" };
    case "pending_acceptance":
      return { labelKey: "provider.status.pending", tone: "warn" };
    case "pending_completion":
      return { labelKey: "provider.status.delivered", tone: "warn" };
    case "completed":
      return { labelKey: "provider.status.completed", tone: "green" };
    case "cancelled":
      return { labelKey: "provider.status.cancelled", tone: "gray" };
    case "refunded":
      return { labelKey: "provider.status.refunded", tone: "red" };
    default:
      return { labelKey: order.status || "—", tone: "gray" };
  }
};

const listingTone = (service) => {
  if (service?.isPaused) return "warn";
  switch (service?.status) {
    case "approved":
      return "green";
    case "pending":
      return "warn";
    case "rejected":
      return "red";
    default:
      return "gray";
  }
};

const listingLabelKey = (service) => {
  if (service?.isPaused) return "provider.status.offline";
  switch (service?.status) {
    case "approved":
      return "provider.status.online";
    case "pending":
      return "provider.status.underReview";
    case "rejected":
      return "provider.status.rejected";
    case "archived":
      return "provider.status.archived";
    default:
      return "provider.status.draft";
  }
};

const buildFormData = (fields, files) => {
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      form.append(key, value);
    }
  });
  files.forEach((file) => form.append("attachments", file));
  return form;
};

export default function TimelineWorkspace() {
  const t = useT();
  const { serviceId, timelineId } = useParams();
  const [searchParams] = useSearchParams();
  const { snack, showSnack } = useSnack();
  const composerRef = useRef(null);
  const attachmentsRef = useRef(null);

  const [service, setService] = useState(null);
  const [timelineMeta, setTimelineMeta] = useState(null);
  const [members, setMembers] = useState([]);
  const [memberTotal, setMemberTotal] = useState(0);
  const [memberPage, setMemberPage] = useState(1);
  const [memberPages, setMemberPages] = useState(1);
  const [pinnedPosts, setPinnedPosts] = useState([]);
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [feedLoading, setFeedLoading] = useState(false);
  const [membersLoading, setMembersLoading] = useState(false);
  const [error, setError] = useState("");
  const [feedError, setFeedError] = useState("");
  const [membersError, setMembersError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [tab, setTab] = useState("updates");

  const [draft, setDraft] = useState("");
  const [pinPost, setPinPost] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const [attachmentError, setAttachmentError] = useState("");
  const [posting, setPosting] = useState(false);
  const [cohort, setCohort] = useState(null);
  const [cohortLoading, setCohortLoading] = useState(false);
  const [cohortChecked, setCohortChecked] = useState(false);
  const [cohortError, setCohortError] = useState("");
  const cohortRequestRef = useRef(false);
  const feedRequestRef = useRef(0);
  const membersRequestRef = useRef(0);
  const loadRequestRef = useRef(0);

  const timeline = useMemo(() => {
    if (!service) return null;
    const list = Array.isArray(service.timelines) ? service.timelines : [];
    return list.find((item) => String(item.id) === String(timelineId)) || null;
  }, [service, timelineId]);

  const loadFeed = useCallback(
    async (nextPage = 0, append = false) => {
      const requestId = ++feedRequestRef.current;
      setFeedLoading(true);
      setFeedError("");
      try {
        const data = await viewTimeline(timelineId, nextPage);
        if (requestId !== feedRequestRef.current) return;
        setTimelineMeta(data?.posts ?? null);
        const nextPosts = data?.posts?.posts || [];
        if (append) {
          setPosts((current) => [...current, ...nextPosts]);
        } else {
          setPosts(nextPosts);
          setPinnedPosts(data?.pinnedPosts?.posts || []);
        }
        setPage(nextPage);
        setHasMore(nextPosts.length >= FEED_PAGE_SIZE);
      } catch (err) {
        if (requestId !== feedRequestRef.current) return;
        setFeedError(errorText(err, t));
      } finally {
        if (requestId === feedRequestRef.current) setFeedLoading(false);
      }
    },
    [timelineId, t],
  );

  const loadMembers = useCallback(
    async (targetPage = 1) => {
      const requestId = ++membersRequestRef.current;
      setMembersLoading(true);
      setMembersError("");
      try {
        const data = await serviceProviderGetAllOrders({
          serviceId,
          relatedId: timelineId,
          page: targetPage,
          limit: MEMBER_LIMIT,
        });
        if (requestId !== membersRequestRef.current) return;
        const rows = Array.isArray(data.data) ? data.data : [];
        const forTier = rows.filter(
          (order) =>
            !order.relatedId || String(order.relatedId) === String(timelineId),
        );
        setMembers(forTier);
        setMemberPage(Number(data.meta?.page) || targetPage);
        setMemberPages(Number(data.meta?.totalPages) || 1);
        setMemberTotal(Number(data.meta?.total ?? data.total ?? forTier.length));
      } catch (err) {
        if (requestId !== membersRequestRef.current) return;
        setMembersError(errorText(err, t));
      } finally {
        if (requestId === membersRequestRef.current) setMembersLoading(false);
      }
    },
    [serviceId, timelineId, t],
  );

  const load = useCallback(async () => {
    const requestId = ++loadRequestRef.current;
    setLoading(true);
    setError("");
    setNotFound(false);
    try {
      const data = await providerPrivateView(serviceId);
      if (requestId !== loadRequestRef.current) return;
      if (data?.type !== "timeline") {
        setNotFound(true);
        return;
      }
      setService(data);
    } catch (err) {
      if (requestId !== loadRequestRef.current) return;
      if (isNotFoundError(err)) setNotFound(true);
      else setError(errorText(err, t));
      return;
    } finally {
      if (requestId === loadRequestRef.current) setLoading(false);
    }
    await Promise.all([loadFeed(0, false), loadMembers(1)]);
  }, [serviceId, loadFeed, loadMembers, t]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (loading) return;
    if (searchParams.get("compose") !== "1") return;
    setTab("updates");
    window.setTimeout(() => {
      composerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      composerRef.current?.querySelector("textarea")?.focus();
    }, 120);
  }, [loading, searchParams]);

  // Opening the chat tab only reads an existing cohort conversation. The
  // server conversation is created only when the provider presses the
  // explicit "Start cohort chat" action.
  const loadCohort = useCallback(async () => {
    if (cohortRequestRef.current) return;
    cohortRequestRef.current = true;
    setCohortLoading(true);
    setCohortError("");
    try {
      const data = await getTimelineConversation(timelineId);
      setCohort(data?.conversation || null);
    } catch (err) {
      setCohortError(errorText(err, t));
    } finally {
      cohortRequestRef.current = false;
      setCohortLoading(false);
    }
  }, [timelineId, t]);

  const startCohort = useCallback(async () => {
    if (cohortRequestRef.current) return;
    cohortRequestRef.current = true;
    setCohortLoading(true);
    setCohortError("");
    try {
      const data = await startTimelineConversation(timelineId);
      setCohort(data);
      setCohortChecked(true);
    } catch (err) {
      setCohortError(errorText(err, t));
    } finally {
      cohortRequestRef.current = false;
      setCohortLoading(false);
    }
  }, [timelineId, t]);

  useEffect(() => {
    if (tab !== "chat") return;
    if (cohortChecked || cohortLoading || cohort) return;
    setCohortChecked(true);
    loadCohort();
  }, [tab, cohort, cohortChecked, cohortLoading, loadCohort]);

  const pickPostAttachments = (event) => {
    const picked = Array.from(event.target.files || []);
    event.target.value = "";
    if (picked.length === 0) return;
    const { files: next, error } = addTimelineFiles(
      attachments,
      picked,
      "post",
    );
    setAttachments(next);
    setAttachmentError(error ? timelineAttachmentErrorText(t, error) : "");
  };

  const submitPost = async (event) => {
    event?.preventDefault();
    const description = draft.trim();
    if (description.length < 5 || posting) return;
    const attachmentProblem = validateTimelineFiles(attachments, "post");
    if (attachmentProblem) {
      setAttachmentError(timelineAttachmentErrorText(t, attachmentProblem));
      return;
    }
    setPosting(true);
    setAttachmentError("");
    try {
      const payload = { timelineId, description, isPinned: pinPost };
      await createTimelinePost(
        attachments.length ? buildFormData(payload, attachments) : payload,
      );
      setDraft("");
      setPinPost(false);
      setAttachments([]);
      setAttachmentError("");
      showSnack(t("provider.timeline.postedToast"));
      await loadFeed(0, false);
    } catch (err) {
      showSnack(errorText(err, t), "error");
    } finally {
      setPosting(false);
    }
  };

  const handleCommentAdded = useCallback((postId, delta) => {
    const update = (list) =>
      list.map((item) =>
        item.id === postId
          ? {
              ...item,
              commentsCount: Math.max(
                0,
                Number(item.commentsCount || 0) + delta,
              ),
            }
          : item,
      );
    setPosts(update);
    setPinnedPosts(update);
  }, []);

  const handlePostPinChanged = useCallback((postId, isPinned) => {
    const target = [...pinnedPosts, ...posts].find(
      (item) => item.id === postId,
    );
    if (!target) return;
    const updated = { ...target, isPinned };
    const regular = posts.filter((item) => item.id !== postId);
    const pinned = pinnedPosts.filter((item) => item.id !== postId);
    if (isPinned) {
      setPinnedPosts([updated, ...pinned]);
      setPosts(regular);
    } else {
      setPinnedPosts(pinned);
      setPosts([updated, ...regular]);
    }
  }, [pinnedPosts, posts]);

  if (loading) {
    return <Loading label={t("provider.timeline.loading")} />;
  }

  if (notFound) {
    return (
      <Card>
        <EmptyState
          title={t("provider.timeline.notFoundTitle")}
          text={t("provider.timeline.notFoundText")}
          action={
            <Button to={`/dashboard/services/${serviceId}`} variant="secondary" icon={ArrowLeft} iconClassName="rtl:rotate-180">
                {t("provider.timeline.backToService")}
              </Button>
          }
        />
      </Card>
    );
  }

  if (error || !service) {
    return (
      <div className="ga-page-enter">
        <ErrorBox>{error || t("provider.timeline.loadError")}</ErrorBox>
        <Button variant="secondary" icon={RefreshCw} onClick={load}>
          {t("provider.common.refresh")}
        </Button>
      </div>
    );
  }

  if (!timeline) {
    return (
      <Card>
        <EmptyState
          title={t("provider.timeline.notFoundTitle")}
          text={t("provider.timeline.missingTier")}
          action={
            <Button to={`/dashboard/services/${serviceId}`} variant="secondary" icon={ArrowLeft} iconClassName="rtl:rotate-180">
                {t("provider.timeline.backToService")}
              </Button>
          }
        />
      </Card>
    );
  }

  const tier = timelineMeta?.label ? { ...timeline, ...timelineMeta } : timeline;
  const capacity = Number(tier.maxParticipants) || 0;
  const enrolled = Math.max(memberTotal, Number(tier.participantCount) || 0);
  const seatsLeft = capacity ? Math.max(capacity - enrolled, 0) : null;
  const fill = capacity ? Math.min(Math.round((enrolled / capacity) * 100), 100) : 0;
  const allPosts = [
    ...pinnedPosts,
    ...posts.filter(
      (post) => !pinnedPosts.some((pinned) => pinned.id === post.id),
    ),
  ];
  const commentCount = allPosts.reduce(
    (sum, post) => sum + (Number(post.commentsCount) || 0),
    0,
  );

  return (
    <div className="ga-page-enter flex flex-col gap-3 text-start">
      {snack}

      <Link
        to={`/dashboard/services/${service.id}`}
        className="inline-flex min-h-11 w-fit items-center gap-1.5 text-[12.5px] font-semibold text-ink-600 no-underline hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
      >
        <ArrowLeft size={14} aria-hidden="true" className="rtl:rotate-180" />
        {t("provider.timeline.backToService")}
      </Link>

      <PageHeader
        title={tier.label}
        subtitle={`${service.title} · ${t("provider.workspace.timelineDates", {
          start: formatDate(tier.startDate),
          end: formatDate(tier.endDate),
        })}`}
        actions={
          <>
            {service.status === "approved" && !service.isPaused && (
              <Button to={`/service/${service.id}`} variant="ghost" icon={ExternalLink}>
                  {t("provider.workspace.viewPublic")}
                </Button>
            )}
            <Button
              variant="secondary"
              icon={RefreshCw}
              onClick={() => {
                loadFeed(0, false);
                loadMembers(memberPage);
              }}
            >
              {t("provider.common.refresh")}
            </Button>
          </>
        }
      />

      <Card style={{ padding: "12px 16px" }}>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-ink-600">
          <div className="flex items-center gap-2">
            <span className="h-10 w-14 shrink-0 overflow-hidden rounded-md border border-paper-line bg-paper-muted">
              <img
                src={
                  (service.assets || []).find(
                    (asset) =>
                      !asset.thumb &&
                      asset.mediaType !== "video" &&
                      Boolean(asset.url),
                  )?.url || PLACEHOLDER
                }
                alt=""
                className="h-full w-full object-cover"
                onError={(event) => {
                  event.currentTarget.src = PLACEHOLDER;
                }}
              />
            </span>
            <Badge tone={listingTone(service)}>
              {t(listingLabelKey(service))}
            </Badge>
            {tier.isArchived && (
              <Badge tone="gray">{t("provider.status.archived")}</Badge>
            )}
          </div>
          <span className="inline-flex items-center gap-1">
            <Users size={12} aria-hidden="true" />
            {enrolled === 1
              ? t("provider.timeline.memberOne", { count: 1 })
              : t("provider.timeline.memberCount", { count: enrolled })}
            {capacity ? ` / ${capacity}` : ""}
          </span>
          <span className="inline-flex items-center gap-1">
            <MessageSquare size={12} aria-hidden="true" />
            {commentCount === 1
              ? t("provider.timeline.commentOne", { count: 1 })
              : t("provider.timeline.commentCount", { count: commentCount })}
          </span>
          <span className="inline-flex items-center gap-1">
            <CalendarDays size={12} aria-hidden="true" />
            {t("provider.timeline.deadlineHint", {
              date: formatDate(tier.deadlineDate),
            })}
          </span>
          <span className="font-semibold text-ink-900">{money(tier.price)}</span>
          {seatsLeft !== null && (
            <span className="text-ink-500">
              {t("provider.timeline.seatsLeft")}: {seatsLeft}
            </span>
          )}
          {capacity > 0 && (
            <span
              className="ml-auto h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-ink-100"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={capacity}
              aria-valuenow={Math.min(enrolled, capacity)}
              aria-label={t("provider.workspace.capacityAria", {
                enrolled,
                capacity,
              })}
            >
              <span
                className="block h-full rounded-full bg-solid"
                style={{ width: `${fill}%` }}
              />
            </span>
          )}
        </div>
      </Card>

      <Tabs
        items={[
          {
            value: "updates",
            label: t("provider.timeline.updates"),
            count: allPosts.length,
          },
          {
            value: "members",
            label: t("provider.timeline.membersTab"),
            count: memberTotal,
          },
          {
            value: "chat",
            label: t("provider.timeline.cohortChat", "Cohort chat"),
          },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "updates" ? (
        <div className="mx-auto flex w-full max-w-[880px] flex-col gap-3">
          <Card>
            <CardHeader
              title={t("provider.timeline.composerTitle")}
              subtitle={t("provider.timeline.composerHint", {
                label: tier.label,
              })}
            />
            <form onSubmit={submitPost} style={{ padding: "12px 14px 14px" }}>
              <div ref={composerRef}>
                <Textarea
                  rows={4}
                  value={draft}
                  maxLength={1000}
                  placeholder={t("provider.timeline.composerPlaceholder")}
                  aria-label={t("provider.timeline.composerPlaceholder")}
                  onChange={(event) => setDraft(event.target.value)}
                  style={{ resize: "vertical" }}
                />
              </div>
              {attachments.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {attachments.map((file, index) => (
                    <span
                      key={`${file.name}-${index}`}
                      className="inline-flex max-w-[240px] items-center gap-1.5 rounded-full bg-paper-subtle px-2.5 py-1 text-[12px] text-ink-600"
                    >
                      <span className="truncate">{file.name}</span>
                      <button
                        type="button"
                        aria-label={t("service.timeline.removeAttachment")}
                        onClick={() => {
                          setAttachments((current) =>
                            current.filter((_, i) => i !== index),
                          );
                          setAttachmentError("");
                        }}
                        className="shrink-0 text-ink-500 hover:text-ink-900"
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              {attachmentError && (
                <p
                  role="alert"
                  className="mt-2 mb-0 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[12px] text-rose-700"
                >
                  {attachmentError}
                </p>
              )}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={attachmentsRef}
                    type="file"
                    multiple
                    accept={TIMELINE_ATTACHMENT_ACCEPT}
                    className="sr-only"
                    aria-label={t("provider.timeline.attachMedia")}
                    onChange={pickPostAttachments}
                  />
                  <button
                    type="button"
                    onClick={() => attachmentsRef.current?.click()}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-ink-300 px-2.5 text-[12px] font-semibold text-ink-600 hover:border-brand-600 hover:bg-paper-subtle"
                  >
                    <Paperclip size={12} aria-hidden="true" />
                    {t("provider.timeline.attachMedia")}
                  </button>
                  <label className="inline-flex items-center gap-2 text-[12px] font-medium text-ink-600">
                    <input
                      type="checkbox"
                      checked={pinPost}
                      onChange={(event) => setPinPost(event.target.checked)}
                    />
                    <Pin size={13} aria-hidden="true" />
                    {t("provider.timeline.pinThis")}
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[12px] text-ink-500">
                    {t("provider.timeline.characterCount", {
                      count: draft.length,
                    })}
                  </span>
                  <Button
                    type="submit"
                    icon={Send}
                    loading={posting}
                    disabled={
                      draft.trim().length < 5 ||
                      Boolean(validateTimelineFiles(attachments, "post"))
                    }
                  >
                    {t("provider.timeline.postUpdate")}
                  </Button>
                </div>
              </div>
            </form>
          </Card>

          <ErrorBox>{feedError}</ErrorBox>

          {feedLoading && allPosts.length === 0 ? (
            <Card>
              <Loading label={t("provider.timeline.loadingFeed")} />
            </Card>
          ) : allPosts.length === 0 ? (
            <Card>
              <EmptyState
                title={t("provider.timeline.emptyFeedTitle")}
                text={t("provider.timeline.emptyFeedText", {
                  label: tier.label,
                })}
                action={
                  <Button
                    icon={Paperclip}
                    onClick={() => {
                      composerRef.current?.scrollIntoView({
                        behavior: "smooth",
                        block: "center",
                      });
                      composerRef.current?.querySelector("textarea")?.focus();
                    }}
                  >
                    {t("provider.timeline.writeFirst")}
                  </Button>
                }
              />
            </Card>
          ) : (
            <TimelineView
              posts={posts}
              pinnedPosts={pinnedPosts}
              provider={{
                name:
                  service.serviceProvider?.name ||
                  t("service.timeline.providerBadge"),
                image: service.serviceProvider?.image,
              }}
              isProviderView
              onCommentAdded={handleCommentAdded}
              onPostPinChanged={handlePostPinChanged}
              hasMore={hasMore}
              isFetching={feedLoading}
              loadMore={() => loadFeed(page + 1, true)}
            />
          )}
        </div>
      ) : tab === "chat" ? (
        <div className="mx-auto w-full max-w-[880px]">
          <Card>
            <CardHeader
              title={t(
                "provider.timeline.cohortChatTitle",
                "Cohort chat",
              )}
              subtitle={t(
                "provider.timeline.cohortChatHint",
                "One conversation for everyone enrolled in this cohort. Messages live in your inbox.",
              )}
              actions={
                <Button
                  variant="secondary"
                  icon={RefreshCw}
                  onClick={loadCohort}
                  loading={cohortLoading}
                >
                  {t("provider.common.refresh")}
                </Button>
              }
            />
            <div
              className="flex flex-col gap-3 px-4 py-4"
              style={{ fontSize: "12.5px" }}
            >
              <ErrorBox>{cohortError}</ErrorBox>
              {cohortLoading && !cohort && (
                <Loading
                  label={t(
                    "provider.timeline.cohortChatLoading",
                    "Opening the cohort conversation…",
                  )}
                />
              )}
              {cohort ? (
                <>
                  <p className="m-0 text-ink-600">
                    {t(
                      "provider.timeline.cohortChatBody",
                      "This chat is shared with {count} enrolled members. Use it for questions about the schedule, materials and group work.",
                      { count: memberTotal },
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button to={`/dashboard/messages?conversation=${encodeURIComponent(cohort.id)}`} icon={MessageSquare}>
                        {t(
                          "provider.timeline.openCohortChat",
                          "Open cohort chat",
                        )}
                      </Button>
                    <span className="text-[12px] text-ink-500">
                      {t(
                        "provider.timeline.cohortChatNote",
                        "Opens in Messages so attachments, read receipts and moderation keep working.",
                      )}
                    </span>
                  </div>
                </>
              ) : (
                !cohortLoading &&
                !cohortError && (
                  <EmptyState
                    title={t(
                      "provider.timeline.cohortChatEmptyTitle",
                      "No conversation yet",
                    )}
                    text={t(
                      "provider.timeline.cohortChatEmptyText",
                      "Open the chat to start the shared conversation for this cohort.",
                    )}
                    action={
                      <Button
                        icon={MessageSquare}
                        onClick={startCohort}
                        loading={cohortLoading}
                      >
                        {t(
                          "provider.timeline.startCohortChat",
                          "Start cohort chat",
                        )}
                      </Button>
                    }
                  />
                )
              )}
            </div>
          </Card>
        </div>
      ) : (
        <Card>
          <CardHeader
            title={t("provider.timeline.membersTab")}
            subtitle={t("provider.timeline.membersTableHint")}
          />
          <ErrorBox>{membersError}</ErrorBox>

          {membersLoading ? (
            <Loading label={t("provider.timeline.loadingMembers")} />
          ) : members.length === 0 ? (
            <EmptyState
              title={t("provider.timeline.noMembersTitle")}
              text={t("provider.timeline.noMembersText", {
                label: tier.label,
              })}
            />
          ) : (
            <>
              <ul className="m-0 list-none divide-y divide-paper-line p-0 sm:hidden">
                {members.map((order) => {
                  const status = orderStatus(order);
                  const clientName = order.client?.name || t("home.roleClient");
                  return (
                    <li key={order.orderId} className="px-4 py-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <Avatar name={clientName} size={30} />
                          <div className="min-w-0">
                            <div className="truncate text-[12.5px] font-semibold">
                              {clientName}
                            </div>
                            <div className="truncate text-[12px] text-ink-500">
                              {order.client?.email || ""}
                            </div>
                          </div>
                        </div>
                        <Badge tone={status.tone}>{t(status.labelKey)}</Badge>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-500">
                        <span>{formatDate(order.createdAt)}</span>
                        <span className="text-[12px] font-semibold text-ink-950">
                          {money(order.amount, order.currency)}
                        </span>
                      </div>
                      {(() => {
                        const deadline = primaryOrderDeadline(order);
                        if (!deadline) return null;
                        return (
                          <div className="mt-1 text-[12px] text-ink-500">
                            {t(deadline.labelKey, {
                              date: formatDate(deadline.date),
                            })}
                          </div>
                        );
                      })()}
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <Link
                          to={`/dashboard/messages?order=${encodeURIComponent(order.orderId)}`}
                          aria-label={t("provider.timeline.messageMember", {
                            name: clientName,
                          })}
                          className="ga-btn ga-btn-secondary"
                          style={{ padding: "5px 9px", fontSize: "12px" }}
                        >
                          <MessageSquare size={13} aria-hidden="true" />
                          {t("provider.workspace.message")}
                        </Link>
                        <Link
                          to={`/dashboard/orders/${order.orderId}`}
                          className="ga-btn ga-btn-ghost"
                          style={{ padding: "5px 9px", fontSize: "12px" }}
                        >
                          <ExternalLink size={13} aria-hidden="true" />
                          {t("provider.workspace.openOrder")}
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="hidden overflow-x-auto ga-scroll sm:block">
                <table className="w-full border-collapse text-[12px]">
                  <thead>
                    <tr className="text-start text-ink-500">
                      {[
                        "provider.workspace.person",
                        "provider.workspace.enrolledOn",
                        "provider.workspace.amount",
                        "provider.workspace.status",
                        "provider.workspace.actions",
                      ].map((headerKey) => (
                        <th
                          key={headerKey}
                          className="whitespace-nowrap border-b border-paper-line px-3.5 py-2 text-[12px] font-semibold"
                        >
                          {t(headerKey)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((order) => {
                      const status = orderStatus(order);
                      const clientName =
                        order.client?.name || t("home.roleClient");
                      return (
                        <tr key={order.orderId} className="ga-row align-top">
                          <td className="border-b border-paper-line px-3.5 py-2.5">
                            <div className="flex items-center gap-2">
                              <Avatar name={clientName} size={28} />
                              <div className="min-w-0">
                                <div className="font-semibold text-ink-950">
                                  {clientName}
                                </div>
                                <div className="truncate text-[12px] text-ink-500">
                                  {order.client?.email || ""}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="whitespace-nowrap border-b border-paper-line px-3.5 py-2.5">
                            {formatDate(order.createdAt)}
                          </td>
                          <td className="whitespace-nowrap border-b border-paper-line px-3.5 py-2.5 font-semibold">
                            {money(order.amount, order.currency)}
                          </td>
                          <td className="border-b border-paper-line px-3.5 py-2.5">
                            <Badge tone={status.tone}>
                              {t(status.labelKey)}
                            </Badge>
                            {(() => {
                              const deadline = primaryOrderDeadline(order);
                              if (!deadline) return null;
                              return (
                                <div className="mt-1 text-[12px] text-ink-500">
                                  {t(deadline.labelKey, {
                                    date: formatDate(deadline.date),
                                  })}
                                </div>
                              );
                            })()}
                          </td>
                          <td className="border-b border-paper-line px-3.5 py-2.5">
                            <div className="flex flex-wrap gap-1.5">
                              <Link
                                to={`/dashboard/messages?order=${encodeURIComponent(order.orderId)}`}
                                aria-label={t(
                                  "provider.workspace.messageAria",
                                  { name: clientName },
                                )}
                                className="ga-btn ga-btn-secondary"
                                style={{ padding: "5px 9px", fontSize: "12px" }}
                              >
                                <MessageSquare size={13} aria-hidden="true" />
                                {t("provider.workspace.message")}
                              </Link>
                              <Link
                                to={`/dashboard/orders/${order.orderId}`}
                                aria-label={t(
                                  "provider.workspace.openOrderAria",
                                  { order: order.orderId },
                                )}
                                className="ga-btn ga-btn-ghost"
                                style={{ padding: "5px 9px", fontSize: "12px" }}
                              >
                                <ExternalLink size={13} aria-hidden="true" />
                                {t("provider.workspace.openOrder")}
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={memberPage}
                pages={memberPages}
                loading={membersLoading}
                onPrevious={() =>
                  loadMembers(Math.max(memberPage - 1, 1))
                }
                onNext={() => loadMembers(memberPage + 1)}
              />
            </>
          )}
        </Card>
      )}
    </div>
  );
}
