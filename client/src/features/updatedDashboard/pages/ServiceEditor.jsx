import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Briefcase, RefreshCw } from "lucide-react";
import ServiceWizard from "../../service/creation/ServiceWizard";
import { providerPrivateView } from "../../../api/serviceProviderApis";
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
      else setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, [serviceId]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      <PageHeader
        title={isEditMode ? "Edit service" : "New service"}
        subtitle={
          isEditMode
            ? "Update your listing. Draft and rejected listings can be edited and resubmitted."
            : "Create a listing for your storefront. You can save it as a draft or submit it for review."
        }
        actions={
          <>
            <Link to="/updated-dashboard/services">
              <Button variant="secondary" icon={ArrowLeft}>
                Back to services
              </Button>
            </Link>
            {isEditMode && (
              <Button variant="secondary" icon={RefreshCw} onClick={load}>
                Refresh
              </Button>
            )}
          </>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      {loading ? (
        <Loading label="Loading your service…" />
      ) : notFound ? (
        <Card>
          <EmptyState
            icon={Briefcase}
            title="Service not found"
            text="This listing does not exist or does not belong to your account."
            action={
              <Link to="/updated-dashboard/services">
                <Button variant="secondary" icon={ArrowLeft}>
                  Back to services
                </Button>
              </Link>
            }
          />
        </Card>
      ) : isEditMode && service && !["draft", "rejected"].includes(service.status) ? (
        <Card>
          <EmptyState
            icon={Briefcase}
            title={`This listing is ${service.status}`}
            text="Only draft or rejected listings can be edited. Approved listings should be paused or archived from My Services if you need to take them offline."
            action={
              <Link to="/updated-dashboard/services">
                <Button variant="secondary" icon={ArrowLeft}>
                  Back to services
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
