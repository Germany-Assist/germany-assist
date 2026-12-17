import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js"; // adjust your path

const STRIPE_PAYLOAD_METADATA_KEYS = Object.freeze([
  "userId",
  "serviceId",
  "serviceProviderId",
  "orderId",
  "orderAmountEuros",
  "creditAppliedEuros",
  "creditReservationRef",
  "relatedId",
  "relatedType",
  "timelineEndDate",
  "deliveryDays",
  "reason",
]);

const STRIPE_PAYLOAD_EVENT_KEYS = Object.freeze([
  "id",
  "type",
  "created",
  "livemode",
  "data",
]);

const STRIPE_PAYLOAD_DATA_KEYS = Object.freeze(["object"]);

const STRIPE_PAYLOAD_OBJECT_KEYS = Object.freeze([
  "id",
  "object",
  "status",
  "amount",
  "amount_received",
  "amount_refunded",
  "currency",
  "created",
  "metadata",
]);

const isPlainObject = (value) =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const isScalar = (value) =>
  value === null ||
  typeof value === "string" ||
  typeof value === "number" ||
  typeof value === "boolean";

const pickScalar = (source, keys, target = {}) => {
  if (!isPlainObject(source)) return target;
  for (const key of keys) {
    const value = source[key];
    if (value === undefined || value === null) continue;
    if (!isScalar(value)) continue;
    target[key] = value;
  }
  return target;
};

/**
 * Reduce a Stripe webhook event to the minimal references needed for
 * reconciliation/idempotency: event id/type/created, object id/status/amount/
 * currency plus the allowlisted order/user metadata. Raw payloads (receipt
 * emails, billing details, client secrets, unknown metadata, nested objects)
 * are never stored.
 */
export function minimizeStripePayload(event, fallback = {}) {
  const source = isPlainObject(event) ? event : {};
  const fallbackSource = isPlainObject(fallback) ? fallback : {};
  const rawObject =
    isPlainObject(source.data) && isPlainObject(source.data.object)
      ? source.data.object
      : {};

  const minimized = {};
  const id = source.id ?? fallbackSource.id;
  const type = source.type ?? fallbackSource.type;
  const created = source.created ?? fallbackSource.created;
  const livemode = source.livemode ?? fallbackSource.livemode;
  if (id !== undefined && id !== null) minimized.id = String(id);
  if (type !== undefined && type !== null) minimized.type = String(type);
  if (created !== undefined && created !== null && isScalar(created)) {
    minimized.created = created;
  }
  if (typeof livemode === "boolean") minimized.livemode = livemode;

  const minimizedObject = {};
  const objectId = rawObject.id ?? fallbackSource.objectId;
  if (objectId !== undefined && objectId !== null) {
    minimizedObject.id = String(objectId);
  }
  pickScalar(rawObject, STRIPE_PAYLOAD_OBJECT_KEYS, minimizedObject);
  if (!minimizedObject.status && fallbackSource.status) {
    minimizedObject.status = String(fallbackSource.status);
  }
  if (isPlainObject(rawObject.metadata)) {
    const metadata = {};
    for (const key of STRIPE_PAYLOAD_METADATA_KEYS) {
      const value = rawObject.metadata[key];
      if (value === undefined || value === null) continue;
      if (!isScalar(value)) continue;
      metadata[key] = value;
    }
    if (Object.keys(metadata).length > 0) {
      minimizedObject.metadata = metadata;
    }
  }
  minimized.data = { object: minimizedObject };
  return minimized;
}

/**
 * True when a stored payload already only contains minimized allowlisted
 * fields (so the retention job does not rewrite it again on every run).
 */
export function isMinimizedStripePayload(payload) {
  if (!isPlainObject(payload)) return false;
  if (
    Object.keys(payload).some((key) => !STRIPE_PAYLOAD_EVENT_KEYS.includes(key))
  ) {
    return false;
  }
  if (payload.data !== undefined) {
    if (!isPlainObject(payload.data)) return false;
    if (
      Object.keys(payload.data).some(
        (key) => !STRIPE_PAYLOAD_DATA_KEYS.includes(key),
      )
    ) {
      return false;
    }
    const object = payload.data.object;
    if (object !== undefined) {
      if (!isPlainObject(object)) return false;
      if (
        Object.keys(object).some(
          (key) => !STRIPE_PAYLOAD_OBJECT_KEYS.includes(key),
        )
      ) {
        return false;
      }
      if (object.metadata !== undefined) {
        if (!isPlainObject(object.metadata)) return false;
        if (
          Object.keys(object.metadata).some(
            (key) => !STRIPE_PAYLOAD_METADATA_KEYS.includes(key),
          )
        ) {
          return false;
        }
      }
    }
  }
  return true;
}

class StripeEvent extends Model {}

StripeEvent.init(
  {
    id: {
      type: DataTypes.STRING,
      primaryKey: true,
      allowNull: false,
    },
    type: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    objectId: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    status: {
      type: DataTypes.STRING,
      defaultValue: "pending",
    },
    payload: {
      type: DataTypes.JSON,
      allowNull: false,
    },
    refundId: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    refundStatus: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: "StripeEvent",
    timestamps: true,
  }
);

export default StripeEvent;
