import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { orderStatusEmail } from "../../src/services/email/templates/orderStatusEmail.js";
import serviceStatusEmail from "../../src/services/email/templates/serviceStatusEmail.js";
import { disputeEmail } from "../../src/services/email/templates/disputeTemplate.js";
import { successfulPaymentEmail } from "../../src/services/email/templates/successfulPayment.js";
import baseEmailLayout from "../../src/services/email/templates/baseEmailLayout.js";
import passwordResetTemplate from "../../src/services/email/templates/passwordResetTemplate.js";
import verificationEmailTemplate from "../../src/services/email/templates/verificationEmailTemplate.js";
import { escapeHtml } from "../../src/utils/escapeHtml.util.js";

const XSS_TITLE = `<img src=x onerror="alert('title')">`;
const XSS_ANCHOR = `<a href="https://evil.example/phish">Click me</a>`;

describe("SEC-18: email template escaping", () => {
  test("escapeHtml escapes HTML control characters and tolerates empty values", () => {
    assert.equal(
      escapeHtml(`<a href="x">&'`),
      "&lt;a href=&quot;x&quot;&gt;&amp;&#39;",
    );
    assert.equal(escapeHtml(null), "");
    assert.equal(escapeHtml(undefined), "");
  });

  test("orderStatusEmail escapes all dynamic fields and the layout title", () => {
    const html = orderStatusEmail({
      title: `Order update ${XSS_TITLE}`,
      recipientName: `<script>alert("recipient")</script>`,
      mainMessage: `Please review ${XSS_ANCHOR} & respond`,
      orderId: `<b>ORD-1</b>`,
      serviceTitle: XSS_ANCHOR,
      deadline: `<i>tomorrow</i>`,
      relatedUserEmail: `<img src=x onerror="alert('email')">@evil.test`,
      relatedProviderName: `<a href="https://evil.example/provider">Evil Provider</a>`,
      includeSystemLog: true,
      actionUrl: `https://app.germany-assist.test/order?x=" onclick="alert(1)`,
      actionLabel: `<script>alert("label")</script>`,
    });

    assert.equal(html.includes("<script"), false);
    assert.equal(html.includes("<img"), false);
    assert.equal(html.includes("<b>ORD-1</b>"), false);
    assert.equal(html.includes("<i>tomorrow</i>"), false);
    assert.equal(html.includes('href="https://evil.example'), false);
    assert.ok(html.includes("&lt;a href=&quot;https://evil.example/phish&quot;&gt;Click me&lt;/a&gt;"));
    assert.ok(html.includes("Please review &lt;a href=&quot;https://evil.example/phish&quot;&gt;Click me&lt;/a&gt; &amp; respond"));
    assert.ok(html.includes("Order update &lt;img src=x onerror=&quot;alert(&#39;title&#39;)&quot;&gt;"));
    assert.ok(html.includes("&lt;img src=x onerror=&quot;alert(&#39;email&#39;)&quot;&gt;@evil.test"));
    assert.ok(html.includes("&lt;a href=&quot;https://evil.example/provider&quot;&gt;Evil Provider&lt;/a&gt;"));
    assert.ok(html.includes("&lt;b&gt;ORD-1&lt;/b&gt;"));
    assert.ok(html.includes("href=\"https://app.germany-assist.test/order?x=&quot; onclick=&quot;alert(1)\""));
  });

  test("base layout escapes dynamic title in head and heading", () => {
    const html = baseEmailLayout({
      title: XSS_TITLE,
      content: "<p>Body</p>",
    });
    assert.equal(html.includes("<img"), false);
    assert.ok(
      html.includes(
        "<title>&lt;img src=x onerror=&quot;alert(&#39;title&#39;)&quot;&gt;</title>",
      ),
    );
    assert.ok(
      html.includes(
        "<h2 style=\"color:#333; margin-top:0;\">&lt;img src=x onerror=&quot;alert(&#39;title&#39;)&quot;&gt;</h2>",
      ),
    );
  });

  test("serviceStatusEmail escapes provider and service fields", () => {
    const html = serviceStatusEmail({
      title: `Service ${XSS_TITLE}`,
      recipientName: `<script>alert("provider")</script>`,
      mainMessage: `Service ${XSS_ANCHOR} reviewed`,
      serviceId: `<b>svc-1</b>`,
      serviceTitle: XSS_ANCHOR,
      status: `<i>Approved</i>`,
      includeSystemLog: true,
    });
    assert.equal(html.includes("<script"), false);
    assert.equal(html.includes("<img"), false);
    assert.equal(html.includes('href="https://evil.example'), false);
    assert.ok(html.includes("&lt;b&gt;svc-1&lt;/b&gt;"));
    assert.ok(html.includes("&lt;i&gt;Approved&lt;/i&gt;"));
  });

  test("disputeEmail and successfulPaymentEmail escape dynamic fields", () => {
    const disputeHtml = disputeEmail({
      title: `Dispute ${XSS_TITLE}`,
      recipientName: `<script>alert("name")</script>`,
      message: `Dispute ${XSS_ANCHOR}`,
      disputeId: `<b>dispute-1</b>`,
      orderId: `<i>order-1</i>`,
    });
    assert.equal(disputeHtml.includes("<script"), false);
    assert.equal(disputeHtml.includes("<img"), false);
    assert.equal(disputeHtml.includes('href="https://evil.example'), false);
    assert.ok(disputeHtml.includes("&lt;b&gt;dispute-1&lt;/b&gt;"));

    const paymentHtml = successfulPaymentEmail({
      providerName: `<script>alert("provider")</script>`,
      userEmail: `<img src=x onerror="alert('email')">@evil.test`,
      relatedType: `<b>timeline</b>`,
      relatedHashId: `<i>ref-1</i>`,
      serviceTitle: XSS_ANCHOR,
      amount: 49.99,
    });
    assert.equal(paymentHtml.includes("<script"), false);
    assert.equal(paymentHtml.includes("<img"), false);
    assert.equal(paymentHtml.includes('href="https://evil.example'), false);
    assert.ok(paymentHtml.includes("&lt;b&gt;timeline&lt;/b&gt;"));
    assert.ok(paymentHtml.includes("&lt;i&gt;ref-1&lt;/i&gt;"));
    assert.ok(paymentHtml.includes("$49.99"));
  });

  test("verification and password reset templates escape links and tokens", () => {
    const link = `https://app.test/verify?next="><script>alert(1)</script>&x=1`;
    const verificationHtml = verificationEmailTemplate(link, `<b>tok</b>`);
    assert.equal(verificationHtml.includes("<script"), false);
    assert.ok(verificationHtml.includes("&lt;b&gt;tok&lt;/b&gt;"));
    assert.ok(verificationHtml.includes("&quot;&gt;&lt;script&gt;"));

    const resetHtml = passwordResetTemplate({ resetLink: link, token: `<img src=x>` });
    assert.equal(resetHtml.includes("<img src=x>"), false);
    assert.ok(resetHtml.includes("&lt;img src=x&gt;"));
  });
});
