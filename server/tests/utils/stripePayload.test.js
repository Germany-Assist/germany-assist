import test, { describe } from "node:test";
import assert from "node:assert/strict";
import sinon from "sinon";
import { Op } from "sequelize";
import db from "../../src/database/index.js";
import stripeServices from "../../src/services/stripe.service.js";
import {
  minimizeStripePayload,
  isMinimizedStripePayload,
} from "../../src/database/models/stripe_event.js";
import { getRetentionConfig } from "../../src/modules/retention/retention.config.js";
import { runRetentionSweep } from "../../src/modules/retention/retention.service.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = new Date("2026-12-17T12:00:00.000Z");
const ago = (days) => new Date(NOW.getTime() - days * DAY_MS);

function rawStripeEvent() {
  return {
    id: "evt_raw_1",
    object: "event",
    api_version: "2024-06-20",
    created: 1700000000,
    livemode: false,
    type: "payment_intent.succeeded",
    data: {
      object: {
        id: "pi_raw_1",
        object: "payment_intent",
        amount: 4500,
        amount_received: 4500,
        currency: "eur",
        status: "succeeded",
        receipt_email: "customer@example.com",
        client_secret: "pi_secret",
        latest_charge: { id: "ch_1", billing_details: { name: "Customer" } },
        metadata: {
          userId: "42",
          serviceId: "7",
          serviceProviderId: "9",
          relatedId: "3",
          relatedType: "timeline",
          orderId: "88",
          orderAmountEuros: "45",
          creditAppliedEuros: "0",
          creditReservationRef: "res-1",
          timelineEndDate: "2026-01-01",
          deliveryDays: "7",
          email: "customer@example.com",
          note: "sensitive free text",
        },
      },
    },
  };
}

describe("stripe payload minimisation", () => {
  test("minimizeStripePayload keeps only reconciliation/idempotency references", () => {
    const raw = rawStripeEvent();
    const minimized = minimizeStripePayload(raw);

    assert.equal(minimized.id, "evt_raw_1");
    assert.equal(minimized.type, "payment_intent.succeeded");
    assert.equal(minimized.created, 1700000000);
    assert.equal(minimized.livemode, false);
    assert.equal(minimized.api_version, undefined);
    assert.equal(minimized.data.object.id, "pi_raw_1");
    assert.equal(minimized.data.object.status, "succeeded");
    assert.equal(minimized.data.object.amount, 4500);
    assert.equal(minimized.data.object.amount_received, 4500);
    assert.equal(minimized.data.object.currency, "eur");
    assert.equal(minimized.data.object.receipt_email, undefined);
    assert.equal(minimized.data.object.client_secret, undefined);
    assert.equal(minimized.data.object.latest_charge, undefined);
    assert.deepEqual(minimized.data.object.metadata, {
      userId: "42",
      serviceId: "7",
      serviceProviderId: "9",
      orderId: "88",
      orderAmountEuros: "45",
      creditAppliedEuros: "0",
      creditReservationRef: "res-1",
      relatedId: "3",
      relatedType: "timeline",
      timelineEndDate: "2026-01-01",
      deliveryDays: "7",
    });
    assert.equal(minimized.data.object.metadata.email, undefined);
    assert.equal(minimized.data.object.metadata.note, undefined);
  });

  test("minimizeStripePayload uses fallbacks and drops unknown metadata", () => {
    const minimized = minimizeStripePayload(
      { data: { object: { metadata: { unknown: "x" } } } },
      { id: "evt_fallback", type: "payment_intent.created", objectId: "pi_fallback" },
    );
    assert.equal(minimized.id, "evt_fallback");
    assert.equal(minimized.type, "payment_intent.created");
    assert.equal(minimized.data.object.id, "pi_fallback");
    assert.equal(minimized.data.object.metadata, undefined);
  });

  test("isMinimizedStripePayload distinguishes raw and already minimized payloads", () => {
    const raw = rawStripeEvent();
    const minimized = minimizeStripePayload(raw);
    assert.equal(isMinimizedStripePayload(raw), false);
    assert.equal(isMinimizedStripePayload(minimized), true);
    assert.equal(isMinimizedStripePayload(null), false);
    assert.equal(
      isMinimizedStripePayload({
        ...minimized,
        data: {
          object: {
            ...minimized.data.object,
            metadata: { ...minimized.data.object.metadata, email: "x@example.com" },
          },
        },
      }),
      false,
    );
  });

  test("createStripeEvent stores only the minimized payload", async () => {
    const createStub = sinon.stub(db.StripeEvent, "create").resolves({});
    try {
      const raw = rawStripeEvent();
      const t = { id: "tx" };
      await stripeServices.createStripeEvent(raw, "processing", t);

      assert.ok(createStub.calledOnce);
      const [values, options] = createStub.firstCall.args;
      assert.equal(values.id, "evt_raw_1");
      assert.equal(values.type, "payment_intent.succeeded");
      assert.equal(values.objectId, "pi_raw_1");
      assert.equal(values.status, "processing");
      assert.deepEqual(values.payload, minimizeStripePayload(raw));
      assert.notEqual(values.payload, raw);
      assert.equal(
        JSON.stringify(values.payload).includes("customer@example.com"),
        false,
      );
      assert.equal(JSON.stringify(values.payload).includes("pi_secret"), false);
      assert.deepEqual(options, { transaction: t });
    } finally {
      createStub.restore();
    }
  });
});

