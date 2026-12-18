import React, { useCallback, useEffect, useState } from "react";
import { RefreshCw, Save, SlidersHorizontal } from "lucide-react";
import {
  getSafetyRules,
  updateSafetyRule,
} from "../../../../api/adminSafetyApi";
import { useT } from "../../../../i18n";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Field,
  Input,
  LoadingState,
  PageHeader,
} from "../../../Dashboard/clientUi";
import { useSnack } from "../../../updatedDashboard/ui";

/**
 * Tab 4 (ADR 0013): configurable detection thresholds. Each rule has an
 * enabled toggle, threshold value, window, and notification channels; changes
 * apply to the detection jobs without a code change.
 */
export default function AdminSafetyAlertRules() {
  const t = useT();
  const { snack, showSnack } = useSnack();
  const [rules, setRules] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingKey, setSavingKey] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getSafetyRules();
      const list = result?.data || [];
      setRules(list);
      const nextDrafts = {};
      for (const rule of list) {
        nextDrafts[rule.ruleKey] = {
          enabled: Boolean(rule.enabled),
          thresholdValue: String(rule.thresholdValue),
          windowHours: String(rule.windowHours),
          channels: Array.isArray(rule.channels) ? rule.channels : ["in_app"],
        };
      }
      setDrafts(nextDrafts);
    } catch (err) {
      setError(err?.response?.data?.message || t("admin.common.couldNotLoad"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const updateDraft = (ruleKey, patch) => {
    setDrafts((current) => ({
      ...current,
      [ruleKey]: { ...current[ruleKey], ...patch },
    }));
  };

  const toggleChannel = (ruleKey, channel) => {
    const current = drafts[ruleKey]?.channels || ["in_app"];
    const next = current.includes(channel)
      ? current.filter((value) => value !== channel)
      : [...current, channel];
    // At least one channel must stay enabled.
    updateDraft(ruleKey, { channels: next.length ? next : [channel] });
  };

  const save = async (rule) => {
    const draft = drafts[rule.ruleKey];
    if (!draft) return;
    setSavingKey(rule.ruleKey);
    try {
      await updateSafetyRule(rule.ruleKey, {
        enabled: draft.enabled,
        thresholdValue: Number(draft.thresholdValue),
        windowHours: Number(draft.windowHours),
        channels: draft.channels,
      });
      showSnack(t("admin.safety.rules.saved", { label: rule.label }));
      await load();
    } catch (err) {
      showSnack(
        err?.response?.data?.message || t("admin.safety.rules.saveError"),
        "error",
      );
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div>
      <PageHeader
        title={t("admin.safety.rules.title")}
        description={t("admin.safety.rules.subtitle")}
        actions={
          <Button variant="secondary" onClick={load} disabled={loading}>
            <RefreshCw size={15} aria-hidden="true" />
            {t("admin.common.refresh")}
          </Button>
        }
      />

      {loading ? (
        <LoadingState label={t("admin.safety.common.loading")} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : rules.length === 0 ? (
        <EmptyState
          icon={SlidersHorizontal}
          title={t("admin.safety.rules.emptyTitle")}
        />
      ) : (
        <div className="space-y-4">
          {rules.map((rule) => {
            const draft = drafts[rule.ruleKey] || {
              enabled: rule.enabled,
              thresholdValue: String(rule.thresholdValue),
              windowHours: String(rule.windowHours),
              channels: rule.channels,
            };
            const saving = savingKey === rule.ruleKey;
            return (
              <Card key={rule.ruleKey} className="p-5">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-[14px] font-semibold text-ink-950">
                        {rule.label}
                      </h2>
                      <p className="mt-0.5 font-mono text-[12px] text-ink-500">
                        {rule.ruleKey}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge tone={draft.enabled ? "green" : "slate"}>
                        {draft.enabled
                          ? t("admin.safety.rules.enabled")
                          : t("admin.safety.rules.disabled")}
                      </Badge>
                      <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-[13px] font-medium text-ink-800">
                        <input
                          type="checkbox"
                          checked={draft.enabled}
                          onChange={(event) =>
                            updateDraft(rule.ruleKey, {
                              enabled: event.target.checked,
                            })
                          }
                          className="h-4 w-4 rounded border-ink-300 accent-brand-700"
                        />
                        {t("admin.safety.rules.enabledToggle")}
                      </label>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Field
                      label={t("admin.safety.rules.thresholdLabel")}
                      hint={t(`admin.safety.rules.thresholdHint.${rule.ruleKey}`)}
                    >
                      <Input
                        type="number"
                        min="0"
                        step="any"
                        value={draft.thresholdValue}
                        onChange={(event) =>
                          updateDraft(rule.ruleKey, {
                            thresholdValue: event.target.value,
                          })
                        }
                      />
                    </Field>
                    <Field
                      label={t("admin.safety.rules.windowLabel")}
                      hint={t("admin.safety.rules.windowHint")}
                    >
                      <Input
                        type="number"
                        min="1"
                        step="1"
                        value={draft.windowHours}
                        onChange={(event) =>
                          updateDraft(rule.ruleKey, {
                            windowHours: event.target.value,
                          })
                        }
                      />
                    </Field>
                    <Field label={t("admin.safety.rules.channelsLabel")}>
                      <div className="flex min-h-11 flex-wrap items-center gap-4">
                        <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-ink-800">
                          <input
                            type="checkbox"
                            checked={draft.channels.includes("in_app")}
                            onChange={() =>
                              toggleChannel(rule.ruleKey, "in_app")
                            }
                            className="h-4 w-4 rounded border-ink-300 accent-brand-700"
                          />
                          {t("admin.safety.rules.channelInApp")}
                        </label>
                        <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-ink-800">
                          <input
                            type="checkbox"
                            checked={draft.channels.includes("email")}
                            onChange={() =>
                              toggleChannel(rule.ruleKey, "email")
                            }
                            className="h-4 w-4 rounded border-ink-300 accent-brand-700"
                          />
                          {t("admin.safety.rules.channelEmail")}
                        </label>
                      </div>
                    </Field>
                    <div className="flex items-end">
                      <Button
                        onClick={() => save(rule)}
                        loading={saving}
                        className="w-full sm:w-auto"
                      >
                        <Save size={15} aria-hidden="true" />
                        {t("admin.safety.rules.save")}
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
      {snack}
    </div>
  );
}
