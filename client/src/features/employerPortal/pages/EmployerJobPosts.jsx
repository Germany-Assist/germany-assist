import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil } from "lucide-react";
import { useT } from "../../../i18n";
import {
  getEmployerJobPosts,
  updateEmployerJobPost,
  deleteEmployerJobPost,
} from "../../../api/employerPortalApi";
import {
  Badge,
  Button,
  Card,
  C,
  EmptyState,
  ErrorBox,
  Loading,
  PageHeader,
  TYPE_SCALE,
  formatDate,
  useSnack,
  errorText,
} from "../../updatedDashboard/ui";

const STATUS_TONE = {
  draft: "gray",
  active: "green",
  paused: "warn",
  closed: "red",
};

export default function EmployerJobPosts() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const [posts, setPosts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getEmployerJobPosts();
      setPosts(res.data || []);
    } catch (err) {
      setError(errorText(err, t));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (post, status) => {
    try {
      await updateEmployerJobPost(post.id, { status });
      showSnack(t(`employer.status.${status}`));
      load();
    } catch (err) {
      showSnack(errorText(err, t), "error");
    }
  };

  const remove = async (post) => {
    if (!window.confirm(t("employer.jobPosts.deleteConfirm"))) return;
    try {
      await deleteEmployerJobPost(post.id);
      showSnack(t("employer.jobPosts.delete"));
      load();
    } catch (err) {
      showSnack(errorText(err, t), "error");
    }
  };

  if (loading) return <Loading />;

  return (
    <div>
      {snack}
      <PageHeader
        title={t("employer.jobPosts.title")}
        subtitle={t("employer.jobPosts.subtitle")}
        actions={
          <Button to="/dashboard/job-posts/new" variant="primary" icon={Plus}>
            {t("employer.jobPosts.new")}
          </Button>
        }
      />
      {error && <ErrorBox>{error}</ErrorBox>}

      <Card>
        {!posts || posts.length === 0 ? (
          <EmptyState
            title={t("employer.jobPosts.emptyTitle")}
            text={t("employer.jobPosts.emptyBody")}
            action={
              <Button to="/dashboard/job-posts/new" variant="primary" icon={Plus}>
                {t("employer.jobPosts.emptyCta")}
              </Button>
            }
          />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: TYPE_SCALE.body }}>
              <thead>
                <tr>
                  {[
                    t("employer.jobPosts.colTitle"),
                    t("employer.jobPosts.colStatus"),
                    t("employer.jobPosts.colCreated"),
                    t("employer.jobPosts.colViews"),
                    t("employer.jobPosts.colIntroductions"),
                    t("employer.introductions.actions"),
                  ].map((label) => (
                    <th
                      key={label}
                      style={{
                        textAlign: "left",
                        padding: "10px 16px",
                        borderBottom: `1px solid ${C.border}`,
                        fontSize: TYPE_SCALE.meta,
                        color: C.muted,
                        fontWeight: 600,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {posts.map((post) => (
                  <tr key={post.id}>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, fontWeight: 600 }}>
                      {post.title}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                      <Badge tone={STATUS_TONE[post.status] || "gray"}>
                        {t(`employer.status.${post.status}`)}
                      </Badge>
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, color: C.muted, whiteSpace: "nowrap" }}>
                      {formatDate(post.createdAt)}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, fontVariantNumeric: "tabular-nums" }}>
                      {post.viewsCount}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}`, fontVariantNumeric: "tabular-nums" }}>
                      {post.introductionsCount}
                    </td>
                    <td style={{ padding: "10px 16px", borderBottom: `1px solid ${C.border}` }}>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <Button
                          to={`/dashboard/job-posts/${post.id}/edit`}
                          variant="secondary"
                          icon={Pencil}
                        >
                          {t("employer.jobPosts.edit")}
                        </Button>
                        {post.status === "active" && (
                          <Button variant="secondary" onClick={() => setStatus(post, "paused")}>
                            {t("employer.jobPosts.pause")}
                          </Button>
                        )}
                        {post.status === "paused" && (
                          <Button variant="secondary" onClick={() => setStatus(post, "active")}>
                            {t("employer.jobPosts.resume")}
                          </Button>
                        )}
                        {["draft", "active", "paused"].includes(post.status) && (
                          <Button variant="secondary" onClick={() => setStatus(post, "closed")}>
                            {t("employer.jobPosts.close")}
                          </Button>
                        )}
                        <Button variant="danger" onClick={() => remove(post)}>
                          {t("employer.jobPosts.delete")}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
