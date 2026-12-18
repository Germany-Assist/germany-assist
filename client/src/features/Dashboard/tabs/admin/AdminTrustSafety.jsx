import React, { useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Gauge,
  ListChecks,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";
import { useT } from "../../../../i18n";
import AdminSafetySignals from "./AdminSafetySignals";
import AdminSafetyRiskDashboard from "./AdminSafetyRiskDashboard";
import AdminSafetyProviderRisk from "./AdminSafetyProviderRisk";
import AdminSafetyAlertRules from "./AdminSafetyAlertRules";

const TABS = [
  { id: "signals", icon: ShieldAlert, labelKey: "admin.safety.tabs.signals" },
  { id: "risk", icon: Gauge, labelKey: "admin.safety.tabs.risk" },
  { id: "providers", icon: ListChecks, labelKey: "admin.safety.tabs.providers" },
  { id: "rules", icon: SlidersHorizontal, labelKey: "admin.safety.tabs.rules" },
];

/**
 * Trust & Safety admin section (ADR 0013 Layer 3) at
 * /dashboard/admin/trust-safety. Four tabs: signal feed, risk dashboard,
 * provider risk profiles and alert rules. The active tab and the selected
 * provider live in the URL so views are deep-linkable.
 */
export default function AdminTrustSafety() {
  const t = useT();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = TABS.some((tab) => tab.id === searchParams.get("tab"))
    ? searchParams.get("tab")
    : "signals";
  const providerId = searchParams.get("provider") || "";

  const selectTab = useCallback(
    (tabId) => {
      const next = new URLSearchParams(searchParams);
      next.set("tab", tabId);
      if (tabId !== "providers") next.delete("provider");
      setSearchParams(next);
    },
    [searchParams, setSearchParams],
  );

  const openProvider = useCallback(
    (id) => {
      const next = new URLSearchParams(searchParams);
      next.set("tab", "providers");
      next.set("provider", String(id));
      setSearchParams(next);
    },
    [searchParams, setSearchParams],
  );

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-6">
      <div
        role="tablist"
        aria-label={t("admin.safety.title")}
        className="mb-6 flex flex-wrap gap-2 border-b border-paper-line pb-4"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectTab(tab.id)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[13px] font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 ${
                active
                  ? "border-solid bg-solid text-white"
                  : "border-ink-300 bg-white text-ink-700 hover:border-brand-600 hover:text-ink-950"
              }`}
            >
              <Icon size={15} aria-hidden="true" />
              {t(tab.labelKey)}
            </button>
          );
        })}
      </div>

      <div role="tabpanel">
        {activeTab === "signals" && <AdminSafetySignals />}
        {activeTab === "risk" && (
          <AdminSafetyRiskDashboard onOpenProvider={openProvider} />
        )}
        {activeTab === "providers" && (
          <AdminSafetyProviderRisk
            providerId={providerId}
            onProviderChange={openProvider}
          />
        )}
        {activeTab === "rules" && <AdminSafetyAlertRules />}
      </div>
    </div>
  );
}
