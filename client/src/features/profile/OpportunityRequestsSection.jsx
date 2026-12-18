import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, Check, Inbox, X } from "lucide-react";
import { useT } from "../../i18n/index.jsx";
import {
  acceptOpportunityRequest,
  declineOpportunityRequest,
  getOpportunityRequests,
} from "../../api/employerPortalApi";
import {
  Badge,
  Button,
  EmptyState,
  InlineNotice,
  LoadingState,
  errorText,
  formatDate,
} from "../Dashboard/clientUi";
import { ProfileSection } from "./profileUi";

const STATUS_TONE = {
  sent: "amber",
  accepted: "green",
  declined: "slate",
};

/**
 * Opportunity-requests inbox (ADR 0015 §3.4.2). Lists contact requests from
 * employers; the candidate accepts (opens a chat) or declines (archives).
 * Rendered as a section in the client dashboard.
 */
export default function OpportunityRequestsSection() {
  const t = useT();
  const [requests, setRequests] = useState(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await getOpportunityRequests();
      setRequests(res.data || []);
    } catch (err) {
      setError(errorText(err, t("employer.join.errorGeneric"), t));
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const respond = async (request, action) => {
    setBusyId(request.id);
    setNotice(null);
    try {
      if (action === "accept") {
        await acceptOpportunityRequest(request.id);
        setNotice({ tone: "success", text: t("employer.opportunityRequests.accepted") });
      } else {
        await declineOpportunityRequest(request.id);
        setNotice({ tone: "success", text: t("employer.opportunityRequests.declined") });
      }
      await load();
    } catch (err) {
      setNotice({ tone: "error", text: errorText(err, t("employer.join.errorGeneric"), t) });
    } finally {
      setBusyId(null);
    }
  };

  const pending = (requests || []).filter((r) => r.status === "sent");

  return (
    <ProfileSection
      title={t("employer.opportunityRequests.title")}
      description={t("employer.opportunityRequests.subtitle")}
      actions={
        pending.length > 0 ? (
          <Badge tone="amber">{pending.length}</Badge>
        ) : null
      }
    >
      <div className="px-5 py-4 sm:px-6">
        {notice && <InlineNotice tone={notice.tone}>{notice.text}</InlineNotice>}
        {error && <InlineNotice tone="error">{error}</InlineNotice>}

        {!requests && !error ? (
          <LoadingState rows={2} />
        ) : requests.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title={t("employer.opportunityRequests.emptyTitle")}
            description={t("employer.opportunityRequests.emptyBody")}
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {requests.map((request) => (
              <li
                key={request.id}
                className="rounded-xl border border-paper-line bg-white p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[14px] font-semibold text-ink-950">
                      <Building2 size={15} className="shrink-0 text-ink-500" aria-hidden="true" />
                      <span className="truncate">
                        {request.employer?.companyName || "—"}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[12px] text-ink-500">
                      {request.jobPost?.title ? `${t("employer.opportunityRequests.forRole")}: ${request.jobPost.title} · ` : ""}
                      {formatDate(request.createdAt)}
                    </div>
                    {request.message && (
                      <p className="mt-2 text-[13px] leading-5 text-ink-700">{request.message}</p>
                    )}
                  </div>
                  <Badge tone={STATUS_TONE[request.status] || "slate"}>
                    {t(`employer.status.${request.status}`)}
                  </Badge>
                </div>
                {request.status === "sent" && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      variant="primary"
                      icon={Check}
                      loading={busyId === request.id}
                      onClick={() => respond(request, "accept")}
                    >
                      {t("employer.opportunityRequests.accept")}
                    </Button>
                    <Button
                      variant="secondary"
                      icon={X}
                      loading={busyId === request.id}
                      onClick={() => respond(request, "decline")}
                    >
                      {t("employer.opportunityRequests.decline")}
                    </Button>
                  </div>
                )}
                {request.status === "accepted" && (
                  <div className="mt-3">
                    <Link
                      to="/dashboard/messages"
                      className="text-[13px] font-semibold text-brand-800 underline underline-offset-2"
                    >
                      {t("employer.introductions.openConversation")}
                    </Link>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </ProfileSection>
  );
}
