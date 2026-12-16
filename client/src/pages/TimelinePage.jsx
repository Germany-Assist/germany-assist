import React, { useEffect, useState } from "react";
import NavigationBar from "../components/ui/NavigationBar";
import TimelineView from "../features/timeline/timelineView";
import { fetchTimelineApi } from "../api/profile";
import { useParams } from "react-router-dom";
import { CalendarDays, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { useT } from "../i18n";

const formatDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const TimelinePage = () => {
  const t = useT();
  const { timelineId } = useParams();
  const [data, setData] = useState({
    posts: { posts: [] },
    pinnedPosts: { posts: [] },
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [fetchingMore, setFetchingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    let active = true;
    const loadInitial = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetchTimelineApi(timelineId, 0);
        if (!active) return;
        setData(response);
        const initialPostsCount = response?.posts?.posts?.length || 0;
        setHasMore(initialPostsCount > 0);
        setPage(1);
      } catch (err) {
        if (active) {
          setError(err?.response?.data?.message || err?.message || "");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadInitial();
    return () => {
      active = false;
    };
  }, [timelineId]);

  const loadMorePosts = async () => {
    if (fetchingMore || !hasMore) return;
    setFetchingMore(true);
    try {
      const response = await fetchTimelineApi(timelineId, page);
      const newPosts = response?.posts?.posts || [];
      const existingIds = new Set(
        (data?.posts?.posts || []).map((post) => post.id).filter(Boolean),
      );
      const freshPosts = newPosts.filter((post) => !existingIds.has(post.id));
      if (freshPosts.length > 0) {
        setData((prev) => ({
          ...prev,
          posts: {
            ...prev.posts,
            posts: [...(prev.posts?.posts || []), ...freshPosts],
          },
        }));
        setPage((current) => current + 1);
      } else {
        setHasMore(false);
      }
    } catch {
      setHasMore(false);
    } finally {
      setFetchingMore(false);
    }
  };

  const timeline = data?.posts || {};
  const provider = timeline.provider || null;
  const title =
    timeline.label || timeline.serviceTitle || t("timeline.relocationJourney");
  const start = formatDate(timeline.startDate);
  const end = formatDate(timeline.endDate);

  return (
    <div className="min-h-screen bg-paper text-start text-ink-900">
      <NavigationBar />

      <main className="mx-auto max-w-[900px] px-4 pb-20 pt-28 sm:px-6">
        <header className="mb-8 border-b border-paper-line pb-7">
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-paper-line bg-paper-subtle px-3 py-1 text-xs font-semibold text-ink-600">
            <Sparkles size={11} aria-hidden="true" />
            {t("service.timeline.providerBadge")}
          </div>
          <h1 className="m-0 font-display text-[34px] leading-[1.08] tracking-[-0.02em] text-ink-950 sm:text-[44px]">
            {title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-ink-500">
            {provider?.name && (
              <span className="font-semibold text-ink-800">
                {provider.name}
              </span>
            )}
            {timeline.serviceTitle && <span>{timeline.serviceTitle}</span>}
            {start && end && (
              <span className="inline-flex items-center gap-1">
                <CalendarDays size={13} aria-hidden="true" />
                {start} — {end}
              </span>
            )}
          </div>
        </header>

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-24 text-xs font-medium text-ink-500">
            <Loader2
              size={22}
              className="animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            {t("service.timeline.loading")}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-[13px] text-rose-700">
            <p className="m-0 font-semibold">{t("timeline.loadErrorTitle")}</p>
            <p className="mt-1 text-[12px]">{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-ink-300 bg-white px-3.5 text-xs font-semibold text-ink-800 transition-colors hover:border-brand-600"
            >
              <RefreshCw size={13} aria-hidden="true" />
              {t("provider.common.refresh")}
            </button>
          </div>
        ) : (
          <TimelineView
            posts={data?.posts?.posts || []}
            pinnedPosts={data?.pinnedPosts?.posts || []}
            provider={provider}
            hasMore={hasMore}
            isFetching={fetchingMore}
            loadMore={loadMorePosts}
          />
        )}
      </main>

      <footer className="border-t border-ink-200 bg-paper-subtle py-10 text-center">
        <p className="m-0 text-xs font-medium text-ink-500">
          © 2026 Germany Assist
        </p>
      </footer>
    </div>
  );
};

export default TimelinePage;