describe("stripe payload retention stripping", () => {
  function createFakeStripeEventModel(rows) {
    const model = {
      rows: rows.map((row) => ({ ...row })),
      updateCalls: [],
      async findAll() {
        return model.rows.slice();
      },
      async update(values, options = {}) {
        model.updateCalls.push({ values, options });
        const idValue = options?.where?.id;
        let ids = [];
        if (idValue && typeof idValue === "object" && Op.in in idValue) {
          ids = idValue[Op.in];
        } else if (idValue !== undefined) {
          ids = [idValue];
        }
        const idStrings = new Set(ids.map(String));
        let count = 0;
        model.rows = model.rows.map((row) => {
          if (!idStrings.has(String(row.id))) return row;
          count += 1;
          return { ...row, ...values };
        });
        return [count];
      },
    };
    return model;
  }

  test("strips old raw payloads, leaves recent rows and is idempotent", async () => {
    const rawOld = rawStripeEvent();
    const rawNew = {
      ...rawStripeEvent(),
      id: "evt_new",
      data: {
        object: { ...rawStripeEvent().data.object, id: "pi_new" },
      },
    };
    const minimalOld = minimizeStripePayload({
      ...rawStripeEvent(),
      id: "evt_min_old",
      data: {
        object: { ...rawStripeEvent().data.object, id: "pi_min_old" },
      },
    });
    const model = createFakeStripeEventModel([
      {
        id: "evt_old",
        type: "payment_intent.succeeded",
        objectId: "pi_raw_1",
        createdAt: ago(100),
        payload: rawOld,
      },
      {
        id: "evt_min_old",
        type: "payment_intent.succeeded",
        objectId: "pi_min_old",
        createdAt: ago(100),
        payload: minimalOld,
      },
      {
        id: "evt_new",
        type: "payment_intent.succeeded",
        objectId: "pi_new",
        createdAt: ago(10),
        payload: rawNew,
      },
    ]);

    const dry = await runRetentionSweep({
      now: NOW,
      dryRun: true,
      models: { StripeEvent: model },
      config: getRetentionConfig({}),
      categories: ["stripe_event_payloads"],
    });
    assert.equal(dry.stripe_event_payloads.found, 1);
    assert.equal(dry.stripe_event_payloads.anonymized, 0);
    assert.equal(dry.stripe_event_payloads.dryRun, true);
    assert.equal(model.updateCalls.length, 0);

    const first = await runRetentionSweep({
      now: NOW,
      dryRun: false,
      models: { StripeEvent: model },
      config: getRetentionConfig({}),
      categories: ["stripe_event_payloads"],
    });
    assert.deepEqual(first.stripe_event_payloads, {
      found: 1,
      deleted: 0,
      anonymized: 1,
      skipped: 0,
      dryRun: false,
    });
    assert.equal(model.updateCalls.length, 1);
    const oldRow = model.rows.find((row) => row.id === "evt_old");
    assert.equal(isMinimizedStripePayload(oldRow.payload), true);
    assert.equal(
      JSON.stringify(oldRow.payload).includes("customer@example.com"),
      false,
    );
    const newRow = model.rows.find((row) => row.id === "evt_new");
    assert.equal(newRow.payload.data.object.receipt_email, "customer@example.com");

    const second = await runRetentionSweep({
      now: NOW,
      dryRun: false,
      models: { StripeEvent: model },
      config: getRetentionConfig({}),
      categories: ["stripe_event_payloads"],
    });
    assert.equal(second.stripe_event_payloads.found, 0);
    assert.equal(second.stripe_event_payloads.anonymized, 0);
    assert.equal(model.updateCalls.length, 1);
  });
});
