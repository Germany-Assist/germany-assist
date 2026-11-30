import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Circle,
  Rocket,
  UserCircle,
  Briefcase,
  ShoppingBag,
  Wallet,
  ShieldCheck,
  MessageSquare,
  Settings,
  Mail,
  ArrowRight,
} from "lucide-react";
import { PageHeader, Card, CardHeader, Badge, Button, C } from "../ui";

const QUICK_START = [
  { title: "Complete your profile", text: "Add your photo, bio, contact information and expertise.", to: "/updated-dashboard/profile", key: "profile" },
  { title: "Get verified", text: "Submit your ID and professional credentials for review.", to: "/updated-dashboard/verification", key: "verification" },
  { title: "Add a service", text: "Create your first listing with pricing and delivery details.", to: "/updated-dashboard/services/new", key: "services" },
  { title: "Set up payouts", text: "Add your bank details to receive withdrawals.", to: "/updated-dashboard/settings", key: "payout" },
];

const CHAPTERS = [
  {
    id: "getting-started",
    icon: Rocket,
    title: "Getting started",
    subtitle: "The four steps to go live",
    steps: [
      ["Complete your profile", "Add a professional photo, a 100–250 word bio, your languages and the cities you serve. Profiles with photos convert significantly better."],
      ["Get verified", "Upload a government ID and the credentials for each category you operate in. Verification unlocks the Verified badge and higher visibility."],
      ["Add your first service", "Choose the most specific category, write a clear scope and set a realistic delivery deadline. You can have up to 20 active listings."],
      ["Set up payouts", "Add your bank details in Settings → Payment & Billing. Minimum withdrawal is €50 and transfers take 1–3 business days."],
    ],
    link: { label: "Go to Dashboard", to: "/updated-dashboard" },
  },
  {
    id: "profile",
    icon: UserCircle,
    title: "Profile setup",
    subtitle: "Photo, bio, skills, languages & contact details",
    steps: [
      ["Upload a professional photo", "Use a clear, square headshot of at least 400×400px. A professional photo increases client trust."],
      ["Write a compelling bio", "Describe your experience, specialties and what makes you unique in 100–250 words. Mention specific cities and years of experience in Germany."],
      ["Keep contact details current", "Clients use your email and phone to coordinate orders. Update them in My Profile → Edit profile."],
    ],
    link: { label: "Open Profile", to: "/updated-dashboard/profile" },
  },
  {
    id: "services",
    icon: Briefcase,
    title: "Managing services",
    subtitle: "Category, pricing, description & delivery",
    steps: [
      ["Choose the right category", "Select the most specific category. Correct categorization improves visibility in client searches."],
      ["Set fair pricing", "Use tiered variants (Basic / Standard / Premium) for one-time services, or timeline levels for courses."],
      ["Request publish", "Drafts and rejected listings can be submitted for review. Once approved they become visible in the marketplace."],
      ["Pause when busy", "Temporarily hide a listing without losing its reviews or order history. Resume at any time."],
    ],
    link: { label: "Open My Services", to: "/updated-dashboard/services" },
  },
  {
    id: "orders",
    icon: ShoppingBag,
    title: "Orders & delivery",
    subtitle: "From placement to payment release",
    steps: [
      ["Accept quickly", "New orders should be reviewed promptly — repeated delays affect your ranking."],
      ["Deliver before the deadline", "Submit the delivery from the Orders page once all files and notes are in the order chat."],
      ["14-day review window", "The client has 14 days to approve or dispute. If there is no action, payment releases automatically."],
      ["Keep communication on-platform", "All messages are recorded, which protects you during a dispute."],
    ],
    link: { label: "Open Orders", to: "/updated-dashboard/orders" },
  },
  {
    id: "finance",
    icon: Wallet,
    title: "Finance & payouts",
    subtitle: "Wallet, escrow and withdrawals",
    steps: [
      ["Understand escrow", "Client payments are held securely until you deliver and the review window closes."],
      ["Withdraw your balance", "Request a withdrawal from Finance. Minimum €50, no processing fee."],
      ["Track every transaction", "Gross and net amounts, payout references and receipts are kept for your tax records."],
    ],
    link: { label: "Open Finance", to: "/updated-dashboard/finance" },
  },
  {
    id: "verification",
    icon: ShieldCheck,
    title: "Verification & badges",
    subtitle: "Identity, credentials and category access",
    steps: [
      ["Identity verification", "Upload a valid passport or national ID (PDF, JPG or PNG, max 5MB)."],
      ["Category credentials", "German Language teachers can earn Certified Teacher or Examiner badges. Translators can apply for the Sworn Translator badge."],
      ["Keep documents valid", "Expired documents pause visibility until re-uploaded. Watch the Verification Centre alerts."],
    ],
    link: { label: "Open Verification Centre", to: "/updated-dashboard/verification" },
  },
  {
    id: "messages",
    icon: MessageSquare,
    title: "Messages",
    subtitle: "Client communication and response rate",
    steps: [
      ["Reply within 24h", "A high response rate boosts visibility in search results."],
      ["Send a welcome message", "Set expectations as soon as you accept an order."],
      ["Share files in the thread", "Keep documents, checklists and notes in one place."],
    ],
    link: { label: "Open Messages", to: "/updated-dashboard/messages" },
  },
  {
    id: "settings",
    icon: Settings,
    title: "Account settings",
    subtitle: "Security, notifications and region",
    steps: [
      ["Enable two-factor authentication", "Protect your earnings and personal data with an authenticator app or SMS."],
      ["Tune notifications", "Choose which order, dispute and payout alerts reach your inbox."],
      ["Set your timezone", "Deadlines and session times are displayed in your local timezone."],
    ],
    link: { label: "Open Settings", to: "/updated-dashboard/settings" },
  },
];

