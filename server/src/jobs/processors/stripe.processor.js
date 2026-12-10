import { sequelize } from "../../configs/database.js";
import db from "../../database/index.js";
import {
  AUDIT_LOGS_CONSTANTS,
  NOTIFICATION_EVENTS,
  STRIPE_EVENTS,
} from "../../configs/constants.js";
import { debugLogger, errorLogger, infoLogger } from "../../utils/loggers.js";
import stripeServices from "../../services/stripe.service.js";
import notificationQueue from "../queues/notification.queue.js";
import orderRepository from "../../modules/order/order.repository.js";
import orderService from "../../modules/order/order.services.js";
import ledgerService from "../../services/ledger.service.js";
import stripeUtils from "../../utils/stripe.util.js";
import auditLogsRepository from "../../modules/auditLogs/auditLogs.repository.js";
import { ACCEPTANCE_WINDOW_DAYS } from "../../configs/serverConfig.js";

function addDays(date, days) {
  return new Date(new Date(date).getTime() + days * 24 * 60 * 60 * 1000);
}

function toPositiveInt(value) {
  if (value === undefined || value === null || value === "") return null;
  const numeric = Number(value);
  return Number.isInteger(numeric) && numeric > 0 ? numeric : null;
}

// Stripe metadata is always stored as strings. Coerce once, and fail loudly if
// a required id is missing rather than inserting NaN/string ids into the order.
function parseCheckoutMetadata(metadata, eventId) {
  const relatedType = metadata.relatedType;
  const parsed = {
    serviceId: toPositiveInt(metadata.serviceId),
    userId: toPositiveInt(metadata.userId),
    serviceProviderId: toPositiveInt(metadata.serviceProviderId),
    relatedId: toPositiveInt(metadata.relatedId),
    relatedType,
  };
  if (
    !parsed.serviceId ||
    !parsed.userId ||
    !parsed.serviceProviderId ||
    !parsed.relatedId ||
    !["timeline", "oneTime"].includes(relatedType)
  ) {
    throw new Error(
      `Invalid checkout metadata for Stripe event ${eventId}: ${JSON.stringify(metadata)}`,
    );
  }
  return parsed;
}

function orderNotificationPayload(order) {
  return {
    orderId: order.id,
    userId: order.userId,
    serviceId: order.serviceId,
    serviceProviderId: order.serviceProviderId,
    relatedType: order.relatedType,
    relatedId: order.relatedId,
    amount: Number(order.amount) || 0,
  };
}

