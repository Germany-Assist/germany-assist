import React, { useMemo, useState } from "react";
import {
  BadgeCheck,
  BarChart3,
  Compass,
  Globe2,
  Repeat2,
  ShoppingBag,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { PageHeader, cx } from "../Dashboard/clientUi";
import { useT } from "../../i18n";
import DateRangeBar from "./components/DateRangeBar";
import { resolveRange } from "./components/rangeUtils";
import OverviewTab from "./screens/OverviewTab";
import TrafficTab from "./screens/TrafficTab";
import RegistrationsTab from "./screens/RegistrationsTab";
import MarketplaceTab from "./screens/MarketplaceTab";
import RevenueTab from "./screens/RevenueTab";
import RetentionTab from "./screens/RetentionTab";
import OperationsTab from "./screens/OperationsTab";
import PathsTab from "./screens/PathsTab";

const TABS = [
  { key: "overview", labelKey: "analytics.tabs.overview", icon: BarChart3, Component: OverviewTab },
  { key: "traffic", labelKey: "analytics.tabs.traffic", icon: Globe2, Component: TrafficTab },
  { key: "registrations", labelKey: "analytics.tabs.registrations", icon: Users, Component: RegistrationsTab },
  { key: "marketplace", labelKey: "analytics.tabs.marketplace", icon: ShoppingBag, Component: MarketplaceTab },
  { key: "revenue", labelKey: "analytics.tabs.revenue", icon: Wallet, Component: RevenueTab },
  { key: "retention", labelKey: "analytics.tabs.retention", icon: Repeat2, Component: RetentionTab },
  { key: "operations", labelKey: "analytics.tabs.operations", icon: BadgeCheck, Component: OperationsTab },
  { key: "paths", labelKey: "analytics.tabs.paths", icon: Compass, Component: PathsTab },
];

/**
 * The single Super Admin analytics page. All dashboards live here as internal
 * tabs; the route and the API are restricted to `super_admin`.
 */
export default function AnalyticsPage() {
  const t = useT();
  const [preset, setPreset] = useState("30d");
  const initial = useMemo(() => resolveRange("30d"), []);
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [activeTab, setActiveTab] = useState("overview");
  const [refreshToken, setRefreshToken] = useState(0);

  const handlePreset = (nextPreset) => {
    setPreset(nextPreset);
    const range = resolveRange(nextPreset);
    setFrom(range.from);
    setTo(range.to);
  };

  const active = TABS.find((tab) => tab.key === activeTab) || TABS[0];
  const ActiveScreen = active.Component;

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("analytics.title", "Analytics")}
        description={t(
          "analytics.subtitle",
          "Acquisition, registration, marketplace and revenue signals for the whole platform.",
        )}
      />

      <div className="flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700">
        <TrendingUp size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
        <p>
          {t(
            "analytics.accessNotice",
            "Super Admin only. Visitor data is aggregated and anonymised; no personal data or raw IP addresses are stored here.",
          )}
        </p>
      </div>

      <DateRangeBar
        preset={preset}
        onPresetChange={handlePreset}
        from={from}
        to={to}
        onFromChange={(value) => {
          setPreset("custom");
          setFrom(value);
        }}
        onToChange={(value) => {
          setPreset("custom");
          setTo(value);
        }}
        onRefresh={() => setRefreshToken((value) => value + 1)}
      />

      <nav
        aria-label={t("analytics.tabs.aria", "Analytics sections")}
        className="flex gap-1 overflow-x-auto rounded-2xl border border-paper-line bg-white p-1.5"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.key === activeTab;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              aria-current={isActive ? "page" : undefined}
              className={cx(
                "flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition",
                isActive
                  ? "border-solid-strong bg-solid-strong text-white"
                  : "border-ink-300 bg-white text-ink-600 hover:border-brand-600 hover:text-ink-900",
              )}
            >
              <Icon size={15} aria-hidden="true" />
              {t(tab.labelKey, tab.key)}
            </button>
          );
        })}
      </nav>

      <ActiveScreen key={`${activeTab}-${refreshToken}`} from={from} to={to} />
    </div>
  );
}

export { AnalyticsPage };
