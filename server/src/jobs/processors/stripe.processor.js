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
import safetyEmissionService from "../../modules/safety/safetyEmission.service.js";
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

function toAmount(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.round(numeric * 100) / 100;
}

async function refundUnavailablePayment(pi, { reasonKey, metadataReason }) {
  try {
    await stripeUtils.createRefund({
      paymentIntentId: pi.id,
      reason: "requested_by_customer",
      metadata: { reason: metadataReason },
      idempotencyKey: `${reasonKey}-${pi.id}-refund`,
    });
  } catch (refundError) {
    errorLogger(`Automatic refund failed for ${pi.id}:`, refundError);
  }
}

function validateCreditReservation(reservation, { ids, pi, metadata, creditApplied }) {
  if (!reservation) return { ok: false, reason: "missing_reservation" };
  // Platform credit is EUR-denominated; a non-EUR presentment cannot be
  // reconciled against a EUR credit hold, so that combination fails closed.
  // Zero-credit reservations are fine: the same numeric amount is charged in
  // the presentment currency, so the amount checks below still apply.
  const presentmentCurrency = String(pi.currency || "eur").toLowerCase();
  if (presentmentCurrency !== "eur" && creditApplied > 0) {
    return { ok: false, reason: "currency_mismatch" };
  }
  if (Number(reservation.userId) !== Number(ids.userId)) {
    return { ok: false, reason: "reservation_user_mismatch" };
  }
  if (reservation.status !== "reserved") {
    return { ok: false, reason: `reservation_${reservation.status}` };
  }
  if (
    reservation.expiresAt &&
    new Date(reservation.expiresAt).getTime() <= Date.now()
  ) {
    return { ok: false, reason: "reservation_expired" };
  }
  if (reservation.paymentIntentId && reservation.paymentIntentId !== pi.id) {
    return { ok: false, reason: "reservation_payment_intent_mismatch" };
  }
  const snapshot = reservation.metadata?.checkout || {};
  if (
    Number(snapshot.serviceId) !== Number(ids.serviceId) ||
    Number(snapshot.optionId) !== Number(ids.relatedId) ||
    snapshot.relatedType !== ids.relatedType ||
    Number(snapshot.serviceProviderId) !== Number(ids.serviceProviderId)
  ) {
    return { ok: false, reason: "reservation_checkout_mismatch" };
  }
  const reservedAmount = toAmount(reservation.amountEuros);
  if (Math.abs(reservedAmount - creditApplied) > 0.005) {
    return { ok: false, reason: "reservation_amount_mismatch" };
  }
  const fullPrice = Number(snapshot.orderAmountEuros);
  if (!Number.isFinite(fullPrice) || fullPrice < 0) {
    return { ok: false, reason: "reservation_order_amount_invalid" };
  }
  const expectedOrderCents = Math.round(fullPrice * 100);
  if (
    metadata.orderAmountEuros !== undefined &&
    Math.round(Number(metadata.orderAmountEuros) * 100) !== expectedOrderCents
  ) {
    return { ok: false, reason: "order_amount_mismatch" };
  }
  const expectedCashCents = Math.max(
    expectedOrderCents - Math.round(reservedAmount * 100),
    0,
  );
  if (Number(pi.amount) !== expectedCashCents) {
    return { ok: false, reason: "payment_amount_mismatch" };
  }
  return { ok: true };
}

