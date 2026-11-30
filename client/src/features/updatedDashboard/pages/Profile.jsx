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

export default function Profile() {
  const { profile, fetchProfile } = useProfile();
  const { snack, showSnack } = useSnack();
  const [provider, setProvider] = useState(null);
  const [services, setServices] = useState([]);
  const [tab, setTab] = useState("general");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState({ name: "", about: "", phoneNumber: "", email: "" });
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
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, [profile?.relatedId]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    if (!form.name.trim()) {
      setFormError("Your display name is required.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      await updateProviderProfile(form);
      setEditOpen(false);
      showSnack("Profile updated.");
      await Promise.all([load(), fetchProfile()]);
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const share = async () => {
    if (!profile?.relatedId) {
      showSnack("Your public profile link is not available yet.", "error");
      return;
    }
    const url = `${window.location.origin}/service-provider/${profile?.relatedId}`;
    try {
      await navigator.clipboard.writeText(url);
      showSnack("Profile link copied.");
    } catch {
      showSnack("Could not copy the link.", "error");
    }
  };

  if (loading) return <Loading label="Loading your profile…" />;

  const initials = (provider?.name || "GA")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const activeServices = services.filter((service) => service.status === "approved" && !service.isPaused);

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {snack}
      <PageHeader
        title="My Profile"
        subtitle="This is what clients see before they order. A complete profile builds trust."
        actions={
          <>
            <Button variant="secondary" icon={RefreshCw} onClick={load}>
              Refresh
            </Button>
            <Button variant="secondary" icon={Share2} onClick={share}>
              Share profile
            </Button>
            <Button icon={Pencil} onClick={() => setEditOpen(true)}>
              Edit profile
            </Button>
          </>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      <Card style={{ overflow: "hidden", marginBottom: "14px" }}>
        <div
          style={{
            height: "92px",
            background: "linear-gradient(120deg, rgba(2,76,238,0.16), rgba(73,183,223,0.22))",
          }}
        />
        <div style={{ padding: "0 18px 16px", display: "flex", gap: "14px", alignItems: "flex-end", flexWrap: "wrap" }}>
          <div
            style={{
              width: "74px",
              height: "74px",
              borderRadius: "14px",
              background: provider?.image ? `url(${provider.image}) center/cover` : C.blue,
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "24px",
              fontWeight: 700,
              border: "4px solid #fff",
              marginTop: "-30px",
              flexShrink: 0,
            }}
          >
            {!provider?.image && initials}
          </div>
          <div style={{ flex: 1, minWidth: "200px", paddingBottom: "2px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "7px", flexWrap: "wrap" }}>
              <span style={{ fontSize: "18px", fontWeight: 700, color: C.text }}>
                {provider?.name || "Your business"}
              </span>
              {provider?.isVerified && (
                <Badge tone="green">
                  <BadgeCheck size={11} /> Verified
                </Badge>
              )}
              <Badge tone="blue">
                {provider?.type === "company" ? "Registered company" : "Freelancer"}
              </Badge>
            </div>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "5px", fontSize: "11.5px", color: C.muted }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                <Mail size={12} /> {profile?.email || provider?.email}
                {profile?.isVerified ? "" : " · not verified"}
              </span>
              {provider?.phoneNumber && (
                <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <Phone size={12} /> {provider.phoneNumber}
                </span>
              )}
              <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                <Star size={12} color="#D97706" />
                {provider?.rating ? Number(provider.rating).toFixed(1) : "—"} ({provider?.totalReviews || 0} reviews)
              </span>
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px", paddingBottom: "2px" }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "18px", fontWeight: 700 }}>{activeServices.length}</div>
              <div style={{ fontSize: "10.5px", color: C.muted }}>Live services</div>
            </div>
          </div>
        </div>
      </Card>

      <Tabs
        items={[
          { value: "general", label: "General" },
          { value: "services", label: "Services", count: services.length },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "general" ? (
        <div className="ga-grid-2" style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "12px" }}>
          <Card>
            <CardHeader title="About you" subtitle="Shown publicly on your profile and listings" />
            <div style={{ padding: "14px 16px", display: "grid", gap: "12px", fontSize: "12.5px" }}>
              <div>
                <div style={{ fontSize: "10px", fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "3px" }}>
                  Bio
                </div>
                <div style={{ lineHeight: 1.6, color: C.text }}>
                  {provider?.about || "Add a short bio so clients understand your expertise and what makes you different."}
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <InfoRow label="Provider type" value={provider?.type === "company" ? "Registered company" : "Freelancer"} />
                <InfoRow label="Email" value={provider?.email || profile?.email} />
                <InfoRow label="Phone" value={provider?.phoneNumber || "Not provided"} />
                <InfoRow label="Verification" value={provider?.isVerified ? "Verified" : "Not verified"} />
              </div>
            </div>
          </Card>

          <div style={{ display: "grid", gap: "12px" }}>
            <Card>
              <CardHeader title="Profile completeness" />
              <div style={{ padding: "13px 16px", display: "grid", gap: "9px" }}>
                <ProgressRow label="Photo" done={Boolean(provider?.image)} />
                <ProgressRow label="Bio" done={Boolean(provider?.about)} />
                <ProgressRow label="Email verified" done={Boolean(profile?.isVerified)} />
                <ProgressRow label="Identity verified" done={Boolean(provider?.isVerified)} />
                <ProgressRow label="At least one live service" done={activeServices.length > 0} />
              </div>
            </Card>
            <Card>
              <CardHeader title="Trust & safety" />
              <div style={{ padding: "13px 16px", display: "grid", gap: "8px", fontSize: "12px", color: C.muted }}>
                <div style={{ display: "flex", gap: "7px", alignItems: "flex-start" }}>
                  <ShieldCheck size={14} color={C.green} style={{ marginTop: "1px" }} />
                  Escrow-protected payments and a 14-day client review window on every order.
                </div>
                <div style={{ display: "flex", gap: "7px", alignItems: "flex-start" }}>
                  <MapPin size={14} color={C.blue} style={{ marginTop: "1px" }} />
                  Keep your contact details up to date so clients reach the right person.
                </div>
              </div>
            </Card>
          </div>
        </div>
      ) : (
        <Card>
          <CardHeader title="Your services" subtitle="Public listings on your profile" />
          {services.length === 0 ? (
            <div style={{ padding: "28px", textAlign: "center", fontSize: "12.5px", color: C.muted }}>
              No services yet. <Link to="/updated-dashboard/services/new" style={{ color: C.blue }}>Create your first listing →</Link>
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
                    borderBottom: `1px solid rgba(2,76,238,0.06)`,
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
                    <div style={{ fontSize: "12.5px", fontWeight: 600 }}>{service.title}</div>
                    <div style={{ fontSize: "10.5px", color: C.muted }}>
                      {service.type === "timeline" ? "Course" : "One-time"} · {service.status}
                    </div>
                  </div>
                  <Badge tone={service.status === "approved" ? "green" : service.status === "pending" ? "warn" : "gray"}>
                    {service.status}
                  </Badge>
                  <Link to={`/provider/service/${service.id}`}>
                    <Button variant="ghost" icon={ExternalLink} style={{ padding: "5px 8px", fontSize: "11px" }}>
                      View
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
        title="Edit profile"
        subtitle="Changes are visible to clients immediately."
        width={520}
      >
        <ErrorBox>{formError}</ErrorBox>
        <div style={{ display: "grid", gap: "11px" }}>
          <Field label="Display name" required>
            <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} maxLength={200} />
          </Field>
          <Field label="Bio" hint="2–3 sentences about your expertise, background and why clients should choose you.">
            <Textarea
              value={form.about}
              onChange={(event) => setForm({ ...form, about: event.target.value })}
              maxLength={600}
              rows={4}
            />
          </Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <Field label="Email">
              <Input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
            </Field>
            <Field label="Phone">
              <Input value={form.phoneNumber} onChange={(event) => setForm({ ...form, phoneNumber: event.target.value })} />
            </Field>
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "16px" }}>
          <Button variant="secondary" onClick={() => setEditOpen(false)}>
            Cancel
          </Button>
          <Button loading={saving} onClick={save}>
            Save changes
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div>
      <div style={{ fontSize: "10px", fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.06em" }}>
        {label}
      </div>
      <div style={{ fontSize: "12.5px", marginTop: "2px", wordBreak: "break-word" }}>{value || "—"}</div>
    </div>
  );
}

function ProgressRow({ label, done }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px" }}>
      <span
        style={{
          width: "16px",
          height: "16px",
          borderRadius: "50%",
          background: done ? "rgba(5,150,105,0.12)" : "rgba(107,114,128,0.12)",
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