export async function stripeProcessor(job) {
  const startTime = Date.now();
  const event = job.data.event;
  const eventId = event.id;
  try {
    const stripeEvent = await stripeServices.getStripeEvent(eventId);
    if (stripeEvent?.status === "processed") {
      infoLogger(`Event ${eventId} already processed, skipping`);
      return;
    }
    const metadata = event.data.object?.metadata;
    const t = await sequelize.transaction();
    let notifyOrderData = null;
    try {
      // Lock the event row (or claim it) so two workers receiving the same
      // delivery cannot both create an order.
      const currentEvent = await db.StripeEvent.findByPk(eventId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (currentEvent?.status === "processed") {
        infoLogger(`Event ${eventId} already processed, skipping`);
        await t.rollback();
        return;
      }
      if (currentEvent) {
        await stripeServices.updateStripeEvent(eventId, "processing", t);
      } else {
        await stripeServices.createStripeEvent(event, "processing", t);
      }

      switch (event.type) {
        case STRIPE_EVENTS.PAYMENT_CREATED: {
          infoLogger(`Recorded stripe event ${event.id}`);
          break;
        }
        case STRIPE_EVENTS.PAYMENT_SUCCESS: {
          const pi = event.data.object;
          if (!metadata) {
            throw new Error(`Missing metadata for Stripe event: ${event.id}`);
          }
          const ids = parseCheckoutMetadata(metadata, event.id);
          const existingOrder =
            await orderRepository.findOrderByPaymentIntentId(pi.id, t);
          if (existingOrder) {
            infoLogger(
              `Order for PaymentIntent ${pi.id} already exists, skipping`,
            );
            break;
          }
          // Re-check capacity/deadline under the transaction: a cohort can sell
          // out between intent creation and webhook confirmation. If it fails,
          // refund the card instead of taking money without an order.
          try {
            await orderService.assertCanEnroll({
              serviceId: ids.serviceId,
              optionId: ids.relatedId,
              type: ids.relatedType,
              userId: ids.userId,
              transaction: t,
            });
          } catch (error) {
            errorLogger(
              `Enrollment check failed after payment for ${pi.id}; refunding`,
              error,
            );
            try {
              await stripeUtils.createRefund({
                paymentIntentId: pi.id,
                reason: "requested_by_customer",
                metadata: { reason: "enrollment_unavailable" },
                idempotencyKey: `enrollment-${pi.id}-refund`,
              });
            } catch (refundError) {
              errorLogger(`Automatic refund failed for ${pi.id}:`, refundError);
            }
            break;
          }
          const now = new Date();
          const dueAt =
            ids.relatedType === "timeline" && metadata.timelineEndDate
              ? new Date(metadata.timelineEndDate)
              : metadata.deliveryDays !== undefined
                ? addDays(now, Number(metadata.deliveryDays) || 0)
                : null;
          const orderData = {
            amount:
              metadata.orderAmountEuros !== undefined
                ? Math.round(Number(metadata.orderAmountEuros) * 100)
                : pi.amount,
            status: "pending_acceptance",
            acceptanceDeadline: addDays(now, ACCEPTANCE_WINDOW_DAYS),
            dueAt,
            userId: ids.userId,
            serviceId: ids.serviceId,
            relatedId: ids.relatedId,
            relatedType: ids.relatedType,
            serviceProviderId: ids.serviceProviderId,
            stripePaymentIntentId: pi.id,
            currency: "eur",
          };
          const order = await orderRepository.createOrder(orderData, t);
          await ledgerService.recordCheckout(
            {
              order,
              cashCents: pi.amount,
              creditAppliedEuros: Number(metadata.creditAppliedEuros) || 0,
            },
            t,
          );
          const logData = {
            orderId: order.id,
            action: AUDIT_LOGS_CONSTANTS.ORDER_CREATE,
            reason: STRIPE_EVENTS.PAYMENT_SUCCESS,
            newValue: order.toJSON(),
            actorType: "system",
          };
          await auditLogsRepository.createNewLogRecord(logData, t);
          notifyOrderData = orderNotificationPayload(order);
          break;
        }
        case STRIPE_EVENTS.PAYMENT_FAILED: {
          debugLogger(`Payment Failed: ${event.id}`);
          break;
        }
        default:
          debugLogger(`Unhandled Stripe event: ${event.type} - ${event.id}`);
      }
      await stripeServices.updateStripeEvent(event.id, "processed", t);
      await t.commit();
      if (notifyOrderData) {
        // The order is committed; a queue outage must not fail the webhook and
        // make the event look unprocessed.
        await notificationQueue
          .add(NOTIFICATION_EVENTS.ORDER.ACTIVE, notifyOrderData)
          .catch((error) =>
            errorLogger("Failed to queue order active notification:", error),
          );
      }
      const processingTime = Date.now() - startTime;
      infoLogger(`Job ${job.id} completed in ${processingTime}ms`);
    } catch (err) {
      if (t && !t.finished) {
        await t.rollback();
      }
      // A concurrent worker may already have claimed this event, or another
      // event may already have created the order for the same PaymentIntent.
      // Postgres reports the losing insert as an aborted transaction (25P02)
      // rather than a unique violation, so check the committed state instead of
      // matching an error class.
      const piId =
        event.type === STRIPE_EVENTS.PAYMENT_SUCCESS
          ? event.data.object?.id
          : null;
      const duplicateOrder = piId
        ? await orderRepository
            .findOrderByPaymentIntentId(piId)
            .catch(() => null)
        : null;
      const processedEvent = await stripeServices
        .getStripeEvent(eventId)
        .catch(() => null);
      if (duplicateOrder || processedEvent?.status === "processed") {
        if (duplicateOrder && processedEvent?.status !== "processed") {
          try {
            const retryTx = await sequelize.transaction();
            await stripeServices.createStripeEvent(
              event,
              "processed",
              retryTx,
            );
            await retryTx.commit();
          } catch (markError) {
            errorLogger(
              `Failed to mark duplicate Stripe event ${eventId} processed:`,
              markError,
            );
          }
        }
        infoLogger(
          `Stripe event ${eventId} was already handled by another worker, skipping`,
        );
        return;
      }
      errorLogger(err);
      throw err;
    }
  } catch (err) {
    errorLogger(`Job ${job.id} failed:`, err);
    throw err;
  }
}
export default stripeProcessor;
