// SUBSCRIPTIONS  ->  /api/subscriptions

const express = require("express");
const db = require("../lib/db");
const v = require("../lib/validate");
const { logActivity } = require("../lib/activity");
const { HttpError, parseId, formatDate, now } = require("../lib/utils");

const router = express.Router();

const BILLING_CYCLE_OPTIONS = ["Monthly", "Quarterly", "Yearly", "One Time"];
const PAYMENT_STATUS_OPTIONS = ["Paid", "Pending", "Failed"];
const STATUS_OPTIONS = ["Trial", "Active", "Past Due", "Paused", "Cancelled", "Expired"];

// Database row -> JSON used by the Subscriptions page
function toJson(row) {
  return {
    id: row.id,
    subscriptionId: row.subscription_id,
    client: row.client,
    product: row.product,
    plan: row.plan_name,
    billingCycle: row.billing_cycle,
    amount: String(row.amount),
    startDate: row.start_date,
    endDate: row.end_date,
    renewalDate: row.renewal_date || "",
    paymentStatus: row.payment_status,
    status: row.status,
    notes: row.notes || "",
    createdAt: formatDate(row.created_at),
  };
}

// Request body -> validated data
function readBody(body = {}) {
  const data = {
    subscriptionId: v.text(body, "subscriptionId", "Subscription ID", { required: true, max: 60 }),
    client: v.text(body, "client", "Client", { required: true, max: 150 }),
    product: v.text(body, "product", "Product", { required: true, max: 150 }),
    plan: v.text(body, "plan", "Plan", { required: true, max: 100 }),
    billingCycle: v.oneOf(body, "billingCycle", "Billing cycle", BILLING_CYCLE_OPTIONS, "Monthly"),
    amount: v.money(body, "amount", "Subscription amount", { required: true }),
    startDate: v.date(body, "startDate", "Start date", { required: true }),
    endDate: v.date(body, "endDate", "End date", { required: true }),
    renewalDate: v.date(body, "renewalDate", "Renewal date"),
    paymentStatus: v.oneOf(body, "paymentStatus", "Payment status", PAYMENT_STATUS_OPTIONS, "Pending"),
    status: v.oneOf(body, "status", "Status", STATUS_OPTIONS, "Trial"),
    notes: v.text(body, "notes", "Notes", { max: 5000 }),
  };

  if (data.endDate < data.startDate) {
    throw new HttpError(400, "End date cannot be earlier than start date.");
  }
  if (data.renewalDate && data.renewalDate < data.startDate) {
    throw new HttpError(400, "Renewal date cannot be earlier than start date.");
  }

  return data;
}

async function findRow(id) {
  const [row] = await db.query("SELECT * FROM subscriptions WHERE id = ?", [parseId(id)]);
  if (!row) throw new HttpError(404, "Subscription not found.");
  return row;
}

async function checkDuplicates(data, currentId = 0) {
  const [sameSubscriptionId] = await db.query("SELECT id FROM subscriptions WHERE subscription_id = ? AND id <> ?", [data.subscriptionId, currentId]);
  if (sameSubscriptionId) throw new HttpError(409, "This subscription ID already exists.");
}

// GET /api/subscriptions
router.get("/", async (req, res) => {
  const rows = await db.query("SELECT * FROM subscriptions ORDER BY id DESC");
  res.json({ success: true, data: rows.map((row) => toJson(row)) });
});

// GET /api/subscriptions/:id
router.get("/:id", async (req, res) => {
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// POST /api/subscriptions
router.post("/", async (req, res) => {
  const data = readBody(req.body);
  await checkDuplicates(data);

  const result = await db.query(
    `INSERT INTO subscriptions (
      subscription_id, client, product, plan_name, billing_cycle, amount, start_date,
      end_date, renewal_date, payment_status, status, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.subscriptionId,
      data.client,
      data.product,
      data.plan,
      data.billingCycle,
      data.amount,
      data.startDate,
      data.endDate,
      data.renewalDate,
      data.paymentStatus,
      data.status,
      data.notes,
      now(),
    ]
  );
  await logActivity(req, "Create", "Subscriptions", `Created subscription ${data.subscriptionId}`);
  res.status(201).json({ success: true, data: toJson(await findRow(result.insertId)) });
});

// PUT /api/subscriptions/:id
router.put("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  const data = readBody(req.body);
  await checkDuplicates(data, row.id);

  await db.query(
    `UPDATE subscriptions SET
      subscription_id = ?, client = ?, product = ?, plan_name = ?, billing_cycle = ?,
      amount = ?, start_date = ?, end_date = ?, renewal_date = ?, payment_status = ?,
      status = ?, notes = ?
    WHERE id = ?`,
    [
      data.subscriptionId,
      data.client,
      data.product,
      data.plan,
      data.billingCycle,
      data.amount,
      data.startDate,
      data.endDate,
      data.renewalDate,
      data.paymentStatus,
      data.status,
      data.notes,
      row.id,
    ]
  );
  await logActivity(req, "Update", "Subscriptions", `Updated subscription ${data.subscriptionId}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// PATCH /api/subscriptions/:id/status   body: { status }
router.patch("/:id/status", async (req, res) => {
  const row = await findRow(req.params.id);
  const status = v.oneOf(req.body, "status", "Status", STATUS_OPTIONS);
  await db.query("UPDATE subscriptions SET status = ? WHERE id = ?", [status, row.id]);
  await logActivity(req, "Update", "Subscriptions", `Changed subscription ${row.subscription_id} status to ${status}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// PATCH /api/subscriptions/:id/payment-status
router.patch("/:id/payment-status", async (req, res) => {
  const row = await findRow(req.params.id);
  const paymentStatus = v.oneOf(req.body, "paymentStatus", "Payment status", PAYMENT_STATUS_OPTIONS);
  await db.query("UPDATE subscriptions SET payment_status = ? WHERE id = ?", [paymentStatus, row.id]);
  await logActivity(req, "Update", "Subscriptions", `Changed payment status of ${row.subscription_id} to ${paymentStatus}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// DELETE /api/subscriptions/:id
router.delete("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  await db.query("DELETE FROM subscriptions WHERE id = ?", [row.id]);
  await logActivity(req, "Delete", "Subscriptions", `Deleted subscription ${row.subscription_id}`);
  res.json({ success: true });
});

module.exports = router;
