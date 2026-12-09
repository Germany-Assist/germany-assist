import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Pencil,
  Sparkles,
} from "lucide-react";
import { fetchOnboarding, saveOnboarding } from "../../api/clientUserApis";
import BrandLogo from "../../components/ui/BrandLogo";
import LanguageSwitcher from "../../components/ui/LanguageSwitcher";
import ThemeToggle from "../../components/ui/ThemeToggle";
import { useProfile } from "../../contexts/ProfileContext";
import { useT } from "../../i18n";
import {
  Button,
  Card,
  ErrorState,
  Field,
  Input,
  formatDate,
} from "../Dashboard/clientUi";

const STEPS = [
  {
    field: "background",
    labelKey: "client.onboarding.step.background",
    label: "Background",
    questionKey: "client.onboarding.question.background",
    question: "Where are you right now?",
    helpKey: "client.onboarding.help.background",
    help: "This decides which steps we show you first.",
  },
  {
    field: "objective",
    labelKey: "client.onboarding.step.objective",
    label: "Goal",
    questionKey: "client.onboarding.question.objective",
    question: "What are you planning?",
    helpKey: "client.onboarding.help.objective",
    help: "Pick the one closest to your plan.",
  },
  {
    field: "readiness",
    labelKey: "client.onboarding.step.readiness",
    label: "Readiness",
    questionKey: "client.onboarding.question.readiness",
    question: "How far along are you?",
    helpKey: "client.onboarding.help.readiness",
    help: "Be honest. It only changes what we suggest next.",
  },
  {
    field: "germanLevel",
    labelKey: "client.onboarding.step.german",
    label: "German",
    questionKey: "client.onboarding.question.german",
    question: "How is your German?",
    helpKey: "client.onboarding.help.german",
    help: "No test needed. Pick your current level.",
  },
  {
    field: "englishLevel",
    labelKey: "client.onboarding.step.english",
    label: "English",
    questionKey: "client.onboarding.question.english",
    question: "How is your English?",
    helpKey: "client.onboarding.help.english",
    help: "Same scale as German, from A1 to C2.",
  },
  {
    field: "city",
    labelKey: "client.onboarding.step.city",
    label: "City",
    questionKey: "client.onboarding.question.city",
    question: "Where are you heading?",
    helpKey: "client.onboarding.help.city",
    help: "Optional. Skip it if you have not decided yet.",
  },
];

const LAST_STEP = STEPS.length - 1;

const BACKGROUND_OPTIONS = [
  {
    value: "student",
    labelKey: "client.onboarding.background.student",
    label: "Student",
    helpKey: "client.onboarding.background.studentHelp",
    help: "Enrolled, or about to enrol in Germany",
  },
  {
    value: "job_seeker",
    labelKey: "client.onboarding.background.jobSeeker",
    label: "Job seeker",
    helpKey: "client.onboarding.background.jobSeekerHelp",
    help: "Looking for work in Germany",
  },
  {
    value: "skilled_worker",
    labelKey: "client.onboarding.background.skilledWorker",
    label: "Skilled worker",
    helpKey: "client.onboarding.background.skilledWorkerHelp",
    help: "Working already, or holding a job offer",
  },
  {
    value: "ausbildung",
    labelKey: "client.onboarding.background.ausbildung",
    label: "Ausbildung",
    helpKey: "client.onboarding.background.ausbildungHelp",
    help: "Looking for vocational training with a company",
  },
  {
    value: "other",
    labelKey: "client.onboarding.background.other",
    label: "Something else",
    helpKey: "client.onboarding.background.otherHelp",
    help: "Another situation or plan",
  },
];

const OBJECTIVE_OPTIONS = [
  {
    value: "study",
    labelKey: "client.onboarding.objective.study",
    label: "Study",
    helpKey: "client.onboarding.objective.studyHelp",
    help: "University or language study",
  },
  {
    value: "work",
    labelKey: "client.onboarding.objective.work",
    label: "Work",
    helpKey: "client.onboarding.objective.workHelp",
    help: "A job, or a Blue Card",
  },
  {
    value: "ausbildung",
    labelKey: "client.onboarding.objective.ausbildung",
    label: "Ausbildung",
    helpKey: "client.onboarding.objective.ausbildungHelp",
    help: "Vocational training with a company",
  },
  {
    value: "relocation",
    labelKey: "client.onboarding.objective.relocation",
    label: "Relocation",
    helpKey: "client.onboarding.objective.relocationHelp",
    help: "Moving for family or another reason",
  },
];

