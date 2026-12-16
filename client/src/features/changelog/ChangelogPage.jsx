import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  Bug,
  Check,
  Code2,
  ExternalLink,
  GitCommit,
  History,
  Layers,
  MapPin,
  RefreshCw,
  Rocket,
  TrendingUp,
  Users,
  Wrench,
} from "lucide-react";
import { fetchChangelog } from "../../api/changelogApi";
import { useLanguage, useT } from "../../i18n";
import { cx } from "../Dashboard/clientUi";

const TYPE_META = {
  feature: {
    labelKey: "admin.changelog.type.feature",
    icon: Rocket,
    tone: "border-brand-300 bg-brand-50 text-brand-800",
  },
  fix: {
    labelKey: "admin.changelog.type.fix",
    icon: Bug,
    tone: "border-rose-200 bg-rose-50 text-rose-700",
  },
  improvement: {
    labelKey: "admin.changelog.type.improvement",
    icon: TrendingUp,
    tone: "border-blue-200 bg-blue-50 text-blue-800",
  },
  maintenance: {
    labelKey: "admin.changelog.type.maintenance",
    icon: Wrench,
    tone: "border-paper-line bg-paper-subtle text-ink-600",
  },
};

const TYPE_KEYS = ["feature", "fix", "improvement", "maintenance"];

const ACTOR_KEYS = {
  admin: "admin.changelog.actor.admin",
  super_admin: "admin.changelog.actor.super_admin",
  client: "admin.changelog.actor.client",
  service_provider: "admin.changelog.actor.service_provider",
  service_provider_root: "admin.changelog.actor.service_provider_root",
  service_provider_rep: "admin.changelog.actor.service_provider_rep",
  guest: "admin.changelog.actor.guest",
};

const LOCALES = {
  en: "en-GB",
  de: "de-DE",
  ar: "ar-u-nu-latn",
};

const humanize = (value = "") =>
  String(value)
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

