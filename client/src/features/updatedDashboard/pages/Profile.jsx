import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  UserCircle,
  Mail,
  Phone,
  MapPin,
  BadgeCheck,
  Star,
  Pencil,
  Share2,
  ExternalLink,
  Briefcase,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import { useProfile } from "../../../contexts/ProfileContext";
import { useT } from "../../../i18n";
import {
  getProviderProfile,
  updateProviderProfile,
} from "../../../api/providerPortalApi";
import { getAllServices } from "../../../api/serviceProviderApis";
import {
  PageHeader,
  Card,
  CardHeader,
  Badge,
  Button,
  Input,
  Textarea,
  Field,
  Tabs,
  Loading,
  ErrorBox,
  Modal,
  useSnack,
  errorText,
  C,
} from "../ui";

const serviceStatusKey = (status) =>
  ({
    approved: "provider.status.approved",
    pending: "provider.status.underReview",
    rejected: "provider.status.rejected",
    draft: "provider.status.draft",
    archived: "provider.status.archived",
  })[status] || status;

export default function Profile() {
  const t = useT();
  const { profile, fetchProfile } = useProfile();
  const { snack, showSnack } = useSnack();
  const [provider, setProvider] = useState(null);
  const [services, setServices] = useState([]);
  const [tab, setTab] = useState("general");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    about: "",
    phoneNumber: "",
    email: "",
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const load = useCallback(async () => {
    if (!profile?.relatedId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const [providerData, serviceData] = await Promise.all([
        getProviderProfile(profile.relatedId),
        getAllServices({ limit: 100, page: 1 }),
      ]);
      setProvider(providerData);
      setServices(serviceData.data || []);
      setForm({
        name: providerData.name || "",
        about: providerData.about || "",
        phoneNumber: providerData.phoneNumber || "",
        email: providerData.email || "",
      });
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [profile?.relatedId, t]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    if (!form.name.trim()) {
      setFormError(t("provider.profile.nameRequired"));
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      await updateProviderProfile(form);
      setEditOpen(false);
      showSnack(t("provider.profile.updated"));
      await Promise.all([load(), fetchProfile()]);
    } catch (err) {
      setFormError(errorText(err, t));
    } finally {
      setSaving(false);
    }
  };

  const share = async () => {
    if (!profile?.relatedId) {
      showSnack(t("provider.profile.linkUnavailable"), "error");
      return;
    }
    const url = `${window.location.origin}/service-provider/${profile?.relatedId}`;
    try {
      await navigator.clipboard.writeText(url);
      showSnack(t("provider.profile.linkCopied"));
    } catch {
      showSnack(t("provider.profile.copyFailed"), "error");
    }
  };

  if (loading) return <Loading label={t("provider.profile.loading")} />;

  const initials = (provider?.name || "GA")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const activeServices = services.filter(
    (service) => service.status === "approved" && !service.isPaused,
  );

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {snack}
      <PageHeader
        title={t("provider.profile.title")}
        subtitle={t("provider.profile.subtitle")}
        actions={
          <>
            <Button variant="secondary" icon={RefreshCw} onClick={load}>
              {t("provider.common.refresh")}
            </Button>
            <Button variant="secondary" icon={Share2} onClick={share}>
              {t("provider.profile.share")}
            </Button>
            <Button icon={Pencil} onClick={() => setEditOpen(true)}>
              {t("provider.profile.edit")}
            </Button>
          </>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      <Card style={{ overflow: "hidden", marginBottom: "14px" }}>
        <div
          style={{
            height: "92px",
            background:
              "linear-gradient(120deg, rgb(var(--ink-900) / 0.16), rgb(var(--ink-400) / 0.22))",
          }}
        />
        <div
          style={{
            padding: "0 18px 16px",
            display: "flex",
            gap: "14px",
            alignItems: "flex-end",
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              width: "74px",
              height: "74px",
              borderRadius: "14px",
              background: provider?.image
                ? `url(${provider.image}) center/cover`
                : C.blue,
              color: "rgb(var(--paper))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "24px",
              fontWeight: 700,
              border: "4px solid rgb(var(--paper))",
              marginTop: "-30px",
              flexShrink: 0,
            }}
          >
            {!provider?.image && initials}
          </div>
          <div style={{ flex: 1, minWidth: "200px", paddingBottom: "2px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "7px",
                flexWrap: "wrap",
              }}
            >
              <span
                style={{ fontSize: "18px", fontWeight: 700, color: C.text }}
              >
                {provider?.name || t("provider.profile.yourBusiness")}
              </span>
              {provider?.isVerified && (
                <Badge tone="green">
                  <BadgeCheck size={11} /> {t("home.verified")}
                </Badge>
              )}
              <Badge tone="blue">
                {provider?.type === "company"
                  ? t("provider.profile.registeredCompany")
                  : t("provider.profile.freelancer")}
              </Badge>
            </div>
            <div
              style={{
                display: "flex",
                gap: "12px",
                flexWrap: "wrap",
                marginTop: "5px",
                fontSize: "11.5px",
                color: C.muted,
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <Mail size={12} /> {profile?.email || provider?.email}
                {profile?.isVerified
                  ? ""
                  : t("provider.profile.notVerifiedSuffix")}
              </span>
              {provider?.phoneNumber && (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Phone size={12} /> {provider.phoneNumber}
                </span>
              )}
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <Star size={12} color="rgb(var(--c-amber-600))" />
                {provider?.rating ? Number(provider.rating).toFixed(1) : "—"} (
                {t("provider.profile.reviews", {
                  count: provider?.totalReviews || 0,
                })}
                )
              </span>
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px", paddingBottom: "2px" }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "18px", fontWeight: 700 }}>
                {activeServices.length}
              </div>
              <div style={{ fontSize: "10.5px", color: C.muted }}>
                {t("provider.profile.liveServices")}
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Tabs
        items={[
          { value: "general", label: t("provider.profile.tabGeneral") },
          {
            value: "services",
            label: t("home.services"),
            count: services.length,
          },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "general" ? (
        <div
          className="ga-grid-2"
          style={{
            display: "grid",
            gridTemplateColumns: "1.4fr 1fr",
            gap: "12px",
          }}
        >
          <Card>
            <CardHeader
              title={t("provider.profile.aboutTitle")}
              subtitle={t("provider.profile.aboutHint")}
            />
            <div
              style={{
                padding: "14px 16px",
                display: "grid",
                gap: "12px",
                fontSize: "12.5px",
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: "10px",
                    fontWeight: 700,
                    color: C.muted,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    marginBottom: "3px",
                  }}
                >
                  {t("provider.profile.bio")}
                </div>
                <div style={{ lineHeight: 1.6, color: C.text }}>
                  {provider?.about || t("provider.profile.bioPlaceholder")}
                </div>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "10px",
                }}
              >
                <InfoRow
                  label={t("provider.profile.providerType")}
                  value={
                    provider?.type === "company"
                      ? t("provider.profile.registeredCompany")
                      : t("provider.profile.freelancer")
                  }
                />
                <InfoRow
                  label={t("common.email")}
                  value={provider?.email || profile?.email}
                />
                <InfoRow
                  label={t("provider.profile.phone")}
                  value={
                    provider?.phoneNumber || t("provider.common.notProvided")
                  }
                />
                <InfoRow
                  label={t("home.verification")}
                  value={
                    provider?.isVerified
                      ? t("home.verified")
                      : t("provider.profile.notVerified")
                  }
                />
              </div>
            </div>
          </Card>

          <div style={{ display: "grid", gap: "12px" }}>
            <Card>
              <CardHeader title={t("provider.profile.completeness")} />
              <div
                style={{ padding: "13px 16px", display: "grid", gap: "9px" }}
              >
                <ProgressRow
                  label={t("provider.profile.photo")}
                  done={Boolean(provider?.image)}
                />
                <ProgressRow
                  label={t("provider.profile.bioLabel")}
                  done={Boolean(provider?.about)}
                />
                <ProgressRow
                  label={t("provider.profile.emailVerified")}
                  done={Boolean(profile?.isVerified)}
                />
                <ProgressRow
                  label={t("provider.profile.identityVerified")}
                  done={Boolean(provider?.isVerified)}
                />
                <ProgressRow
                  label={t("provider.profile.oneLiveService")}
                  done={activeServices.length > 0}
                />
              </div>
            </Card>
            <Card>
              <CardHeader title={t("provider.profile.trustTitle")} />
              <div
                style={{
                  padding: "13px 16px",
                  display: "grid",
                  gap: "8px",
                  fontSize: "12px",
                  color: C.muted,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    gap: "7px",
                    alignItems: "flex-start",
                  }}
                >
                  <ShieldCheck
                    size={14}
                    color={C.green}
                    style={{ marginTop: "1px" }}
                  />
                  {t("provider.profile.trustEscrow")}
                </div>
                <div
                  style={{
                    display: "flex",
                    gap: "7px",
                    alignItems: "flex-start",
                  }}
                >
                  <MapPin
                    size={14}
                    color={C.blue}
                    style={{ marginTop: "1px" }}
                  />
                  {t("provider.profile.trustContact")}
                </div>
              </div>
            </Card>
          </div>
        </div>
      ) : (
        <Card>
          <CardHeader
            title={t("provider.profile.servicesTitle")}
            subtitle={t("provider.profile.servicesHint")}
          />
          {services.length === 0 ? (
            <div
              style={{
                padding: "28px",
                textAlign: "center",
                fontSize: "12.5px",
                color: C.muted,
              }}
            >
              {t("provider.profile.noServices")}{" "}
              <Link
                to="/dashboard/services/new"
                style={{ color: C.blue }}
              >
                {t("provider.profile.createFirst")} →
              </Link>
            </div>
          ) : (
            <div>
              {services.map((service) => (
                <div
                  key={service.id}
                  className="ga-row"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "11px 16px",
                    borderBottom: `1px solid rgb(var(--ink-900) / 0.06)`,
                  }}
                >
                  <div
                    style={{
                      width: "30px",
                      height: "30px",
                      borderRadius: "8px",
                      background: C.soft,
                      color: C.blue,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Briefcase size={14} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: "12.5px", fontWeight: 600 }}>
                      {service.title}
                    </div>
                    <div style={{ fontSize: "10.5px", color: C.muted }}>
                      {service.type === "timeline"
                        ? t("provider.type.course")
                        : t("provider.type.oneTimeShort")}{" "}
                      · {t(serviceStatusKey(service.status))}
                    </div>
                  </div>
                  <Badge
                    tone={
                      service.status === "approved"
                        ? "green"
                        : service.status === "pending"
                          ? "warn"
                          : "gray"
                    }
                  >
                    {t(serviceStatusKey(service.status))}
                  </Badge>
                  <Link to={`/dashboard/services/${service.id}`}>
                    <Button
                      variant="ghost"
                      icon={ExternalLink}
                      style={{ padding: "5px 8px", fontSize: "11px" }}
                    >
                      {t("provider.common.view")}
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={t("provider.profile.edit")}
        subtitle={t("provider.profile.editHint")}
        width={520}
      >
        <ErrorBox>{formError}</ErrorBox>
        <div style={{ display: "grid", gap: "11px" }}>
          <Field label={t("provider.profile.displayName")} required>
            <Input
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              maxLength={200}
            />
          </Field>
          <Field
            label={t("provider.profile.bioLabel")}
            hint={t("provider.profile.bioHint")}
          >
            <Textarea
              value={form.about}
              onChange={(event) =>
                setForm({ ...form, about: event.target.value })
              }
              maxLength={600}
              rows={4}
            />
          </Field>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "10px",
            }}
          >
            <Field label={t("common.email")}>
              <Input
                type="email"
                value={form.email}
                onChange={(event) =>
                  setForm({ ...form, email: event.target.value })
                }
              />
            </Field>
            <Field label={t("provider.profile.phone")}>
              <Input
                value={form.phoneNumber}
                onChange={(event) =>
                  setForm({ ...form, phoneNumber: event.target.value })
                }
              />
            </Field>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "8px",
            marginTop: "16px",
          }}
        >
          <Button variant="secondary" onClick={() => setEditOpen(false)}>
            {t("common.cancel")}
          </Button>
          <Button loading={saving} onClick={save}>
            {t("common.save")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div>
      <div
        style={{
          fontSize: "10px",
          fontWeight: 700,
          color: C.muted,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: "12.5px",
          marginTop: "2px",
          wordBreak: "break-word",
        }}
      >
        {value || "—"}
      </div>
    </div>
  );
}

function ProgressRow({ label, done }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "8px",
        fontSize: "12px",
      }}
    >
      <span
        style={{
          width: "16px",
          height: "16px",
          borderRadius: "50%",
          background: done ? "rgb(var(--c-emerald-600) / 0.12)" : "rgb(var(--ink-400) / 0.12)",
          color: done ? C.green : C.muted,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "9px",
          fontWeight: 700,
          flexShrink: 0,
        }}
      >
        {done ? "✓" : "—"}
      </span>
      <span style={{ color: done ? C.text : C.muted }}>{label}</span>
    </div>
  );
}