const READINESS_OPTIONS = [
  {
    value: "exploring",
    labelKey: "client.onboarding.readiness.exploring",
    label: "Exploring",
    helpKey: "client.onboarding.readiness.exploringHelp",
    help: "Gathering information for now",
  },
  {
    value: "preparing",
    labelKey: "client.onboarding.readiness.preparing",
    label: "Preparing",
    helpKey: "client.onboarding.readiness.preparingHelp",
    help: "Documents, language and budget",
  },
  {
    value: "ready_to_apply",
    labelKey: "client.onboarding.readiness.readyToApply",
    label: "Ready to apply",
    helpKey: "client.onboarding.readiness.readyToApplyHelp",
    help: "Applications or the visa are next",
  },
  {
    value: "already_moving",
    labelKey: "client.onboarding.readiness.alreadyMoving",
    label: "Already moving",
    helpKey: "client.onboarding.readiness.alreadyMovingHelp",
    help: "Arrival is booked or already done",
  },
];

const LEVEL_OPTIONS = [
  {
    value: "none",
    labelKey: "client.onboarding.level.none",
    label: "None",
  },
  { value: "a1", label: "A1" },
  { value: "a2", label: "A2" },
  { value: "b1", label: "B1" },
  { value: "b2", label: "B2" },
  { value: "c1", label: "C1" },
  { value: "c2", label: "C2" },
  {
    value: "native",
    labelKey: "client.onboarding.level.native",
    label: "Native",
  },
];

const OPTIONS_BY_FIELD = {
  background: BACKGROUND_OPTIONS,
  objective: OBJECTIVE_OPTIONS,
  readiness: READINESS_OPTIONS,
  germanLevel: LEVEL_OPTIONS,
  englishLevel: LEVEL_OPTIONS,
};

const EMPTY_ANSWERS = {
  background: "",
  objective: "",
  readiness: "",
  germanLevel: "",
  englishLevel: "",
  city: "",
};

const cx = (...parts) => parts.filter(Boolean).join(" ");

function optionLabel(option, t) {
  return option.labelKey ? t(option.labelKey, option.label) : option.label;
}

function optionHelp(option, t) {
  return option.helpKey ? t(option.helpKey, option.help) : "";
}

function OnboardingSkeleton({ t }) {
  return (
    <div className="min-h-screen bg-paper text-ink-900">
      <header className="border-b border-paper-line bg-paper">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between px-4 py-3 sm:px-6">
          <BrandLogo />
          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main
        role="status"
        aria-live="polite"
        className="mx-auto grid max-w-[1120px] gap-8 px-4 pb-16 pt-8 sm:px-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-12 lg:pt-14"
      >
        <span className="sr-only">
          {t("client.onboarding.loading", "Loading your answers…")}
        </span>
        <div>
          <div className="h-3 w-32 animate-pulse rounded bg-ink-100" />
          <div className="mt-5 h-10 w-4/5 animate-pulse rounded bg-ink-100" />
          <div className="mt-4 h-3 w-full animate-pulse rounded bg-ink-100" />
          <div className="mt-2 h-3 w-2/3 animate-pulse rounded bg-ink-100" />
        </div>
        <div className="rounded-2xl border border-paper-line bg-white p-5 sm:p-7">
          <div className="h-3 w-24 animate-pulse rounded bg-ink-100" />
          <div className="mt-3 h-1.5 w-full animate-pulse rounded-full bg-ink-100" />
          <div className="mt-7 h-7 w-3/4 animate-pulse rounded bg-ink-100" />
          <div className="mt-3 h-3 w-1/2 animate-pulse rounded bg-ink-100" />
          <div className="mt-6 grid gap-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-16 animate-pulse rounded-2xl bg-ink-100"
              />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

function StepChoice({ options, field, value, onChange, t }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {options.map((option) => {
        const selected = value === option.value;
        const help = optionHelp(option, t);
        return (
          <label
            key={option.value}
            className={cx(
              "flex min-h-[64px] cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink-900",
              selected
                ? "border-brand-700 bg-brand-50"
                : "border-paper-line bg-white hover:border-ink-300 hover:bg-paper-subtle",
            )}
          >
            <input
              type="radio"
              name={field}
              value={option.value}
              checked={selected}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={cx(
                "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                selected
                  ? "border-solid bg-solid text-on-solid"
                  : "border-ink-300 bg-white",
              )}
            >
              {selected && <Check size={12} strokeWidth={3} />}
            </span>
            <span className="min-w-0">
              <span className="block text-[15px] font-medium text-ink-950">
                {optionLabel(option, t)}
              </span>
              {help && (
                <span className="mt-0.5 block text-[12.5px] leading-5 text-ink-500">
                  {help}
                </span>
              )}
            </span>
          </label>
        );
      })}
    </div>
  );
}

function LevelChoice({ options, field, value, onChange, t }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:max-w-md sm:grid-cols-4">
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <label
            key={option.value}
            className={cx(
              "flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-2 text-[13px] font-medium transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink-900",
              selected
                ? "border-brand-700 bg-solid text-on-solid"
                : "border-paper-line bg-white text-ink-700 hover:border-ink-300 hover:bg-paper-subtle",
            )}
          >
            <input
              type="radio"
              name={field}
              value={option.value}
              checked={selected}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {optionLabel(option, t)}
          </label>
        );
      })}
    </div>
  );
}

