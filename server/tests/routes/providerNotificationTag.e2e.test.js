import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  inferNotificationFields,
  inferNotificationTag,
} from "../../src/utils/notification.util.js";

describe("provider notification tag inference", () => {
  it("keeps order-completed notifications out of the service-created tag", () => {
    const message =
      'Successfully completed order ABrIL of service "Visa Application Assistance". Your earnings are available in your provider balance after the review window.';
    assert.equal(
      inferNotificationTag(message.toLowerCase(), "orders"),
      "order_completed",
    );
    const fields = inferNotificationFields({
      title: "Order completed",
      message,
      category: "orders",
    });
    assert.equal(fields.category, "orders");
    assert.equal(fields.tag, "order_completed");
  });

  it("still classifies service and order lifecycle events accurately", () => {
    assert.equal(
      inferNotificationTag('your service "visa help" was approved', "orders"),
      "service_approved",
    );
    assert.equal(
      inferNotificationTag('your service "visa help" is under review', "orders"),
      "service_review",
    );
    assert.equal(
      inferNotificationTag("order abcd was cancelled by the client", "orders"),
      "order_cancelled",
    );
    assert.equal(
      inferNotificationTag("a new dispute was opened for order #abcd", "orders"),
      "dispute",
    );
  });
});
