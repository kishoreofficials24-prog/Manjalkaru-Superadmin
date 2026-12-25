// SALES  ->  /api/sales

const express = require("express");
const db = require("../lib/db");
const v = require("../lib/validate");
const { logActivity } = require("../lib/activity");
const { HttpError, parseId, formatId, formatDate, now, roundMoney } = require("../lib/utils");

const router = express.Router();

const PAYMENT_STATUS_OPTIONS = ["Pending", "Partial", "Paid", "Overdue"];
const SALE_STATUS_OPTIONS = ["Draft", "Confirmed", "Cancelled"];
const PAYMENT_METHOD_OPTIONS = ["Bank Transfer", "UPI", "Cash", "Cheque", "Card", "Other"];

// Database row -> JSON used by the Sales page
function toJson(row) {
  return {
    id: formatId(row.id, "SAL"),
    client: row.client,
    product: row.product,
    saleDate: row.sale_date,
    amount: row.amount,
    discount: row.discount,
    paymentStatus: row.payment_status,
    saleStatus: row.sale_status,
    paymentMethod: row.payment_method,
    notes: row.notes || "",
    netAmount: row.net_amount,
    paidAmount: row.paid_amount,
    createdAt: formatDate(row.created_at),
  };
}

// Request body -> validated data
function readBody(body = {}, existing) {
  const data = {
    client: v.text(body, "client", "Client company", { required: true, max: 150 }),
    product: v.text(body, "product", "Product", { required: true, max: 150 }),
    saleDate: v.date(body, "saleDate", "Sale date", { required: true }),
    amount: v.money(body, "amount", "Sale amount", { required: true }),
    discount: v.money(body, "discount", "Discount"),
    paymentStatus: v.oneOf(body, "paymentStatus", "Payment status", PAYMENT_STATUS_OPTIONS, "Pending"),
    saleStatus: v.oneOf(body, "saleStatus", "Sale status", SALE_STATUS_OPTIONS, "Draft"),
    paymentMethod: v.oneOf(body, "paymentMethod", "Payment method", PAYMENT_METHOD_OPTIONS, "Bank Transfer"),
    notes: v.text(body, "notes", "Notes", { max: 5000 }),
  };

  if (data.amount <= 0) {
    throw new HttpError(400, "Enter a valid sale amount greater than zero.");
  }
  if (data.discount > data.amount) {
    throw new HttpError(400, "Discount must be between zero and the sale amount.");
  }

  // Net and paid amounts are always calculated here, never trusted from the browser.
  data.netAmount = roundMoney(data.amount - data.discount);
  if (data.paymentStatus === "Paid") data.paidAmount = data.netAmount;
  else if (data.paymentStatus === "Partial") {
    data.paidAmount = Math.min(existing ? existing.paid_amount : 0, data.netAmount);
  } else data.paidAmount = 0;

  return data;
}

async function findRow(id) {
  const [row] = await db.query("SELECT * FROM sales WHERE id = ?", [parseId(id, "SAL")]);
  if (!row) throw new HttpError(404, "Sale not found.");
  return row;
}

// GET /api/sales
router.get("/", async (req, res) => {
  const rows = await db.query("SELECT * FROM sales ORDER BY id ASC");
  res.json({ success: true, data: rows.map((row) => toJson(row)) });
});

// GET /api/sales/:id
router.get("/:id", async (req, res) => {
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// POST /api/sales
router.post("/", async (req, res) => {
  const data = readBody(req.body, null);

  const result = await db.query(
    `INSERT INTO sales (
      client, product, sale_date, amount, discount, payment_status, sale_status,
      payment_method, notes, net_amount, paid_amount, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.client,
      data.product,
      data.saleDate,
      data.amount,
      data.discount,
      data.paymentStatus,
      data.saleStatus,
      data.paymentMethod,
      data.notes,
      data.netAmount,
      data.paidAmount,
      now(),
    ]
  );
  await logActivity(req, "Create", "Sales", `Created sale ${data.client}`);
  res.status(201).json({ success: true, data: toJson(await findRow(formatId(result.insertId, "SAL"))) });
});

// PUT /api/sales/:id
router.put("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  const data = readBody(req.body, row);

  await db.query(
    `UPDATE sales SET
      client = ?, product = ?, sale_date = ?, amount = ?, discount = ?, payment_status = ?,
      sale_status = ?, payment_method = ?, notes = ?, net_amount = ?, paid_amount = ?
    WHERE id = ?`,
    [
      data.client,
      data.product,
      data.saleDate,
      data.amount,
      data.discount,
      data.paymentStatus,
      data.saleStatus,
      data.paymentMethod,
      data.notes,
      data.netAmount,
      data.paidAmount,
      row.id,
    ]
  );
  await logActivity(req, "Update", "Sales", `Updated sale ${data.client}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// PATCH /api/sales/:id/mark-paid
router.patch("/:id/mark-paid", async (req, res) => {
  const row = await findRow(req.params.id);
  if (row.sale_status === "Cancelled") {
    throw new HttpError(400, "A cancelled sale cannot be marked as paid.");
  }
  await db.query(
    "UPDATE sales SET sale_status = 'Confirmed', payment_status = 'Paid', paid_amount = net_amount WHERE id = ?",
    [row.id]
  );
  await logActivity(req, "Update", "Sales", `Marked sale ${toJson(row).id} as paid`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// DELETE /api/sales/:id
router.delete("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  await db.query("DELETE FROM sales WHERE id = ?", [row.id]);
  await logActivity(req, "Delete", "Sales", `Deleted sale ${row.client}`);
  res.json({ success: true });
});

module.exports = router;
