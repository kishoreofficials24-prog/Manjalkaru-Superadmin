// PAYMENTS & INVOICES  ->  /api/invoices

const express = require("express");
const db = require("../lib/db");
const v = require("../lib/validate");
const { logActivity } = require("../lib/activity");
const { HttpError, parseId, formatDate, now, today, roundMoney } = require("../lib/utils");

const router = express.Router();

const STATUS_OPTIONS = ["Paid", "Partial", "Pending", "Overdue", "Cancelled"];

// Database row -> JSON used by the Payments & Invoices page
function toJson(row) {
  return {
    id: row.id,
    invoiceNo: row.invoice_no,
    client: row.client,
    product: row.product,
    invoiceDate: row.invoice_date,
    dueDate: row.due_date,
    subtotal: row.subtotal,
    discount: row.discount,
    taxRate: row.tax_rate,
    paidAmount: row.paid_amount,
    paymentMethod: row.payment_method,
    paymentReference: row.payment_reference,
    status: row.status,
    notes: row.notes || "",
    createdAt: formatDate(row.created_at),
  };
}

// Invoice total = (subtotal - discount) + GST, rounded to paise.
function invoiceTotal(subtotal, discount, taxRate) {
  return roundMoney((subtotal - discount) * (1 + taxRate / 100));
}

function invoiceStatus(paid, total, dueDate) {
  if (paid >= total) return "Paid";
  if (paid > 0) return "Partial";
  return dueDate < today() ? "Overdue" : "Pending";
}

// Request body -> validated data
function readBody(body = {}) {
  const data = {
    invoiceNo: v.text(body, "invoiceNo", "Invoice number", { required: true, max: 60 }),
    client: v.text(body, "client", "Client", { required: true, max: 150 }),
    product: v.text(body, "product", "Product", { required: true, max: 150 }),
    invoiceDate: v.date(body, "invoiceDate", "Invoice date", { required: true }),
    dueDate: v.date(body, "dueDate", "Due date", { required: true }),
    subtotal: v.money(body, "subtotal", "Subtotal", { required: true }),
    discount: v.money(body, "discount", "Discount"),
    taxRate: v.money(body, "taxRate", "Tax rate"),
    paidAmount: v.money(body, "paidAmount", "Paid amount"),
    paymentMethod: v.text(body, "paymentMethod", "Payment method", { max: 40 }) || "Bank Transfer",
    paymentReference: v.text(body, "paymentReference", "Payment reference", { max: 150 }),
    status: v.oneOf(body, "status", "Status", STATUS_OPTIONS, "Pending"),
    notes: v.text(body, "notes", "Notes", { max: 5000 }),
  };

  if (data.subtotal <= 0 || data.discount > data.subtotal || data.taxRate > 100) {
    throw new HttpError(400, "Please enter valid amounts, discount and tax percentage.");
  }
  if (data.dueDate < data.invoiceDate) {
    throw new HttpError(400, "Due date cannot be earlier than invoice date.");
  }
  const total = invoiceTotal(data.subtotal, data.discount, data.taxRate);
  if (data.paidAmount > total) {
    throw new HttpError(400, "Paid amount cannot exceed the invoice total.");
  }
  if (data.status !== "Cancelled") {
    data.status = invoiceStatus(data.paidAmount, total, data.dueDate);
  }

  return data;
}

async function findRow(id) {
  const [row] = await db.query("SELECT * FROM invoices WHERE id = ?", [parseId(id)]);
  if (!row) throw new HttpError(404, "Invoice not found.");
  return row;
}

async function checkDuplicates(data, currentId = 0) {
  const [sameInvoiceNo] = await db.query("SELECT id FROM invoices WHERE invoice_no = ? AND id <> ?", [data.invoiceNo, currentId]);
  if (sameInvoiceNo) throw new HttpError(409, "This invoice number already exists.");
}

// GET /api/invoices
router.get("/", async (req, res) => {
  const rows = await db.query("SELECT * FROM invoices ORDER BY id DESC");
  res.json({ success: true, data: rows.map((row) => toJson(row)) });
});