async function releaseReservationFromEvent(metadata, transaction, reason) {
  const reference = metadata?.creditReservationRef
    ? String(metadata.creditReservationRef)
    : null;
  const userId = toPositiveInt(metadata?.userId);
  if (!reference || !userId) return null;
  const reservation = await ledgerService.lockCreditReservation({
    reference,
    userId,
    transaction,
  });
  if (!reservation) return null;
  if (reservation.status !== "reserved") return reservation;
  return ledgerService.releaseCreditReservation({
    reservation,
    userId,
    reason,
    transaction,
  });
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
          const pi = event.data.object || {};
          // Currency the client was actually charged in (Stripe returns the
          // lowercase ISO code). The ledger stays EUR-denominated regardless.
          const presentmentCurrency = String(pi.currency || "eur").toLowerCase();
          if (!metadata) {
            throw new Error(`Missing metadata for Stripe event: ${event.id}`);
          }
          const ids = parseCheckoutMetadata(metadata, event.id);
          // A non-EUR presentment can only be booked when the server-built
          // checkout metadata carries the EUR order price; otherwise the EUR
          // ledger amount cannot be derived, so fail closed and refund.
          if (
            presentmentCurrency !== "eur" &&
            metadata.orderAmountEuros === undefined
          ) {
            errorLogger(
              `PaymentIntent ${pi.id} was charged in ${presentmentCurrency} without a EUR order amount; refunding`,
            );
            await refundUnavailablePayment(pi, {
              reasonKey: "presentment-currency",
              metadataReason: "presentment_currency_unverified",
            });
            break;
          }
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
          let service;
          try {
            const enrollment = await orderService.assertCanEnroll({
              serviceId: ids.serviceId,
              optionId: ids.relatedId,
              type: ids.relatedType,
              userId: ids.userId,
              transaction: t,
            });
            service = enrollment.service;
          } catch (error) {
            errorLogger(
              `Enrollment check failed after payment for ${pi.id}; refunding`,
              error,
            );
            await refundUnavailablePayment(pi, {
              reasonKey: "enrollment",
              metadataReason: "enrollment_unavailable",
            });
            break;
          }
          if (
            service &&
            Number(service.serviceProviderId) !== Number(ids.serviceProviderId)
          ) {
            errorLogger(
              `Checkout metadata provider mismatch for ${pi.id}; refunding`,
            );
            await refundUnavailablePayment(pi, {
              reasonKey: "checkout-metadata",
              metadataReason: "checkout_metadata_invalid",
            });
            break;
          }

          const requestedCredit = toAmount(metadata.creditAppliedEuros);
          const reservationRef = metadata.creditReservationRef
            ? String(metadata.creditReservationRef)
            : null;
          let reservation = null;
          let creditApplied = 0;
          if (requestedCredit > 0 || reservationRef) {
            if (!reservationRef) {
              errorLogger(
                `PaymentIntent ${pi.id} claims credit without a server reservation; refunding`,
              );
              await refundUnavailablePayment(pi, {
                reasonKey: "credit-reservation",
                metadataReason: "credit_unavailable",
              });
              break;
            }
            reservation = await ledgerService.lockCreditReservation({
              reference: reservationRef,
              userId: ids.userId,
              transaction: t,
            });
            const validation = validateCreditReservation(reservation, {
              ids,
              pi,
              metadata,
              creditApplied: requestedCredit,
            });
            if (!validation.ok) {
              errorLogger(
                `Credit reservation rejected for ${pi.id}: ${validation.reason}`,
              );
              if (
                reservation &&
                Number(reservation.userId) === Number(ids.userId) &&
                reservation.status === "reserved"
              ) {
                await ledgerService.releaseCreditReservation({
                  reservation,
                  userId: ids.userId,
                  reason: `invalid:${validation.reason}`,
                  transaction: t,
                });
              }
              await refundUnavailablePayment(pi, {
                reasonKey: "credit-reservation",
                metadataReason: "credit_unavailable",
              });
              break;
            }
            creditApplied = toAmount(reservation.amountEuros);
            if (creditApplied > 0) {
              // Final guard: even if something debited the ledger outside the
              // reservation flow, never book a negative client balance.
              const rawBalance = await ledgerService.getRawClientBalance(
                ids.userId,
                t,
              );
              if (rawBalance + 0.005 < creditApplied) {
                errorLogger(
                  `Insufficient ledger credit for reservation ${reservation.reference}`,
                );
                await ledgerService.releaseCreditReservation({
                  reservation,
                  userId: ids.userId,
                  reason: "insufficient_credit",
                  transaction: t,
                });
                await refundUnavailablePayment(pi, {
                  reasonKey: "credit-reservation",
                  metadataReason: "credit_unavailable",
                });
                break;
              }
            }
          }

          const now = new Date();
          const dueAt =
            ids.relatedType === "timeline" && metadata.timelineEndDate
              ? new Date(metadata.timelineEndDate)
              : metadata.deliveryDays !== undefined
                ? addDays(now, Number(metadata.deliveryDays) || 0)
                : null;
          const reservationOrderEuros = reservation
            ? Number(reservation.metadata?.checkout?.orderAmountEuros)
            : null;
          // EUR cash amount booked to the ledger. EUR charges book the Stripe
          // amount directly; a non-EUR presentment books the EUR order price
          // minus the EUR credit, because pi.amount is denominated in the
          // presentment currency. The presentment columns keep what the client
          // actually paid for later FX reconciliation.
          let cashCentsEur = pi.amount;
          if (presentmentCurrency !== "eur") {
            cashCentsEur = Math.max(
              Math.round(Number(metadata.orderAmountEuros) * 100) -
                Math.round(creditApplied * 100),
              0,
            );
          }
          const orderData = {
            amount:
              reservation &&
              Number.isFinite(reservationOrderEuros)
                ? Math.round(reservationOrderEuros * 100)
                : metadata.orderAmountEuros !== undefined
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
            presentmentAmount:
              pi.amount === undefined || pi.amount === null
                ? null
                : Math.round(Number(pi.amount)),
            presentmentCurrency,
          };
          const order = await orderRepository.createOrder(orderData, t);
          if (reservation) {
            await ledgerService.markCreditReservationConsumed(reservation, {
              transaction: t,
              orderId: order.id,
              paymentIntentId: pi.id,
            });
          }
          await ledgerService.recordCheckout(
            {
              order,
              cashCents: cashCentsEur,
              creditAppliedEuros: creditApplied,
              reservation,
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
          // ADR 0013 Layer 1: signup-to-purchase velocity signal.
          await safetyEmissionService.recordOrderCreatedSignal({
            order,
            transaction: t,
          });
          notifyOrderData = orderNotificationPayload(order);
          break;
        }
        case STRIPE_EVENTS.PAYMENT_FAILED: {
          debugLogger(`Payment Failed: ${event.id}`);
          await releaseReservationFromEvent(metadata, t, "payment_failed");
          break;
        }
        case STRIPE_EVENTS.PAYMENT_CANCELED: {
          debugLogger(`Payment Canceled: ${event.id}`);
          await releaseReservationFromEvent(metadata, t, "payment_canceled");
          break;
        }
        case STRIPE_EVENTS.CHARGE_DISPUTE_CREATED: {
          // ADR 0013 Layer 1: chargeback signal (individual record + spike
          // marker when the provider reaches the configured threshold).
          infoLogger(`Charge dispute received: ${event.id}`);
          await safetyEmissionService.recordChargebackSignal({
            paymentIntentId: event.data.object?.payment_intent || null,
            eventId: event.id,
            transaction: t,
          });
          break;
        }
        case STRIPE_EVENTS.TRANSFER_CREATED:
        case STRIPE_EVENTS.TRANSFER_REVERSED:
        case STRIPE_EVENTS.PAYOUT_PAID:
        case STRIPE_EVENTS.PAYOUT_FAILED:
        case STRIPE_EVENTS.ACCOUNT_UPDATED: {
          // Wired for the staging test environment so Connect/payout events
          // are recorded and acknowledged. Transfer/payout side effects on
          // withdrawals arrive with the automated-payouts phase.
          infoLogger(`Recorded stripe event ${event.id} (${event.type})`);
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
