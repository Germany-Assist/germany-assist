import React, { useCallback, useEffect, useRef, useState } from "react";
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
  const loadRequestRef = useRef(0);

  const load = useCallback(async () => {
    if (!serviceId) return;
    const requestId = ++loadRequestRef.current;
    setLoading(true);
    setError("");
    setNotFound(false);
    try {
      const data = await providerPrivateView(serviceId);
      if (requestId !== loadRequestRef.current) return;
      setService(data);
    } catch (err) {
      if (requestId !== loadRequestRef.current) return;
      if (isNotFoundError(err)) setNotFound(true);
      else setError(errorText(err, t));
    } finally {
      if (requestId === loadRequestRef.current) setLoading(false);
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
            <Link to="/dashboard/services">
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

      {error && !isEditMode && <ErrorBox>{error}</ErrorBox>}

      {loading ? (
        <Loading label={t("provider.serviceEditor.loading")} />
      ) : notFound ? (
        <Card>
          <EmptyState
            icon={Briefcase}
            title={t("provider.serviceEditor.notFoundTitle")}
            text={t("provider.serviceEditor.notFoundText")}
            action={
              <Link to="/dashboard/services">
                <Button variant="secondary" icon={ArrowLeft}>
                  {t("provider.serviceEditor.back")}
                </Button>
              </Link>
            }
          />
        </Card>
      ) : error ? (
        <Card>
          <EmptyState
            icon={Briefcase}
            title={t("provider.serviceEditor.loadErrorTitle")}
            text={error}
            action={
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", justifyContent: "center" }}>
                <Button variant="secondary" icon={RefreshCw} onClick={load}>
                  {t("common.retry")}
                </Button>
                <Link to="/dashboard/services">
                  <Button variant="secondary" icon={ArrowLeft}>
                    {t("provider.serviceEditor.back")}
                  </Button>
                </Link>
              </div>
            }
          />
        </Card>
      ) : isEditMode &&
        service &&
        ["pending", "archived"].includes(service.status) ? (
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
              <Link to="/dashboard/services">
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
            priceLocked={Boolean(isEditMode && service?.priceLocked)}
          />
        </Card>
      )}
    </div>
  );
}