// GET /api/invoices/:id
router.get("/:id", async (req, res) => {
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// POST /api/invoices
router.post("/", async (req, res) => {
  const data = readBody(req.body);
  await checkDuplicates(data);

  const result = await db.query(
    `INSERT INTO invoices (
      invoice_no, client, product, invoice_date, due_date, subtotal, discount, tax_rate,
      paid_amount, payment_method, payment_reference, status, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.invoiceNo,
      data.client,
      data.product,
      data.invoiceDate,
      data.dueDate,
      data.subtotal,
      data.discount,
      data.taxRate,
      data.paidAmount,
      data.paymentMethod,
      data.paymentReference,
      data.status,
      data.notes,
      now(),
    ]
  );
  await logActivity(req, "Create", "Payments & Invoices", `Created invoice ${data.invoiceNo}`);
  res.status(201).json({ success: true, data: toJson(await findRow(result.insertId)) });
});

// PUT /api/invoices/:id
router.put("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  const data = readBody(req.body);
  await checkDuplicates(data, row.id);

  await db.query(
    `UPDATE invoices SET
      invoice_no = ?, client = ?, product = ?, invoice_date = ?, due_date = ?,
      subtotal = ?, discount = ?, tax_rate = ?, paid_amount = ?, payment_method = ?,
      payment_reference = ?, status = ?, notes = ?
    WHERE id = ?`,
    [
      data.invoiceNo,
      data.client,
      data.product,
      data.invoiceDate,
      data.dueDate,
      data.subtotal,
      data.discount,
      data.taxRate,
      data.paidAmount,
      data.paymentMethod,
      data.paymentReference,
      data.status,
      data.notes,
      row.id,
    ]
  );
  await logActivity(req, "Update", "Payments & Invoices", `Updated invoice ${data.invoiceNo}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// GET /api/invoices/:id/payments - history of payments recorded on this invoice
router.get("/:id/payments", async (req, res) => {
  const row = await findRow(req.params.id);
  const rows = await db.query(
    "SELECT id, amount, method, reference, payment_date FROM invoice_payments WHERE invoice_id = ? ORDER BY id",
    [row.id]
  );
  res.json({
    success: true,
    data: rows.map((item) => ({
      id: item.id,
      amount: item.amount,
      method: item.method,
      reference: item.reference,
      date: item.payment_date,
    })),
  });
});

// POST /api/invoices/:id/payments   body: { amount, method, reference, date }
router.post("/:id/payments", async (req, res) => {
  const id = parseId(req.params.id);
  const amount = v.money(req.body, "amount", "Payment amount", { required: true });
  const method = v.oneOf(req.body, "method", "Payment method", ["Bank Transfer", "UPI", "Cash", "Cheque", "Card", "Other"]);
  const reference = v.text(req.body, "reference", "Payment reference", { max: 150 });
  const date = v.date(req.body, "date", "Payment date", { required: true });
  if (amount <= 0) throw new HttpError(400, "Enter a valid payment amount.");

  // Row is locked, so two payments at the same time cannot exceed the balance.
  await db.transaction(async (tx) => {
    const [invoice] = await tx.query("SELECT * FROM invoices WHERE id = ? FOR UPDATE", [id]);
    if (!invoice) throw new HttpError(404, "Invoice not found.");
    if (invoice.status === "Cancelled") {
      throw new HttpError(400, "Payment cannot be recorded on a cancelled invoice.");
    }
    const total = invoiceTotal(invoice.subtotal, invoice.discount, invoice.tax_rate);
    const paid = roundMoney(invoice.paid_amount + amount);
    if (paid > total) {
      throw new HttpError(400, "Payment cannot exceed the outstanding balance.");
    }
    await tx.query(
      "INSERT INTO invoice_payments (invoice_id, amount, method, reference, payment_date, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      [id, amount, method, reference, date, now()]
    );
    await tx.query(
      "UPDATE invoices SET paid_amount = ?, payment_method = ?, payment_reference = ?, status = ? WHERE id = ?",
      [paid, method, reference, invoiceStatus(paid, total, invoice.due_date), id]
    );
  });

  const saved = toJson(await findRow(req.params.id));
  await logActivity(req, "Update", "Payments & Invoices", `Recorded payment of ${amount} on ${saved.invoiceNo}`);
  res.status(201).json({ success: true, data: saved });
});

// DELETE /api/invoices/:id
router.delete("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  await db.query("DELETE FROM invoices WHERE id = ?", [row.id]);
  await logActivity(req, "Delete", "Payments & Invoices", `Deleted invoice ${row.invoice_no}`);
  res.json({ success: true });
});

module.exports = router;
