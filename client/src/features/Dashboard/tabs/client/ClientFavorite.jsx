import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Heart, HeartOff, RefreshCw, Sparkles } from "lucide-react";
import { useProfile } from "../../../../contexts/ProfileContext";
import { useT } from "../../../../i18n/index.jsx";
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
  const t = useT();
  const { profile, loading, error, toggleFavorite, fetchProfile } =
    useProfile();
  const [removingId, setRemovingId] = useState(null);
  const [notice, setNotice] = useState("");
  const [noticeTone, setNoticeTone] = useState("success");

  const favorites = Array.isArray(profile?.favorites) ? profile.favorites : [];

  const handleRemove = async (favorite) => {
    const service = favorite?.service;
    if (!service?.id || removingId) return;
    setRemovingId(service.id);
    setNotice("");
    try {
      const result = await toggleFavorite({
        id: service.id,
        title: service.title,
        description: service.description,
      });
      if (result === false) {
        setNoticeTone("error");
        setNotice(t("client.favorites.removeFailed"));
      } else {
        setNoticeTone("success");
        setNotice(
          t("client.favorites.removed", null, {
            title: service.title || t("client.favorites.savedService"),
          }),
        );
      }
    } catch (err) {
      setNoticeTone("error");
      setNotice(errorText(err, t("client.favorites.removeError"), t));
    } finally {
      setRemovingId(null);
    }
  };

  if (loading && !profile) {
    return (
      <div className="space-y-5">
        <PageHeader
          title={t("home.savedServices")}
          description={t("client.favorites.loadingDescription")}
        />
        <LoadingState label={t("client.favorites.loading")} rows={3} />
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="space-y-5">
        <PageHeader title={t("home.savedServices")} />
        <ErrorState
          title={t("client.favorites.unavailable")}
          message={errorText(error, t("client.favorites.loadError"), t)}
          onRetry={fetchProfile}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("home.savedServices")}
        description={t("client.favorites.description")}
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            onClick={fetchProfile}
            loading={loading}
          >
            {t("client.common.refresh")}
          </Button>
        }
      />

      {error && profile && (
        <InlineNotice tone="error">
          {errorText(error, t("client.favorites.loadError"), t)}
        </InlineNotice>
      )}
      {notice && <InlineNotice tone={noticeTone}>{notice}</InlineNotice>}

      {!profile ? (
        <Card>
          <EmptyState
            icon={Heart}
            title={t("client.favorites.signInTitle")}
            description={t("client.favorites.signInBody")}
            action={
              <LinkButton to="/signin" variant="primary">
                {t("client.favorites.signIn")}
              </LinkButton>
            }
          />
        </Card>
      ) : favorites.length === 0 ? (
        <Card>
          <EmptyState
            icon={HeartOff}
            title={t("client.favorites.emptyTitle")}
            description={t("client.favorites.emptyBody")}
            action={
              <LinkButton to="/services" variant="primary" icon={Sparkles}>
                {t("home.browseServices")}
              </LinkButton>
            }
          />
        </Card>
      ) : (
        <>
          <p className="text-sm text-ink-500">
            {t("client.favorites.count", null, {
              count: favorites.length,
            })}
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
                        <h2 className="text-base font-semibold text-ink-950">
                          {service?.title || t("client.favorites.savedService")}
                        </h2>
                        <p className="mt-1 line-clamp-3 text-sm leading-6 text-ink-500">
                          {service?.description ||
                            t("client.favorites.noDescription")}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Link
                        to={serviceId ? `/service/${serviceId}` : "/services"}
                        className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-solid px-4 py-2.5 text-sm font-semibold text-white hover:bg-solid-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                      >
                        {t("client.common.viewService")}
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                      <Button
                        variant="secondary"
                        icon={HeartOff}
                        loading={busy}
                        disabled={!serviceId}
                        onClick={() => handleRemove(favorite)}
                      >
                        {t("client.favorites.remove")}
                      </Button>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <Card className="p-4 text-sm text-ink-500">
        {t("client.favorites.footerQuestion")}{" "}
        <Link
          to="/services"
          className="font-semibold text-ink-900 hover:underline"
        >
          {t("client.favorites.footerLink")}
        </Link>
        .
      </Card>
    </div>
  );
}
