import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Briefcase, RefreshCw } from "lucide-react";
import ServiceWizard from "../../service/creation/ServiceWizard";
import { providerPrivateView } from "../../../api/serviceProviderApis";
import { useT } from "../../../i18n";
import {
  PageHeader,
  Card,
  Button,
  EmptyState,
  Loading,
  ErrorBox,
  errorText,
  isNotFoundError,
  C,
} from "../ui";

export default function ServiceEditor() {
  const t = useT();
  const { serviceId } = useParams();
  const isEditMode = Boolean(serviceId);
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(isEditMode);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    if (!serviceId) return;
    setLoading(true);
    setError("");
    setNotFound(false);
    try {
      const data = await providerPrivateView(serviceId);
      setService(data);
    } catch (err) {
      if (isNotFoundError(err)) setNotFound(true);
      else setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [serviceId, t]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      <PageHeader
        title={isEditMode
          ? t("provider.topbar.editService")
          : t("provider.topbar.newService")}
        subtitle={
          isEditMode
            ? t("provider.serviceEditor.editSubtitle")
            : t("provider.serviceEditor.newSubtitle")
        }
        actions={
          <>
            <Link to="/updated-dashboard/services">
              <Button variant="secondary" icon={ArrowLeft}>
                {t("provider.serviceEditor.back")}
              </Button>
            </Link>
            {isEditMode && (
              <Button variant="secondary" icon={RefreshCw} onClick={load}>
                {t("provider.common.refresh")}
              </Button>
            )}
          </>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      {loading ? (
        <Loading label={t("provider.serviceEditor.loading")} />
      ) : notFound ? (
        <Card>
          <EmptyState
            icon={Briefcase}
            title={t("provider.serviceEditor.notFoundTitle")}
            text={t("provider.serviceEditor.notFoundText")}
            action={
              <Link to="/updated-dashboard/services">
                <Button variant="secondary" icon={ArrowLeft}>
                  {t("provider.serviceEditor.back")}
                </Button>
              </Link>
            }
          />
        </Card>
      ) : isEditMode && service && !["draft", "rejected"].includes(service.status) ? (
        <Card>
          <EmptyState
            icon={Briefcase}
            title={t("provider.serviceEditor.statusTitle", {
              status: t(
                {
                  approved: "provider.status.approved",
                  pending: "provider.status.underReview",
                  rejected: "provider.status.rejected",
                  archived: "provider.status.archived",
                  draft: "provider.status.draft",
                }[service.status] || service.status,
              ),
            })}
            text={t("provider.serviceEditor.statusText")}
            action={
              <Link to="/updated-dashboard/services">
                <Button variant="secondary" icon={ArrowLeft}>
                  {t("provider.serviceEditor.back")}
                </Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <Card style={{ padding: "16px 12px 22px", background: C.light }}>
          <ServiceWizard
            initialData={isEditMode ? service : null}
            isEditMode={isEditMode}
          />
        </Card>
      )}
    </div>
  );
}
