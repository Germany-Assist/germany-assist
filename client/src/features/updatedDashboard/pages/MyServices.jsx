import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Outlet, useMatch } from "react-router-dom";
import {
  Briefcase,
  Plus,
  Search,
  RefreshCw,
  PauseCircle,
  PlayCircle,
  Send,
  ExternalLink,
  Star,
  Pencil,
  Archive,
} from "lucide-react";
import {
  getAllServices,
  pauseResumeService,
  requestApproval as requestServiceApproval,
} from "../../../api/serviceProviderApis";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Input,
  Tabs,
  StatCard,
  EmptyState,
  Loading,
  ErrorBox,
  Modal,
  money,
  useSnack,
  errorText,
  C,
} from "../ui";

const TABS = [
  { value: "all", label: "All" },
  { value: "approved", label: "Online" },
  { value: "paused", label: "Offline" },
  { value: "draft", label: "Draft" },
  { value: "pending", label: "Under review" },
  { value: "rejected", label: "Rejected" },
  { value: "archived", label: "Archived" },
];

function serviceStatus(service) {
  if (service.isPaused) return { label: "Offline", tone: "warn" };
  switch (service.status) {
    case "approved":
      return { label: "Online", tone: "green" };
    case "pending":
      return { label: "Under review", tone: "warn" };
    case "rejected":
      return { label: "Rejected", tone: "red" };
    case "draft":
      return { label: "Draft", tone: "gray" };
    case "archived":
      return { label: "Archived", tone: "gray" };
    default:
      return { label: service.status, tone: "gray" };
  }
}

function priceOf(service) {
  const variants = Array.isArray(service.variants)
    ? service.variants
    : service.variants?.variants || [];
  const timelines = Array.isArray(service.timelines)
    ? service.timelines
    : service.timelines?.timelines || [];
  const prices = [
    ...variants.map((variant) => Number(variant.price)),
    ...timelines.map((timeline) => Number(timeline.price)),
  ].filter((price) => Number.isFinite(price));
  if (prices.length === 0) return null;
  return Math.min(...prices);
}

