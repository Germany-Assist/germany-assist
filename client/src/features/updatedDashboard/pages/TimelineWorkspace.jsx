import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  PencilLine,
  Pin,
  RefreshCw,
  Send,
  Users,
} from "lucide-react";
import PLACEHOLDER from "../../../assets/placeholders/placeholder.png";
import {
  createTimelinePost,
  providerPrivateView,
  serviceProviderGetAllOrders,
  viewTimeline,
} from "../../../api/serviceProviderApis";
import TimelineView from "../../timeline/timelineView";
import { useT } from "../../../i18n";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Tabs,
  StatCard,
  Avatar,
  EmptyState,
  Loading,
  ErrorBox,
  Textarea,
  money,
  formatDate,
  useSnack,
  errorText,
  isNotFoundError,
  C,
} from "../ui";

const MEMBER_LIMIT = 100;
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

export default function TimelineWorkspace() {
  const t = useT();
  const { serviceId, timelineId } = useParams();
  const [searchParams] = useSearchParams();
  const { snack, showSnack } = useSnack();
  const composerRef = useRef(null);

  const [service, setService] = useState(null);
  const [timelineMeta, setTimelineMeta] = useState(null);
  const [members, setMembers] = useState([]);
  const [memberTotal, setMemberTotal] = useState(0);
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
  const [posting, setPosting] = useState(false);


  const timeline = useMemo(() => {
    if (!service) return null;
    const list = Array.isArray(service.timelines) ? service.timelines : [];
    return list.find((item) => String(item.id) === String(timelineId)) || null;
  }, [service, timelineId]);

  const loadFeed = useCallback(
    async (nextPage = 0, append = false) => {
      setFeedLoading(true);
      setFeedError("");
      try {
        const data = await viewTimeline(timelineId, nextPage);
        setTimelineMeta(data);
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
        setFeedError(errorText(err, t));
      } finally {
        setFeedLoading(false);
      }
    },
    [timelineId, t],
  );

  const loadMembers = useCallback(async () => {
    setMembersLoading(true);
    setMembersError("");
    try {
      const data = await serviceProviderGetAllOrders({
        serviceId,
        relatedId: timelineId,
        page: 1,
        limit: MEMBER_LIMIT,
      });
      const rows = Array.isArray(data.data) ? data.data : [];
      const forTier = rows.filter(
        (order) =>
          !order.relatedId || String(order.relatedId) === String(timelineId),
      );
      setMembers(forTier);
      setMemberTotal(Number(data.meta?.total ?? data.total ?? forTier.length));
    } catch (err) {
      setMembersError(errorText(err, t));
    } finally {
      setMembersLoading(false);
    }
  }, [serviceId, timelineId, t]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotFound(false);
    try {
      const data = await providerPrivateView(serviceId);
      if (data?.type !== "timeline") {
        setNotFound(true);
        return;
      }
      setService(data);
    } catch (err) {
      if (isNotFoundError(err)) setNotFound(true);
      else setError(errorText(err, t));
      return;
    } finally {
      setLoading(false);
    }
    await Promise.all([loadFeed(0, false), loadMembers()]);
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

  const submitPost = async (event) => {
    event?.preventDefault();
    const description = draft.trim();
    if (description.length < 5 || posting) return;
    setPosting(true);
    try {
      await createTimelinePost({
        timelineId,
        description,
        isPinned: pinPost,
      });
      setDraft("");
      setPinPost(false);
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
            <Link to={`/dashboard/services/${serviceId}`}>
              <Button variant="secondary" icon={ArrowLeft}>
                {t("provider.timeline.backToService")}
              </Button>
            </Link>
          }
        />
      </Card>
    );
  }

  if (error || !service) {
    return (
      <div style={{ animation: "fadeUp 0.3s ease both" }}>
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
            <Link to={`/dashboard/services/${serviceId}`}>
              <Button variant="secondary" icon={ArrowLeft}>
                {t("provider.timeline.backToService")}
              </Button>
            </Link>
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
    <div
      className="flex flex-col gap-3 text-start"
      style={{ animation: "fadeUp 0.3s ease both" }}
    >
      {snack}

      <Link
        to={`/dashboard/services/${service.id}`}
        className="inline-flex min-h-9 w-fit items-center gap-1.5 text-[12.5px] font-semibold text-ink-600 no-underline hover:text-ink-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
      >
        <ArrowLeft size={14} aria-hidden="true" />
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
              <Link to={`/service/${service.id}`}>
                <Button variant="ghost" icon={ExternalLink}>
                  {t("provider.workspace.viewPublic")}
                </Button>
              </Link>
            )}
            <Button
              variant="secondary"
              icon={RefreshCw}
              onClick={() => {
                loadFeed(0, false);
                loadMembers();
              }}
            >
              {t("provider.common.refresh")}
            </Button>
          </>
        }
      />

      <Card style={{ padding: "14px 16px" }}>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="h-20 w-full shrink-0 overflow-hidden rounded-lg border border-paper-line bg-paper-muted lg:w-28">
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
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={listingTone(service)}>
                {t(listingLabelKey(service))}
              </Badge>
              <Badge tone="blue">
                <CalendarDays size={11} aria-hidden="true" />
                {t("provider.timeline.tier")}
              </Badge>
              {tier.isArchived && (
                <Badge tone="gray">{t("provider.status.archived")}</Badge>
              )}
            </div>
            <p className="mt-2 mb-0 text-[12.5px] leading-relaxed text-ink-600">
              {t("provider.timeline.heroHint", {
                count: enrolled,
                capacity: capacity || t("provider.timeline.unlimited"),
              })}
            </p>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-ink-500">
              <span className="inline-flex items-center gap-1">
                <Users size={12} aria-hidden="true" />
                {enrolled === 1
                  ? t("provider.timeline.memberOne", { count: 1 })
                  : t("provider.timeline.memberCount", { count: enrolled })}
              </span>
              <span className="inline-flex items-center gap-1">
                <MessageSquare size={12} aria-hidden="true" />
                {commentCount === 1
                  ? t("provider.timeline.commentOne", { count: 1 })
                  : t("provider.timeline.commentCount", {
                      count: commentCount,
                    })}
              </span>
              <span className="font-semibold text-ink-900">
                {money(tier.price)}
              </span>
            </div>

            {capacity > 0 && (
              <div
                className="mt-2.5 h-1.5 w-full max-w-md overflow-hidden rounded-full bg-ink-100"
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
                  className="block h-full rounded-full bg-ink-900"
                  style={{ width: `${fill}%` }}
                />
              </div>
            )}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatCard
          label={t("provider.timeline.members")}
          value={enrolled}
          hint={t("provider.timeline.membersHint")}
          icon={Users}
          tone={C.blue}
        />
        <StatCard
          label={t("provider.timeline.seatsLeft")}
          value={seatsLeft === null ? "∞" : seatsLeft}
          hint={
            capacity
              ? t("provider.timeline.capacityHint", { capacity })
              : t("provider.timeline.unlimited")
          }
          icon={CheckCircle2}
          tone={C.green}
        />
        <StatCard
          label={t("provider.timeline.price")}
          value={money(tier.price)}
          hint={t("provider.timeline.priceHint")}
          icon={PencilLine}
          tone={C.warn}
        />
        <StatCard
          label={t("provider.timeline.ends")}
          value={formatDate(tier.endDate)}
          hint={t("provider.timeline.deadlineHint", {
            date: formatDate(tier.deadlineDate),
          })}
          icon={CalendarDays}
          tone={C.sky}
        />
      </div>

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
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "updates" ? (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            <Card style={{ marginBottom: "12px" }}>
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
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-[11.5px] font-medium text-ink-600">
                    <input
                      type="checkbox"
                      checked={pinPost}
                      onChange={(event) => setPinPost(event.target.checked)}
                    />
                    <Pin size={13} aria-hidden="true" />
                    {t("provider.timeline.pinThis")}
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-[10.5px] text-ink-500">
                      {t("provider.timeline.characterCount", {
                        count: draft.length,
                      })}
                    </span>
                    <Button
                      type="submit"
                      icon={Send}
                      loading={posting}
                      disabled={draft.trim().length < 5}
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
                      icon={PencilLine}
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
                hasMore={hasMore}
                isFetching={feedLoading}
                loadMore={() => loadFeed(page + 1, true)}
              />
            )}
          </div>

          <aside className="flex min-w-0 flex-col gap-3">
            <Card>
              <CardHeader
                title={t("provider.timeline.members")}
                subtitle={t("provider.timeline.membersHint")}
                actions={
                  <Button
                    variant="ghost"
                    onClick={() => setTab("members")}
                    style={{ padding: "4px 8px", fontSize: "11px" }}
                  >
                    {t("provider.timeline.viewAll")}
                  </Button>
                }
              />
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
                <div>
                  {members.slice(0, 6).map((order) => (
                    <div
                      key={order.orderId}
                      className="flex items-center gap-2 border-b border-ink-950/5 px-4 py-2.5 last:border-b-0"
                    >
                      <Avatar
                        name={order.client?.name || t("home.roleClient")}
                        size={28}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[12px] font-semibold">
                          {order.client?.name || t("home.roleClient")}
                        </div>
                        <div className="truncate text-[10.5px] text-ink-500">
                          {order.client?.email || ""}
                        </div>
                      </div>
                      <Link
                        to={`/dashboard/messages?order=${encodeURIComponent(order.orderId)}`}
                        aria-label={t("provider.timeline.messageMember", {
                          name: order.client?.name || t("home.roleClient"),
                        })}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-600 hover:bg-ink-100 hover:text-ink-950"
                      >
                        <MessageSquare size={13} aria-hidden="true" />
                      </Link>
                    </div>
                  ))}
                  {memberTotal > members.length && (
                    <div className="px-4 py-2 text-[10.5px] text-ink-500">
                      {t("provider.timeline.moreMembers", {
                        count: memberTotal - members.length,
                      })}
                    </div>
                  )}
                </div>
              )}
            </Card>

            <Card>
              <CardHeader
                title={t("provider.timeline.aboutTier")}
                subtitle={t("provider.timeline.aboutHint")}
              />
              <div className="flex flex-col gap-2 px-4 py-3 text-[11.5px] text-ink-600">
                <span>
                  {t("provider.timeline.starts")}: {formatDate(tier.startDate)}
                </span>
                <span>
                  {t("provider.timeline.ends")}: {formatDate(tier.endDate)}
                </span>
                <span>
                  {t("provider.timeline.registrationCloses")}:{" "}
                  {formatDate(tier.deadlineDate)}
                </span>
                <span className="font-semibold text-ink-900">
                  {money(tier.price)} ·{" "}
                  {capacity
                    ? t("provider.timeline.capacityHint", { capacity })
                    : t("provider.timeline.unlimited")}
                </span>
              </div>
            </Card>
          </aside>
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
              <ul className="m-0 list-none divide-y divide-ink-950/5 p-0 sm:hidden">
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
                            <div className="truncate text-[11px] text-ink-500">
                              {order.client?.email || ""}
                            </div>
                          </div>
                        </div>
                        <Badge tone={status.tone}>{t(status.labelKey)}</Badge>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-500">
                        <span>{formatDate(order.createdAt)}</span>
                        <span className="text-[12px] font-semibold text-ink-950">
                          {money(order.amount, order.currency)}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <Link
                          to={`/dashboard/messages?order=${encodeURIComponent(order.orderId)}`}
                          aria-label={t("provider.timeline.messageMember", {
                            name: clientName,
                          })}
                          className="ga-btn ga-btn-secondary"
                          style={{ padding: "5px 9px", fontSize: "11px" }}
                        >
                          <MessageSquare size={13} aria-hidden="true" />
                          {t("provider.workspace.message")}
                        </Link>
                        <Link
                          to={`/dashboard/orders/${order.orderId}`}
                          className="ga-btn ga-btn-ghost"
                          style={{ padding: "5px 9px", fontSize: "11px" }}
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
                          className="whitespace-nowrap border-b border-paper-line px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.06em]"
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
                          <td className="border-b border-ink-950/5 px-3.5 py-2.5">
                            <div className="flex items-center gap-2">
                              <Avatar name={clientName} size={28} />
                              <div className="min-w-0">
                                <div className="font-semibold text-ink-950">
                                  {clientName}
                                </div>
                                <div className="truncate text-[10.5px] text-ink-500">
                                  {order.client?.email || ""}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="whitespace-nowrap border-b border-ink-950/5 px-3.5 py-2.5">
                            {formatDate(order.createdAt)}
                          </td>
                          <td className="whitespace-nowrap border-b border-ink-950/5 px-3.5 py-2.5 font-semibold">
                            {money(order.amount, order.currency)}
                          </td>
                          <td className="border-b border-ink-950/5 px-3.5 py-2.5">
                            <Badge tone={status.tone}>
                              {t(status.labelKey)}
                            </Badge>
                          </td>
                          <td className="border-b border-ink-950/5 px-3.5 py-2.5">
                            <div className="flex flex-wrap gap-1.5">
                              <Link
                                to={`/dashboard/messages?order=${encodeURIComponent(order.orderId)}`}
                                aria-label={t(
                                  "provider.workspace.messageAria",
                                  { name: clientName },
                                )}
                                className="ga-btn ga-btn-secondary"
                                style={{ padding: "5px 9px", fontSize: "11px" }}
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
                                style={{ padding: "5px 9px", fontSize: "11px" }}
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
            </>
          )}
        </Card>
      )}
    </div>
  );
}
