import PDFDocument from "pdfkit";
import db from "../database/index.js";
import { orderAmountCents } from "../utils/money.util.js";

/**
 * Invoice numbering + PDF rendering. The PDF is generated on demand from the
 * immutable invoice row and the order, so nothing binary needs storing.
 */

const COMPANY = {
  name: process.env.COMPANY_LEGAL_NAME || "Germany Assist",
  address: process.env.COMPANY_ADDRESS || "Berlin, Germany",
  email: process.env.COMPANY_EMAIL || "support@germany-assist.com",
  vatId: process.env.COMPANY_VAT_ID || "",
};

function euro(value) {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(Number(value) || 0);
}

function issueNumber(order) {
  const year = new Date(order.createdAt || Date.now()).getFullYear();
  return `GA-${year}-${String(order.id).padStart(6, "0")}`;
}

export async function ensureInvoice(order, { transaction = null } = {}) {
  const existing = await db.Invoice.findOne({
    where: { orderId: order.id },
    transaction,
  });
  if (existing) return existing;

  const service = await db.Service.findByPk(order.serviceId, { transaction });
  const provider = await db.ServiceProvider.findByPk(order.serviceProviderId, {
    transaction,
  });
  const amount = Math.round(orderAmountCents(order)) / 100;

  const lineItems = [
    {
      description: service?.title || "Germany Assist service",
      quantity: 1,
      unitAmount: amount,
      total: amount,
    },
  ];

  try {
    return await db.Invoice.create(
      {
        number: issueNumber(order),
        orderId: order.id,
        userId: order.userId,
        serviceProviderId: order.serviceProviderId,
        amount,
        currency: order.currency || "eur",
        lineItems,
        billedTo: {},
      },
      { transaction },
    );
  } catch (error) {
    if (error?.name === "SequelizeUniqueConstraintError") {
      return db.Invoice.findOne({ where: { orderId: order.id }, transaction });
    }
    throw error;
  }
}

/**
 * Stream a simple, honest invoice PDF. Deliberately no fake tax numbers: the
 * company VAT id is only printed when configured.
 */
export function renderInvoicePdf({ invoice, order, user, service, provider }) {
  const doc = new PDFDocument({ size: "A4", margin: 56 });
  const chunks = [];
  doc.on("data", (chunk) => chunks.push(chunk));
  const done = new Promise((resolve) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
  });

  const total = Number(invoice.amount) || 0;

  doc.font("Helvetica-Bold").fontSize(20).text(COMPANY.name, { align: "left" });
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor("#4b5563")
    .text(COMPANY.address)
    .text(COMPANY.email);
  if (COMPANY.vatId) doc.text(`VAT ID: ${COMPANY.vatId}`);
  doc.moveDown(1.5);

  doc.fillColor("#111827").font("Helvetica-Bold").fontSize(14).text("Invoice");
  doc
    .font("Helvetica")
    .fontSize(10)
    .fillColor("#4b5563")
    .text(`Invoice number: ${invoice.number}`)
    .text(`Issued: ${new Date(invoice.issuedAt).toLocaleDateString("de-DE")}`)
    .text(`Order: #${order.id}`);
  doc.moveDown(1);

  const customer = [user?.firstName, user?.lastName].filter(Boolean).join(" ");
  doc.fillColor("#111827").font("Helvetica-Bold").text("Billed to");
  doc
    .font("Helvetica")
    .fillColor("#4b5563")
    .text(customer || user?.email || "Germany Assist client")
    .text(user?.email || "");
  doc.moveDown(1);

  const left = 56;
  const right = 539;
  let y = doc.y;
  doc.fillColor("#111827").font("Helvetica-Bold").fontSize(10);
  doc.text("Description", left, y);
  doc.text("Qty", 380, y, { width: 40, align: "right" });
  doc.text("Amount", 430, y, { width: 109, align: "right" });
  y += 16;
  doc
    .moveTo(left, y)
    .lineTo(right, y)
    .strokeColor("#d1d5db")
    .stroke();
  y += 10;

  doc.font("Helvetica").fillColor("#111827");
  const items = invoice.lineItems?.length
    ? invoice.lineItems
    : [
        {
          description: service?.title || "Germany Assist service",
          quantity: 1,
          total,
        },
      ];
  for (const item of items) {
    doc.text(String(item.description || ""), left, y, { width: 300 });
    doc.text(String(item.quantity || 1), 380, y, { width: 40, align: "right" });
    doc.text(euro(item.total), 430, y, { width: 109, align: "right" });
    y += 22;
  }

  y += 8;
  doc
    .moveTo(left, y)
    .lineTo(right, y)
    .strokeColor("#d1d5db")
    .stroke();
  y += 14;
  doc.font("Helvetica-Bold").fontSize(11);
  doc.text("Total", 380, y, { width: 40, align: "right" });
  doc.text(euro(total), 430, y, { width: 109, align: "right" });

  doc.moveDown(3);
  doc
    .font("Helvetica")
    .fontSize(8)
    .fillColor("#6b7280")
    .text(
      provider
        ? `Service delivered by ${provider.name}. Payment was processed by Germany Assist on behalf of the provider.`
        : "Payment was processed by Germany Assist.",
      left,
      undefined,
      { width: right - left },
    )
    .text(
      "This invoice is issued electronically and is valid without a signature.",
      { width: right - left },
    );

  doc.end();
  return done;
}

export const invoiceService = { ensureInvoice, renderInvoicePdf };
export default invoiceService;
