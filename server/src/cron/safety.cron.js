import cron from "node-cron";
import { Op } from "sequelize";
import db from "../database/index.js";
import { errorLogger, infoLogger } from "../utils/loggers.js";
import safetyDetectionService from "../modules/safety/safetyDetection.service.js";
import safetyAlertsService from "../modules/safety/safetyAlerts.service.js";
import safetySignalsService from "../modules/safety/safetySignals.service.js";
import {
  ACTIVE_SIGNAL_STATUSES,
  RULE_KEYS,
  SIGNAL_TYPES,
} from "../modules/safety/safety.constants.js";

/**
 * Trust & Safety schedules (ADR 0013 Layer 2).
 *
 * - Hourly: review bursts, cancellation patterns, velocity anomalies, and
 *   dispatch of in-app/email alerts for freshly emitted signals.
 * - Every 6 hours: risk score recomputation.
 * - Daily: multi-accounting analysis and the 90-day raw-signal purge.
 *
 * Every task swallows its own errors: a cron failure must never crash the API.
 */

const HOUR_MS = 60 * 60 * 1000;

function safeTask(name, fn) {
  return async () => {
    try {
      await fn();
    } catch (error) {
      errorLogger(`safety cron: ${name} failed:`, error);
    }
  };
}

/** Map a signal to the alert rule that governs its notification channels. */
async function ruleForSignal(signal) {
  const metadata = signal.metadata || {};
  switch (signal.signalType) {
    case SIGNAL_TYPES.REVIEW_BURST:
      return safetySignalsService.getRule(RULE_KEYS.REVIEW_BURST);
    case SIGNAL_TYPES.CANCELLATION_AFTER_CHAT:
      return metadata.kind === "cancellation_rate"
        ? safetySignalsService.getRule(RULE_KEYS.CANCELLATION_RATE)
        : safetySignalsService.getRule(RULE_KEYS.POST_CHAT_CANCELLATION_WINDOW);
    case SIGNAL_TYPES.VELOCITY_ANOMALY:
      return metadata.kind === "signup_to_review"
        ? safetySignalsService.getRule(RULE_KEYS.SIGNUP_TO_REVIEW_VELOCITY)
        : safetySignalsService.getRule(RULE_KEYS.SIGNUP_TO_PURCHASE_VELOCITY);
    case SIGNAL_TYPES.CHARGEBACK_SPIKE:
      return safetySignalsService.getRule(RULE_KEYS.CHARGEBACK_THRESHOLD);
    default:
      // contact_share, payment_steering, multi_account, self_dealing: no
      // configurable rule — default in-app notification for all admins.
      return null;
  }
}

/**
 * Hourly: notify admins about signals emitted since the previous run. The
 * notification service dedupes per signal id, so overlapping windows are safe.
 */
export async function dispatchSafetyAlerts() {
  const since = new Date(Date.now() - 70 * 60 * 1000);
  const signals = await db.SafetySignal.findAll({
    where: {
      createdAt: { [Op.gte]: since },
      status: { [Op.in]: ACTIVE_SIGNAL_STATUSES },
    },
    order: [["createdAt", "ASC"]],
    limit: 200,
  });
  let notified = 0;
  for (const signal of signals) {
    const rule = await ruleForSignal(signal);
    const result = await safetyAlertsService.notifySignalCreated(signal, {
      rule,
    });
    if (result?.notified) notified += 1;
  }
  if (signals.length) {
    infoLogger(
      `safety: dispatchSafetyAlerts processed ${signals.length} signal(s), notified ${notified}`,
    );
  }
  return { processed: signals.length, notified };
}

const hourlyDetectionTask = cron.schedule(
  "7 * * * *",
  safeTask("hourlyDetection", async () => {
    await safetyDetectionService.detectReviewBursts();
    await safetyDetectionService.detectCancellationPatterns();
    await safetyDetectionService.detectVelocityAnomalies();
  }),
);

const hourlyAlertDispatchTask = cron.schedule(
  "17 * * * *",
  safeTask("alertDispatch", dispatchSafetyAlerts),
);

const riskScoreTask = cron.schedule(
  "23 */6 * * *",
  safeTask("computeRiskScores", () =>
    safetyDetectionService.computeRiskScores(),
  ),
);

const dailyMultiAccountTask = cron.schedule(
  "37 3 * * *",
  safeTask("detectMultiAccounting", () =>
    safetyDetectionService.detectMultiAccounting(),
  ),
  { timezone: "Europe/Berlin" },
);

const dailyPurgeTask = cron.schedule(
  "47 4 * * *",
  safeTask("purgeOldSignals", () => safetyDetectionService.purgeOldSignals()),
  { timezone: "Europe/Berlin" },
);

const tasks = [
  hourlyDetectionTask,
  hourlyAlertDispatchTask,
  riskScoreTask,
  dailyMultiAccountTask,
  dailyPurgeTask,
];

const safetyCron = {
  stop: () => tasks.forEach((task) => task.stop()),
  tasks,
};

export default safetyCron;
