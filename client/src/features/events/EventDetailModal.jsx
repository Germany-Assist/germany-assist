import React, { useId, useRef, useState } from "react";
import { C, Modal } from "../updatedDashboard/ui";

/**
 * Shared provider/admin event detail sheet (ADR-DESIGN-EVENTS-01 D4.1).
 * Tabs use proper tablist/tab/tabpanel semantics with arrow, Home and End
 * keyboard support. Registration and comment panels mount lazily on first
 * visit and stay mounted while hidden so loaded state is preserved.
 */
export default function EventDetailModal({
  open,
  onClose,
  title,
  subtitle,
  badges,
  width = 640,
  overview,
  overviewLabel = "Overview",
  registrations,
  registrationsLabel = "Registrations",
  comments,
  commentsLabel = "Comments",
  footer,
  dialogClassName = "ga-detail-sheet",
  tabsLabel = "Event details",
}) {
  const baseId = useId();
  const [previousOpen, setPreviousOpen] = useState(open);
  const [activeTab, setActiveTab] = useState("overview");
  const [visitedTabs, setVisitedTabs] = useState(["overview"]);
  const tabRefs = useRef({});

  // Reset to Overview on the false -> true transition before rendering the
  // reopened sheet so no previously visited panel mounts or flashes.
  if (open !== previousOpen) {
    setPreviousOpen(open);
    if (open) {
      setActiveTab("overview");
      setVisitedTabs(["overview"]);
    }
  }

  const tabs = [{ id: "overview", label: overviewLabel }];
  if (registrations != null) {
    tabs.push({ id: "registrations", label: registrationsLabel });
  }
  if (comments != null) {
    tabs.push({ id: "comments", label: commentsLabel });
  }

  const effectiveTab = tabs.some((tab) => tab.id === activeTab)
    ? activeTab
    : "overview";

  const selectTab = (id) => {
    setActiveTab(id);
    setVisitedTabs((current) =>
      current.includes(id) ? current : [...current, id],
    );
  };

  const handleTabKeyDown = (keyEvent, index) => {
    const lastIndex = tabs.length - 1;
    const isRtl =
      typeof document !== "undefined" &&
      document.documentElement.dir === "rtl";
    const nextKey = isRtl ? "ArrowLeft" : "ArrowRight";
    const previousKey = isRtl ? "ArrowRight" : "ArrowLeft";
    let nextIndex = null;
    if (keyEvent.key === nextKey) {
      nextIndex = index === lastIndex ? 0 : index + 1;
    } else if (keyEvent.key === previousKey) {
      nextIndex = index === 0 ? lastIndex : index - 1;
    } else if (keyEvent.key === "Home") {
      nextIndex = 0;
    } else if (keyEvent.key === "End") {
      nextIndex = lastIndex;
    }
    if (nextIndex === null) return;
    keyEvent.preventDefault();
    const nextTab = tabs[nextIndex];
    selectTab(nextTab.id);
    tabRefs.current[nextTab.id]?.focus();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      width={width}
      headerExtra={badges}
      footer={footer}
      dialogClassName={dialogClassName}
    >
      <div>
        <div
          role="tablist"
          aria-label={tabsLabel}
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "6px",
            paddingBottom: "10px",
            marginBottom: "12px",
            borderBottom: `1px solid ${C.border}`,
          }}
        >
          {tabs.map((tab, index) => {
            const selected = effectiveTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(node) => {
                  tabRefs.current[tab.id] = node;
                }}
                id={`${baseId}-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${baseId}-panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                className={`ga-tab ${selected ? "active" : ""}`}
                onClick={() => selectTab(tab.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                style={{ maxWidth: "100%" }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id={`${baseId}-panel-overview`}
          aria-labelledby={`${baseId}-tab-overview`}
          hidden={effectiveTab !== "overview"}
        >
          {overview}
        </div>

        {registrations != null && (
          <div
            role="tabpanel"
            id={`${baseId}-panel-registrations`}
            aria-labelledby={`${baseId}-tab-registrations`}
            hidden={effectiveTab !== "registrations"}
          >
            {visitedTabs.includes("registrations") ? registrations : null}
          </div>
        )}

        {comments != null && (
          <div
            role="tabpanel"
            id={`${baseId}-panel-comments`}
            aria-labelledby={`${baseId}-tab-comments`}
            hidden={effectiveTab !== "comments"}
          >
            {visitedTabs.includes("comments") ? comments : null}
          </div>
        )}
      </div>
    </Modal>
  );
}
