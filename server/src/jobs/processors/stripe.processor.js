import { sequelize } from "../../configs/database.js";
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
      // Record the event before handling it. Without this, events that only
      // update existing rows (for example payment_intent.succeeded) are never
      // stored and a replay can attempt to create the same order twice.
      if (stripeEvent) {
        await stripeServices.updateStripeEvent(event.id, "processing", t);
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
          const existingOrder =
            await orderRepository.findOrderByPaymentIntentId(pi.id);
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
              serviceId: Number(metadata.serviceId),
              optionId: Number(metadata.relatedId),
              type: metadata.relatedType,
              userId: Number(metadata.userId),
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
            metadata.relatedType === "timeline" && metadata.timelineEndDate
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
            userId: metadata.userId,
            serviceId: metadata.serviceId,
            relatedId: metadata.relatedId,
            relatedType: metadata.relatedType,
            serviceProviderId: metadata.serviceProviderId,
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
          notifyOrderData = orderData;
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
        await notificationQueue.add(
          NOTIFICATION_EVENTS.ORDER.ACTIVE,
          notifyOrderData,
        );
      }
      const processingTime = Date.now() - startTime;
      infoLogger(`Job ${job.id} completed in ${processingTime}ms`);
    } catch (err) {
      if (t && !t.finished) {
        await t.rollback();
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