export default function OnboardingPage() {
  const t = useT();
  const navigate = useNavigate();
  const { fetchProfile } = useProfile();
  const headingRef = useRef(null);
  const firstRender = useRef(true);

  const [answers, setAnswers] = useState(EMPTY_ANSWERS);
  const [completedAt, setCompletedAt] = useState(null);
  const [wasCompleted, setWasCompleted] = useState(false);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [returnToSummary, setReturnToSummary] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadFailed(false);
    fetchOnboarding()
      .then((data) => {
        if (!active) return;
        const saved = data?.answers || {};
        setAnswers({
          background: saved.background || "",
          objective: saved.objective || "",
          readiness: saved.readiness || "",
          germanLevel: saved.germanLevel || "",
          englishLevel: saved.englishLevel || "",
          city: saved.city || "",
        });
        setWasCompleted(Boolean(data?.completed));
        setCompletedAt(data?.completedAt || null);
        setStep(data?.completed ? LAST_STEP : 0);
      })
      .catch(() => {
        if (active) setLoadFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  const setAnswer = useCallback((field, value) => {
    setSaveError("");
    setAnswers((current) => ({ ...current, [field]: value }));
  }, []);

  const current = STEPS[step];
  const isSummary = step === LAST_STEP;
  const currentAnswer = answers[current.field];
  const canContinue = isSummary ? true : Boolean(currentAnswer);

  const goNext = () => {
    setSaveError("");
    if (returnToSummary) {
      setReturnToSummary(false);
      setStep(LAST_STEP);
      return;
    }
    setStep((value) => Math.min(value + 1, LAST_STEP));
  };

  const goBack = () => {
    setSaveError("");
    setReturnToSummary(false);
    setStep((value) => Math.max(value - 1, 0));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    if (!isSummary) {
      if (canContinue) goNext();
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      await saveOnboarding({
        background: answers.background || null,
        objective: answers.objective || null,
        readiness: answers.readiness || null,
        germanLevel: answers.germanLevel || null,
        englishLevel: answers.englishLevel || null,
        city: answers.city.trim(),
      });
      // Refresh the cached profile so the dashboard's "finish your profile"
      // prompt disappears without a reload. A failed refresh is not fatal.
      try {
        await fetchProfile();
      } catch {
        // The answers are saved; the next profile fetch will catch up.
      }
      navigate("/dashboard");
    } catch {
      setSaveError(
        t(
          "client.onboarding.saveError",
          "We could not save your answers. Nothing was lost — try again.",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const summaryValue = (index) => {
    const stepMeta = STEPS[index];
    if (stepMeta.field === "city") {
      return answers.city.trim() || t("client.onboarding.notSet", "Not answered");
    }
    const option = (OPTIONS_BY_FIELD[stepMeta.field] || []).find(
      (item) => item.value === answers[stepMeta.field],
    );
    return option
      ? optionLabel(option, t)
      : t("client.onboarding.notSet", "Not answered");
  };

  if (loading) return <OnboardingSkeleton t={t} />;

  if (loadFailed) {
    return (
      <div className="min-h-screen bg-paper text-ink-900">
        <header className="border-b border-paper-line bg-paper">
          <div className="mx-auto flex max-w-[1120px] items-center justify-between px-4 py-3 sm:px-6">
            <Link
              to="/"
              className="rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
              aria-label={t("public.nav.homeAria", "Germany Assist home")}
            >
              <BrandLogo />
            </Link>
            <div className="flex items-center gap-2">
              <LanguageSwitcher compact />
              <ThemeToggle />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[720px] px-4 py-12 sm:px-6">
          <ErrorState
            message={t(
              "client.onboarding.loadError",
              "We could not load your answers. Check your connection and try again.",
            )}
            onRetry={() => setReloadKey((key) => key + 1)}
          />
          <div className="mt-4">
            <Link
              to="/dashboard"
              className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-medium text-ink-600 hover:bg-brand-50 hover:text-brand-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              {t("client.onboarding.backToDashboard", "Back to dashboard")}
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const progress = Math.round(((step + 1) / STEPS.length) * 100);
  const answerHint = t(
    "client.onboarding.pickHint",
    "Choose one option to continue.",
  );

  return (
    <div className="min-h-screen bg-paper text-ink-900">
      <header className="border-b border-paper-line bg-paper">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
            aria-label={t("public.nav.homeAria", "Germany Assist home")}
          >
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            <ThemeToggle />
            <Link
              to="/dashboard"
              className="hidden min-h-11 items-center rounded-full px-3 text-[13px] font-medium text-ink-600 hover:bg-brand-50 hover:text-brand-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 sm:inline-flex"
            >
              {t("client.onboarding.skip", "Skip for now")}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1120px] gap-8 px-4 pb-16 pt-8 sm:px-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-12 lg:pt-14">
        <aside>
          <p className="eyebrow">
            <Sparkles size={12} aria-hidden="true" />
            {t("client.onboarding.eyebrow", "Your move to Germany")}
          </p>
          <h1 className="mt-4 font-display text-[32px] leading-[1.04] tracking-[-0.02em] text-ink-950 sm:text-[38px] lg:text-[42px]">
            {t("client.onboarding.title", "Let's plan your move.")}
          </h1>
          <p className="mt-4 max-w-[36ch] text-[14px] leading-relaxed text-ink-600">
            {t(
              "client.onboarding.intro",
              "Six short questions about where you are and where you want to go. You can change any answer later.",
            )}
          </p>

          <ol className="mt-8 hidden gap-1 lg:grid">
            {STEPS.map((stepMeta, index) => {
              const done = index < step;
              const active = index === step;
              const label = t(stepMeta.labelKey, stepMeta.label);
              const content = (
                <>
                  <span
                    className={cx(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[10px]",
                      done
                        ? "border-solid bg-solid text-on-solid"
                        : active
                          ? "border-brand-700 text-brand-800"
                          : "border-ink-200 text-ink-400",
                    )}
                    aria-hidden="true"
                  >
                    {done ? <Check size={12} strokeWidth={3} /> : index + 1}
                  </span>
                  <span
                    className={cx(
                      "text-[13px]",
                      active
                        ? "font-semibold text-ink-950"
                        : done
                          ? "text-ink-600"
                          : "text-ink-400",
                    )}
                  >
                    {label}
                  </span>
                </>
              );
              return (
                <li key={stepMeta.field}>
                  {done ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSaveError("");
                        setStep(index);
                      }}
                      className="flex w-full min-h-11 items-center gap-3 rounded-xl px-2 text-left transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                    >
                      {content}
                    </button>
                  ) : (
                    <div
                      className={cx(
                        "flex min-h-11 items-center gap-3 rounded-xl px-2",
                        active && "bg-white",
                      )}
                      aria-current={active ? "step" : undefined}
                    >
                      {content}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </aside>

        <Card as="div" className="self-start overflow-hidden">
          <div className="border-b border-paper-line px-5 py-4 sm:px-7">
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-500">
                {t("client.onboarding.progressLabel", "Step {current} of {total}", {
                  current: step + 1,
                  total: STEPS.length,
                })}
              </p>
              <p className="text-[12px] text-ink-500">
                {isSummary
                  ? t("client.onboarding.summaryLabel", "Review")
                  : t(current.labelKey, current.label)}
              </p>
            </div>
            <div
              className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink-100"
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={STEPS.length}
              aria-valuenow={step + 1}
              aria-label={t(
                "client.onboarding.progressAria",
                "Onboarding progress",
              )}
            >
              <div
                className="h-full rounded-full bg-solid transition-[width] duration-300 motion-reduce:transition-none"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="px-5 py-6 sm:px-7 sm:py-7">
            <h2
              id="onboarding-step-heading"
              ref={headingRef}
              tabIndex={-1}
              className="text-[22px] font-medium leading-snug tracking-[-0.01em] text-ink-950 outline-none sm:text-[25px]"
            >
              {isSummary
                ? t("client.onboarding.summaryTitle", "Check your answers")
                : t(current.questionKey, current.question)}
            </h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">
              {isSummary
                ? t(
                    "client.onboarding.finishHint",
                    "Change anything that is out of date, then save to open your dashboard.",
                  )
                : t(current.helpKey, current.help)}
            </p>

            {wasCompleted && isSummary && completedAt && (
              <p className="mt-4 rounded-xl border border-paper-line bg-paper-subtle px-4 py-3 text-[12.5px] leading-relaxed text-ink-600">
                {t(
                  "client.onboarding.savedNotice",
                  "You saved these answers on {date}. Update anything that has changed.",
                  { date: formatDate(completedAt) },
                )}
              </p>
            )}

            {isSummary ? (
              <div className="mt-6 grid gap-6">
                <Field
                  label={t("client.onboarding.cityLabel", "City")}
                  hint={t(
                    "client.onboarding.cityHint",
                    "Optional. For example Berlin or Munich.",
                  )}
                >
                  <Input
                    type="text"
                    name="city"
                    value={answers.city}
                    maxLength={120}
                    autoComplete="address-level2"
                    placeholder={t(
                      "client.onboarding.cityPlaceholder",
                      "Berlin",
                    )}
                    onChange={(event) => setAnswer("city", event.target.value)}
                  />
                </Field>

                <dl className="divide-y divide-ink-100 overflow-hidden rounded-2xl border border-paper-line">
                  {STEPS.slice(0, LAST_STEP).map((stepMeta, index) => (
                    <div
                      key={stepMeta.field}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <dt className="meta">
                          {t(stepMeta.labelKey, stepMeta.label)}
                        </dt>
                        <dd className="mt-0.5 text-[14px] text-ink-950">
                          {summaryValue(index)}
                        </dd>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSaveError("");
                          setReturnToSummary(true);
                          setStep(index);
                        }}
                        className="inline-flex min-h-11 items-center rounded-full px-3 text-[12.5px] font-medium text-brand-800 hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900"
                      >
                        {t("client.onboarding.change", "Change")}
                      </button>
                    </div>
                  ))}
                </dl>
              </div>
            ) : current.field === "germanLevel" ||
              current.field === "englishLevel" ? (
              <fieldset className="mt-6 min-w-0">
                <legend className="sr-only">
                  {t(current.questionKey, current.question)}
                </legend>
                <LevelChoice
                  options={OPTIONS_BY_FIELD[current.field]}
                  field={current.field}
                  value={answers[current.field]}
                  onChange={(value) => setAnswer(current.field, value)}
                  t={t}
                />
              </fieldset>
            ) : (
              <fieldset className="mt-6 min-w-0">
                <legend className="sr-only">
                  {t(current.questionKey, current.question)}
                </legend>
                <StepChoice
                  options={OPTIONS_BY_FIELD[current.field]}
                  field={current.field}
                  value={answers[current.field]}
                  onChange={(value) => setAnswer(current.field, value)}
                  t={t}
                />
              </fieldset>
            )}

            {saveError && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12.5px] leading-relaxed text-rose-800"
              >
                {saveError}
              </div>
            )}

            <div className="mt-7 flex flex-col-reverse gap-3 border-t border-paper-line pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                {step > 0 ? (
                  <Button
                    variant="secondary"
                    icon={ArrowLeft}
                    onClick={goBack}
                    disabled={saving}
                  >
                    {t("client.onboarding.back", "Back")}
                  </Button>
                ) : (
                  <span className="inline-flex min-h-11 items-center gap-1.5 text-[12.5px] text-ink-500">
                    <Pencil size={13} aria-hidden="true" />
                    {t(
                      "client.onboarding.whereYouAre",
                      "Answers stay editable.",
                    )}
                  </span>
                )}
              </div>

              <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
                {!isSummary && !canContinue && (
                  <p className="text-[12px] text-ink-500 sm:mr-1">
                    {answerHint}
                  </p>
                )}
                <Button
                  type="submit"
                  icon={isSummary ? Check : ArrowRight}
                  loading={saving}
                  disabled={!isSummary && !canContinue}
                >
                  {saving ? (
                    t("client.onboarding.saving", "Saving…")
                  ) : isSummary ? (
                    t("client.onboarding.save", "Save and go to dashboard")
                  ) : returnToSummary ? (
                    t("client.onboarding.backToSummary", "Back to summary")
                  ) : (
                    t("client.onboarding.continue", "Continue")
                  )}
                </Button>
              </div>
            </div>
          </form>
        </Card>
      </main>
    </div>
  );
}
