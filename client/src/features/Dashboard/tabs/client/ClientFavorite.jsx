import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Heart,
  HeartOff,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { useProfile } from "../../../../contexts/ProfileContext";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  InlineNotice,
  LinkButton,
  LoadingState,
  PageHeader,
  errorText,
} from "../../clientUi";

export default function ClientFavorite() {
  const { profile, loading, error, toggleFavorite, fetchProfile } = useProfile();
  const [removingId, setRemovingId] = useState(null);
  const [notice, setNotice] = useState("");

  const favorites = Array.isArray(profile?.favorites) ? profile.favorites : [];

  const handleRemove = async (favorite) => {
    const service = favorite?.service;
    if (!service?.id) return;
    setRemovingId(service.id);
    setNotice("");
    try {
      const result = await toggleFavorite({
        id: service.id,
        title: service.title,
        description: service.description,
      });
      if (result === false) {
        setNotice("This service could not be removed. Try again.");
      } else {
        setNotice(`“${service.title || "Service"}” was removed from your saved services.`);
      }
    } catch (err) {
      setNotice(errorText(err, "This service could not be removed."));
    } finally {
      setRemovingId(null);
    }
  };

  if (loading && !profile) {
    return (
      <div className="space-y-5">
        <PageHeader title="Saved services" description="Loading your saved services…" />
        <LoadingState label="Loading saved services" rows={3} />
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="space-y-5">
        <PageHeader title="Saved services" />
        <ErrorState
          title="Saved services unavailable"
          message={errorText(error, "Could not load your account.")}
          onRetry={fetchProfile}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Saved services"
        description="Services you bookmarked. Removing one only affects this list."
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            onClick={fetchProfile}
            loading={loading}
          >
            Refresh
          </Button>
        }
      />

      {notice && (
        <InlineNotice tone={notice.includes("could not") ? "error" : "success"}>
          {notice}
        </InlineNotice>
      )}

      {!profile ? (
        <Card>
          <EmptyState
            icon={Heart}
            title="Sign in to see saved services"
            description="Your saved services are stored with your account."
            action={
              <LinkButton to="/signin" variant="primary">
                Sign in
              </LinkButton>
            }
          />
        </Card>
      ) : favorites.length === 0 ? (
        <Card>
          <EmptyState
            icon={HeartOff}
            title="No saved services yet"
            description="When you find a service you like, save it so you can compare it later."
            action={
              <LinkButton to="/services" variant="primary" icon={Sparkles}>
                Browse services
              </LinkButton>
            }
          />
        </Card>
      ) : (
        <>
          <p className="text-sm text-slate-500">
            {favorites.length} saved service{favorites.length === 1 ? "" : "s"}
          </p>
          <ul className="grid gap-3 md:grid-cols-2">
            {favorites.map((favorite) => {
              const service = favorite?.service;
              const serviceId = service?.id;
              const busy = removingId === serviceId;
              return (
                <li key={favorite.id || serviceId}>
                  <Card className="flex h-full flex-col p-5">
                    <div className="flex flex-1 items-start gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                        <Heart size={19} aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2 className="text-base font-semibold text-slate-900">
                          {service?.title || "Saved service"}
                        </h2>
                        <p className="mt-1 line-clamp-3 text-sm leading-6 text-slate-500">
                          {service?.description || "No description is available for this service."}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Link
                        to={serviceId ? `/service/${serviceId}` : "/services"}
                        className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                      >
                        View service
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                      <Button
                        variant="secondary"
                        icon={HeartOff}
                        loading={busy}
                        disabled={!serviceId}
                        onClick={() => handleRemove(favorite)}
                      >
                        Remove
                      </Button>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <Card className="p-4 text-sm text-slate-500">
        Looking for something new?{" "}
        <Link to="/services" className="font-semibold text-sky-700 hover:underline">
          Browse all services
        </Link>
        .
      </Card>
    </div>
  );
}