export default function Guide() {
  const [open, setOpen] = useState("getting-started");

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      <PageHeader
        title="Guide & Tutorials"
        subtitle="Everything you need to set up, manage and grow your services on Germany Assist."
      />

      <Card style={{ marginBottom: "14px", background: "linear-gradient(120deg, rgba(2,76,238,0.06), rgba(73,183,223,0.08))" }}>
        <div style={{ padding: "18px 20px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <BookOpen size={18} color={C.blue} />
            <span style={{ fontSize: "16px", fontWeight: 700 }}>Welcome to the Provider Guide</span>
          </div>
          <div style={{ fontSize: "12.5px", color: C.muted, maxWidth: "700px", lineHeight: 1.6 }}>
            Follow the steps below to get started. Each chapter takes a few minutes and links
            directly to the page where you can take action.
          </div>
          <div style={{ display: "flex", gap: "18px", marginTop: "14px", flexWrap: "wrap" }}>
            {[
              ["8", "Chapters"],
              ["34", "Steps"],
              ["~20min", "Read time"],
            ].map(([value, label]) => (
              <div key={label}>
                <div style={{ fontSize: "18px", fontWeight: 700 }}>{value}</div>
                <div style={{ fontSize: "10.5px", color: C.muted, textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <Card style={{ marginBottom: "14px" }}>
        <CardHeader title="Quick start — 4 steps to go live" subtitle="Your fastest path to the first order" />
        <div
          className="ga-grid-4"
          style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "8px", padding: "12px 16px 16px" }}
        >
          {QUICK_START.map((step, index) => (
            <Link
              key={step.key}
              to={step.to}
              style={{
                textDecoration: "none",
                color: C.text,
                border: `1px solid ${C.border}`,
                borderRadius: "10px",
                padding: "12px",
                background: "#fff",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "10px", fontWeight: 700, color: C.muted, letterSpacing: "0.06em" }}>
                STEP 0{index + 1}
                <Circle size={8} color={C.blue} fill={C.blue} />
              </div>
              <div style={{ fontSize: "12.5px", fontWeight: 600, marginTop: "5px" }}>{step.title}</div>
              <div style={{ fontSize: "11px", color: C.muted, marginTop: "3px", lineHeight: 1.45 }}>{step.text}</div>
            </Link>
          ))}
        </div>
      </Card>

      <div style={{ display: "grid", gap: "8px" }}>
        {CHAPTERS.map((chapter) => {
          const Icon = chapter.icon;
          const isOpen = open === chapter.id;
          return (
            <Card key={chapter.id} style={{ overflow: "hidden" }}>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : chapter.id)}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "13px 16px",
                  border: "none",
                  background: isOpen ? "rgba(2,76,238,0.03)" : "#fff",
                  cursor: "pointer",
                  textAlign: "left",
                  fontFamily: "'Outfit', sans-serif",
                }}
              >
                <div style={{ width: "30px", height: "30px", borderRadius: "8px", background: C.soft, color: C.blue, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <Icon size={15} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: "13px", fontWeight: 600, color: C.text }}>{chapter.title}</div>
                  <div style={{ fontSize: "11px", color: C.muted }}>{chapter.subtitle}</div>
                </div>
                <Badge tone="gray">{chapter.steps.length} steps</Badge>
                {isOpen ? <ChevronDown size={15} color={C.muted} /> : <ChevronRight size={15} color={C.muted} />}
              </button>
              {isOpen && (
                <div style={{ padding: "0 16px 14px 56px" }}>
                  {chapter.steps.map(([title, text], index) => (
                    <div key={title} style={{ display: "flex", gap: "9px", padding: "8px 0", borderTop: index === 0 ? `1px solid ${C.border}` : "none" }}>
                      <div style={{ width: "18px", height: "18px", borderRadius: "50%", background: C.soft, color: C.blue, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px", fontWeight: 700, flexShrink: 0, marginTop: "1px" }}>
                        {index + 1}
                      </div>
                      <div>
                        <div style={{ fontSize: "12.5px", fontWeight: 600 }}>{title}</div>
                        <div style={{ fontSize: "11.5px", color: C.muted, lineHeight: 1.55, marginTop: "1px" }}>{text}</div>
                      </div>
                    </div>
                  ))}
                  {chapter.link && (
                    <Link to={chapter.link.to} style={{ textDecoration: "none" }}>
                      <Button variant="secondary" style={{ marginTop: "6px" }}>
                        {chapter.link.label} <ArrowRight size={13} />
                      </Button>
                    </Link>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <Card style={{ marginTop: "14px" }}>
        <CardHeader title="Still need help?" subtitle="We usually reply within one business day" />
        <div style={{ padding: "14px 16px", display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap", fontSize: "12.5px", color: C.muted }}>
          <Mail size={15} color={C.blue} />
          <span style={{ flex: 1, minWidth: "220px" }}>
            Contact the Germany Assist team from Settings → Report a Problem or email support.
          </span>
          <Link to="/updated-dashboard/settings">
            <Button variant="secondary">Open Settings</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