export default function MyServices() {
  const { snack, showSnack } = useSnack();
  const newMatch = useMatch("/updated-dashboard/services/new");
  const editMatch = useMatch("/updated-dashboard/services/:serviceId/edit");
  const isChildRoute = Boolean(newMatch || editMatch);
  const [services, setServices] = useState([]);
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [archiving, setArchiving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAllServices({ page: 1, limit: 100 });
      setServices(data.data || []);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isChildRoute) return;
    load();
  }, [load, isChildRoute]);

  const counts = useMemo(
    () => ({
      all: services.length,
      approved: services.filter((s) => s.status === "approved" && !s.isPaused).length,
      paused: services.filter((s) => s.isPaused).length,
      draft: services.filter((s) => s.status === "draft").length,
      pending: services.filter((s) => s.status === "pending").length,
      rejected: services.filter((s) => s.status === "rejected").length,
      archived: services.filter((s) => s.status === "archived").length,
    }),
    [services],
  );

  const filtered = useMemo(() => {
    let rows = services;
    if (tab === "approved") rows = rows.filter((s) => s.status === "approved" && !s.isPaused);
    else if (tab === "paused") rows = rows.filter((s) => s.isPaused);
    else if (tab !== "all") rows = rows.filter((s) => s.status === tab);
    if (search.trim()) {
      const needle = search.trim().toLowerCase();
      rows = rows.filter((s) =>
        `${s.title} ${s.description || ""}`.toLowerCase().includes(needle),
      );
    }
    return rows;
  }, [services, tab, search]);

  const togglePause = async (service) => {
    setBusyId(service.id);
    try {
      await pauseResumeService(
        service.id,
        service.isPaused ? "resume" : "pause",
      );
      setServices((rows) =>
        rows.map((row) =>
          row.id === service.id ? { ...row, isPaused: !row.isPaused } : row,
        ),
      );
      showSnack(service.isPaused ? "Service is live again." : "Service paused.");
    } catch (err) {
      showSnack(errorText(err), "error");
    } finally {
      setBusyId(null);
    }
  };

  const submitForReview = async (service) => {
    setBusyId(service.id);
    try {
      await requestServiceApproval(service.id);
      setServices((rows) =>
        rows.map((row) =>
          row.id === service.id ? { ...row, status: "pending" } : row,
        ),
      );
      showSnack("Listing submitted for review.");
    } catch (err) {
      showSnack(errorText(err), "error");
    } finally {
      setBusyId(null);
    }
  };

  const archive = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      await pauseResumeService(archiveTarget.id, "pause");
      setServices((rows) =>
        rows.map((row) =>
          row.id === archiveTarget.id ? { ...row, isPaused: true } : row,
        ),
      );
      showSnack("Listing archived (paused and hidden from clients). Resume it from Offline.");
      setArchiveTarget(null);
    } catch (err) {
      showSnack(errorText(err), "error");
    } finally {
      setArchiving(false);
    }
  };

  if (isChildRoute) return <Outlet />;

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {snack}
      <PageHeader
        title="My Services"
        subtitle="Your storefront on Germany Assist. Keep listings polished and up to date."
        actions={
          <>
            <Button variant="secondary" icon={RefreshCw} onClick={load}>
              Refresh
            </Button>
            <Link to="/updated-dashboard/services/new">
              <Button icon={Plus}>Add Service</Button>
            </Link>
          </>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      <div
        className="ga-grid-4"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: "10px",
          marginBottom: "16px",
        }}
      >
        <StatCard label="Total listings" value={counts.all} hint="All statuses" icon={Briefcase} />
        <StatCard label="Online" value={counts.approved} hint="Live & visible" tone={C.green} />
        <StatCard label="Under review" value={counts.pending} hint="Being checked" tone={C.warn} />
        <StatCard label="Drafts" value={counts.draft} hint="Not submitted" tone={C.muted} />
      </div>

      <Tabs
        items={TABS.map((item) => ({ ...item, count: counts[item.value] }))}
        value={tab}
        onChange={setTab}
      />

      <Card>
        <CardHeader
          title="Manage listings"
          subtitle={`${filtered.length} shown of ${services.length}`}
          actions={
            <div style={{ position: "relative", minWidth: "220px" }}>
              <Search
                size={13}
                color={C.muted}
                style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)" }}
              />
              <Input
                placeholder="Search your services…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                style={{ paddingLeft: "29px" }}
              />
            </div>
          }
        />

        {loading ? (
          <Loading label="Loading your services…" />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No services in this view"
            text="Create your first listing to start receiving orders."
            action={
              <Link to="/updated-dashboard/services/new">
                <Button icon={Plus}>Add Service</Button>
              </Link>
            }
          />
        ) : (
          <div style={{ overflowX: "auto" }} className="ga-scroll">
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
              <thead>
                <tr style={{ color: C.muted, textAlign: "left" }}>
                  {["Service", "Type", "Price", "Rating", "Status", "Action"].map((header) => (
                    <th
                      key={header}
                      style={{
                        padding: "9px 14px",
                        fontSize: "10px",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                        borderBottom: `1px solid ${C.border}`,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((service) => {
                  const st = serviceStatus(service);
                  const price = priceOf(service);
                  return (
                    <tr key={service.id} className="ga-row">
                      <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "9px" }}>
                          <div
                            style={{
                              width: "38px",
                              height: "30px",
                              borderRadius: "7px",
                              background: service.image ? `url(${service.image}) center/cover` : C.soft,
                              flexShrink: 0,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: C.blue,
                            }}
                          >
                            {!service.image && <Briefcase size={14} />}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 600 }}>{service.title}</div>
                            <div
                              style={{
                                fontSize: "10.5px",
                                color: C.muted,
                                maxWidth: "300px",
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {service.description}
                            </div>
                            {service.status === "rejected" && service.rejectionReason && (
                              <div style={{ fontSize: "10.5px", color: C.red, marginTop: "2px" }}>
                                {service.rejectionReason}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                        {service.type === "timeline" ? "Course" : "One-time"}
                      </td>
                      <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)`, fontWeight: 700 }}>
                        {price === null ? "—" : money(price)}
                      </td>
                      <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                          <Star size={12} color="#D97706" />
                          {service.rating ? Number(service.rating).toFixed(1) : "—"}
                          <span style={{ color: C.muted, fontSize: "10.5px" }}>
                            ({service.totalReviews || 0})
                          </span>
                        </span>
                      </td>
                      <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                        <Badge tone={st.tone}>{st.label}</Badge>
                      </td>
                      <td style={{ padding: "11px 14px", borderBottom: `1px solid rgba(2,76,238,0.06)` }}>
                        <div style={{ display: "flex", gap: "5px", flexWrap: "wrap" }}>
                          <Link to={`/provider/service/${service.id}`}>
                            <Button
                              variant="secondary"
                              icon={ExternalLink}
                              style={{ padding: "5px 9px", fontSize: "11px" }}
                            >
                              View
                            </Button>
                          </Link>
                          {(service.status === "draft" || service.status === "rejected") && (
                            <Link to={`/updated-dashboard/services/${service.id}/edit`}>
                              <Button
                                variant="secondary"
                                icon={Pencil}
                                style={{ padding: "5px 9px", fontSize: "11px" }}
                              >
                                Edit
                              </Button>
                            </Link>
                          )}
                          {(service.status === "draft" || service.status === "rejected") && (
                            <Button
                              variant="primary"
                              icon={Send}
                              loading={busyId === service.id}
                              onClick={() => submitForReview(service)}
                              style={{ padding: "5px 9px", fontSize: "11px" }}
                            >
                              Submit
                            </Button>
                          )}
                          {service.status === "approved" && (
                            <Button
                              variant="ghost"
                              icon={service.isPaused ? PlayCircle : PauseCircle}
                              loading={busyId === service.id}
                              onClick={() => togglePause(service)}
                              style={{ padding: "5px 9px", fontSize: "11px" }}
                            >
                              {service.isPaused ? "Resume" : "Pause"}
                            </Button>
                          )}
                          {service.status === "approved" && (
                            <Button
                              variant="ghost"
                              icon={Archive}
                              aria-label={`Archive ${service.title}`}
                              onClick={() => setArchiveTarget(service)}
                              style={{ padding: "5px 9px", fontSize: "11px" }}
                            >
                              Archive
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        title="Archive this listing?"
        subtitle="Archiving hides the listing from clients and pauses new orders. You can restore it from the Offline tab."
        width={440}
      >
        <div style={{ fontSize: "12.5px", color: C.muted, lineHeight: 1.6 }}>
          <strong style={{ color: C.text }}>{archiveTarget?.title}</strong> will be paused.
          Existing orders and conversations are not affected.
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "18px", flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={() => setArchiveTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" icon={Archive} loading={archiving} onClick={archive}>
            Archive listing
          </Button>
        </div>
      </Modal>
    </div>
  );
}