function formatDate(value, language) {
  if (!value) return "";
  const date = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(LOCALES[language] || LOCALES.en, {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatDateTime(value, language) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(LOCALES[language] || LOCALES.en, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function actorLabel(actor, t) {
  const key = ACTOR_KEYS[actor];
  return key ? t(key) : humanize(actor);
}

function WhereLink({ item }) {
  const isPattern = String(item.to || "").includes(":");
  if (isPattern) {
    return (
      <span className="inline-flex min-h-9 max-w-full flex-wrap items-center gap-2 rounded-lg border border-paper-line bg-paper-subtle px-3 py-1.5 text-[12.5px] font-medium text-ink-700">
        <span className="min-w-0">{item.label}</span>
        <code className="font-mono text-[10.5px] text-ink-400">
          {item.to}
        </code>
      </span>
    );
  }
  return (
    <Link
      to={item.to}
      className="inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-lg border border-paper-line bg-white px-3 py-1.5 text-[12.5px] font-medium text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
    >
      <span className="min-w-0">{item.label}</span>
      <ArrowUpRight
        size={13}
        strokeWidth={1.75}
        aria-hidden="true"
        className="shrink-0 text-ink-400"
      />
    </Link>
  );
}

function ExternalHint({ t }) {
  return (
    <span className="sr-only">
      {" "}
      ({t("admin.changelog.externalHint")})
    </span>
  );
}

function LoadingSkeleton() {
  const t = useT();
  return (
    <div role="status" aria-live="polite" className="mt-8">
      <span className="sr-only">{t("admin.changelog.loading")}</span>
      <div className="flex flex-wrap gap-2" aria-hidden="true">
        {[96, 110, 92, 128, 116].map((width, index) => (
          <span
            key={index}
            className="h-11 animate-pulse rounded-full bg-ink-100 motion-reduce:animate-none"
            style={{ width }}
          />
        ))}
      </div>
      <div className="mt-8 space-y-8" aria-hidden="true">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="grid gap-4 border-t border-paper-line pt-8 md:grid-cols-[132px_minmax(0,1fr)] md:gap-8"
          >
            <div className="space-y-3">
              <div className="h-3 w-24 animate-pulse rounded bg-ink-100 motion-reduce:animate-none" />
              <div className="h-6 w-24 animate-pulse rounded-full bg-ink-100 motion-reduce:animate-none" />
            </div>
            <div className="space-y-3">
              <div className="h-6 w-2/3 animate-pulse rounded bg-ink-100 motion-reduce:animate-none" />
              <div className="h-4 w-full animate-pulse rounded bg-ink-100 motion-reduce:animate-none" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-ink-100 motion-reduce:animate-none" />
              <div className="flex gap-2 pt-2">
                <div className="h-9 w-36 animate-pulse rounded-lg bg-ink-100 motion-reduce:animate-none" />
                <div className="h-9 w-28 animate-pulse rounded-lg bg-ink-100 motion-reduce:animate-none" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ErrorState({ onRetry }) {
  const t = useT();
  return (
    <div
      role="alert"
      className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-6 sm:px-6"
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          size={18}
          strokeWidth={1.75}
          aria-hidden="true"
          className="mt-0.5 shrink-0 text-rose-700"
        />
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-rose-900">
            {t("admin.changelog.errorTitle")}
          </h2>
          <p className="mt-1 max-w-xl text-[13.5px] leading-relaxed text-rose-800">
            {t("admin.changelog.errorBody")}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="btn-secondary mt-4"
          >
            <RefreshCw size={15} aria-hidden="true" />
            {t("common.retry")}
          </button>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ filtered, onReset }) {
  const t = useT();
  return (
    <div className="mt-8 rounded-2xl border border-paper-line bg-white px-6 py-12 text-center">
      <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-paper-line bg-paper-subtle text-brand-700">
        <History size={19} strokeWidth={1.5} aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-[17px] font-semibold text-ink-950">
        {filtered
          ? t("admin.changelog.emptyFilteredTitle")
          : t("admin.changelog.emptyTitle")}
      </h2>
      <p className="mx-auto mt-1.5 max-w-md text-[13.5px] leading-relaxed text-ink-500">
        {filtered
          ? t("admin.changelog.emptyFilteredBody")
          : t("admin.changelog.emptyBody")}
      </p>
      {filtered && (
        <button type="button" onClick={onReset} className="btn-secondary mt-5">
          {t("admin.changelog.showAll")}
        </button>
      )}
    </div>
  );
}

function ChangelogEntry({ entry, isLatest, repoUrl, language, t }) {
  const meta = TYPE_META[entry.type] || {
    labelKey: null,
    icon: Wrench,
    tone: "border-paper-line bg-paper-subtle text-ink-600",
  };
  const TypeIcon = meta.icon;
  const commitUrl =
    entry.commit && repoUrl ? `${repoUrl}/commit/${entry.commit}` : null;

  return (
    <article
      id={entry.id}
      className="scroll-mt-24 border-t border-paper-line py-8 first:border-t-0 first:pt-6"
    >
      <div className="grid gap-4 md:grid-cols-[132px_minmax(0,1fr)] md:gap-8">
        <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-start md:gap-3">
          <time
            dateTime={entry.date}
            className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-500"
          >
            {formatDate(entry.date, language)}
          </time>
          <span
            className={cx(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em]",
              meta.tone,
            )}
          >
            <TypeIcon size={12} strokeWidth={1.75} aria-hidden="true" />
            {meta.labelKey ? t(meta.labelKey) : humanize(entry.type)}
          </span>
          {isLatest && (
            <span className="inline-flex items-center rounded-full border border-brand-300 bg-white px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-brand-800">
              {t("admin.changelog.latest")}
            </span>
          )}
        </div>

        <div className="min-w-0">
          <h3 className="text-[19px] font-semibold leading-snug tracking-[-0.01em] text-ink-950 sm:text-[21px]">
            {entry.title}
          </h3>
          <p className="mt-2 max-w-3xl text-[14.5px] leading-relaxed text-ink-600">
            {entry.summary}
          </p>

          {Array.isArray(entry.highlights) && entry.highlights.length > 0 && (
            <section className="mt-4" aria-label={t("admin.changelog.highlights")}>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
                {t("admin.changelog.highlights")}
              </p>
              <ul className="mt-2 space-y-1.5">
                {entry.highlights.map((highlight, index) => (
                  <li
                    key={index}
                    className="flex gap-2.5 text-[13.5px] leading-relaxed text-ink-700"
                  >
                    <Check
                      size={15}
                      strokeWidth={1.75}
                      aria-hidden="true"
                      className="mt-0.5 shrink-0 text-brand-700"
                    />
                    <span className="min-w-0">{highlight}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {Array.isArray(entry.where) && entry.where.length > 0 && (
              <section aria-label={t("admin.changelog.where")}>
                <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
                  <MapPin size={12} aria-hidden="true" />
                  {t("admin.changelog.where")}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {entry.where.map((item, index) => (
                    <WhereLink key={`${item.to}-${index}`} item={item} />
                  ))}
                </div>
              </section>
            )}

            {Array.isArray(entry.actors) && entry.actors.length > 0 && (
              <section aria-label={t("admin.changelog.actors")}>
                <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
                  <Users size={12} aria-hidden="true" />
                  {t("admin.changelog.actors")}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {entry.actors.map((actor) => (
                    <span
                      key={actor}
                      className="inline-flex min-h-9 items-center rounded-full border border-paper-line bg-paper-subtle px-3 py-1 text-[12px] font-medium text-ink-700"
                    >
                      {actorLabel(actor, t)}
                    </span>
                  ))}
                </div>
              </section>
            )}
          </div>

          <div className="mt-5 flex flex-col gap-4 border-t border-paper-line pt-4 lg:flex-row lg:items-start lg:justify-between">
            {Array.isArray(entry.authors) && entry.authors.length > 0 && (
              <section aria-label={t("admin.changelog.shippedBy")}>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
                  {t("admin.changelog.shippedBy")}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-[12.5px] text-ink-600">
                  {entry.authors.map((author, index) =>
                    author.url ? (
                      <a
                        key={`${author.name}-${index}`}
                        href={author.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-9 items-center gap-1 font-medium text-brand-800 underline decoration-brand-300 underline-offset-4 hover:text-brand-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                      >
                        {author.name}
                        <ExternalLink
                          size={12}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <ExternalHint t={t} />
                      </a>
                    ) : (
                      <span key={`${author.name}-${index}`}>{author.name}</span>
                    ),
                  )}
                  {entry.commit &&
                    (commitUrl ? (
                      <a
                        href={commitUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-9 items-center gap-1.5 font-mono text-[11.5px] font-medium text-brand-800 underline decoration-brand-300 underline-offset-4 hover:text-brand-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                      >
                        <GitCommit size={13} aria-hidden="true" />
                        {t("admin.changelog.commit", "Commit {sha}", {
                          sha: entry.commit,
                        })}
                        <ExternalHint t={t} />
                      </a>
                    ) : (
                      <span className="inline-flex min-h-9 items-center gap-1.5 font-mono text-[11.5px] text-ink-500">
                        <GitCommit size={13} aria-hidden="true" />
                        {t("admin.changelog.commit", "Commit {sha}", {
                          sha: entry.commit,
                        })}
                      </span>
                    ))}
                </div>
              </section>
            )}

            {Array.isArray(entry.sourceLinks) &&
              entry.sourceLinks.length > 0 && (
                <section
                  aria-label={t("admin.changelog.sources")}
                  className="min-w-0 lg:max-w-[56%]"
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-400">
                    {t("admin.changelog.sources")}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {entry.sourceLinks.map((link, index) => (
                      <a
                        key={`${link.href}-${index}`}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-lg border border-paper-line bg-white px-3 py-1.5 text-[12px] font-medium text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                      >
                        <Code2
                          size={13}
                          strokeWidth={1.75}
                          aria-hidden="true"
                          className="shrink-0 text-ink-400"
                        />
                        <span className="min-w-0 break-words">
                          {link.label}
                        </span>
                        <ExternalLink
                          size={11}
                          strokeWidth={1.75}
                          aria-hidden="true"
                          className="shrink-0 text-ink-400"
                        />
                        <ExternalHint t={t} />
                      </a>
                    ))}
                  </div>
                </section>
              )}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function ChangelogPage() {
  const t = useT();
  const { language } = useLanguage();
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ status: "loading", data: null });
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading", data: null });
    fetchChangelog()
      .then((data) => {
        if (!cancelled) setState({ status: "ready", data });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error", data: null });
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const entries = useMemo(() => {
    const list = Array.isArray(state.data?.entries)
      ? [...state.data.entries]
      : [];
    return list.sort((a, b) =>
      String(b?.date || "").localeCompare(String(a?.date || "")),
    );
  }, [state.data]);

  const counts = useMemo(() => {
    const base = { all: entries.length };
    for (const key of TYPE_KEYS) base[key] = 0;
    for (const entry of entries) {
      if (entry?.type && Object.prototype.hasOwnProperty.call(base, entry.type)) {
        base[entry.type] += 1;
      }
    }
    return base;
  }, [entries]);

  const filtered = useMemo(
    () =>
      filter === "all"
        ? entries
        : entries.filter((entry) => entry?.type === filter),
    [entries, filter],
  );

  const repoUrl = state.data?.repoUrl || "";
  const deployedCommit = state.data?.deployed?.commit || null;
  const deployedAt = state.data?.deployed?.deployedAt || null;
  const deployedCommitUrl =
    deployedCommit && repoUrl ? `${repoUrl}/commit/${deployedCommit}` : null;

  const FILTERS = [
    { key: "all", labelKey: "admin.changelog.all", icon: Layers },
    ...TYPE_KEYS.map((key) => ({
      key,
      labelKey: TYPE_META[key].labelKey,
      icon: TYPE_META[key].icon,
    })),
  ];

  return (
    <div className="mx-auto w-full max-w-6xl pb-4">
      <header className="border-b border-paper-line pb-6">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
          <div className="min-w-0">
            <p className="eyebrow">{t("admin.changelog.eyebrow")}</p>
            <h1 className="mt-2 font-display text-[32px] leading-[1.05] tracking-[-0.01em] text-ink-950 sm:text-[40px]">
              {t("admin.changelog.title")}
            </h1>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-600">
              {t("admin.changelog.summary")}
            </p>
            {state.status === "ready" && (
              <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-500">
                {t("admin.changelog.releaseCount", "{count} releases", {
                  count: entries.length,
                })}
              </p>
            )}
          </div>

          <aside
            aria-label={t("admin.changelog.liveRelease")}
            className="rounded-2xl border border-paper-line bg-white p-4 sm:p-5"
          >
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={cx(
                  "h-2 w-2 rounded-full",
                  deployedCommit ? "bg-emerald-500" : "bg-ink-300",
                )}
              />
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
                {t("admin.changelog.liveRelease")}
              </p>
            </div>

            {deployedCommit ? (
              <>
                <div className="mt-3">
                  {deployedCommitUrl ? (
                    <a
                      href={deployedCommitUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center gap-1.5 font-mono text-[13px] font-medium text-brand-800 underline decoration-brand-300 underline-offset-4 hover:text-brand-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                    >
                      {deployedCommit.slice(0, 7)}
                      <ExternalLink
                        size={13}
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <ExternalHint t={t} />
                    </a>
                  ) : (
                    <span className="font-mono text-[13px] font-medium text-ink-900">
                      {deployedCommit.slice(0, 7)}
                    </span>
                  )}
                </div>
                {deployedAt && (
                  <p className="mt-1 text-[12.5px] text-ink-500">
                    {t("admin.changelog.deployedAt", "Deployed {date}", {
                      date: formatDateTime(deployedAt, language),
                    })}
                  </p>
                )}
              </>
            ) : (
              <p className="mt-3 text-[13px] leading-relaxed text-ink-500">
                {t("admin.changelog.deploymentUnknown")}
              </p>
            )}

            {repoUrl && (
              <a
                href={repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex min-h-9 items-center gap-1.5 text-[12.5px] font-medium text-brand-800 underline decoration-brand-300 underline-offset-4 hover:text-brand-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
              >
                {t("admin.changelog.repoLink")}
                <ArrowUpRight
                  size={13}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <ExternalHint t={t} />
              </a>
            )}
          </aside>
        </div>
      </header>

      {state.status === "loading" && <LoadingSkeleton />}
      {state.status === "error" && (
        <ErrorState onRetry={() => setReloadKey((value) => value + 1)} />
      )}

      {state.status === "ready" && entries.length === 0 && (
        <EmptyState filtered={false} />
      )}

      {state.status === "ready" && entries.length > 0 && (
        <>
          <div className="mt-6 flex flex-col gap-4 border-b border-paper-line pb-5 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="group"
              aria-label={t("admin.changelog.filterLabel")}
              className="flex flex-wrap gap-2"
            >
              {FILTERS.map((item) => {
                const Icon = item.icon;
                const active = filter === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(item.key)}
                    className={cx(
                      "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900",
                      active
                        ? "border-solid bg-solid text-on-solid"
                        : "border-paper-line bg-white text-ink-700 hover:border-ink-300 hover:text-ink-950",
                    )}
                  >
                    <Icon size={15} aria-hidden="true" />
                    {t(item.labelKey)}
                    <span
                      className={cx(
                        "font-mono text-[10.5px]",
                        active ? "opacity-75" : "text-ink-400",
                      )}
                    >
                      {counts[item.key] ?? 0}
                    </span>
                  </button>
                );
              })}
            </div>
            <p
              role="status"
              aria-live="polite"
              className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink-500"
            >
              {t(
                "admin.changelog.resultCount",
                "{shown} of {total} releases shown",
                { shown: filtered.length, total: entries.length },
              )}
            </p>
          </div>

          {filtered.length === 0 ? (
            <EmptyState filtered onReset={() => setFilter("all")} />
          ) : (
            <div>
              {filtered.map((entry) => (
                <ChangelogEntry
                  key={entry.id}
                  entry={entry}
                  isLatest={entry.id === entries[0]?.id}
                  repoUrl={repoUrl}
                  language={language}
                  t={t}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
