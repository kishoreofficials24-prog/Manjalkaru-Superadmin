// PLANS & PRICING  ->  /api/plans

const express = require("express");
const db = require("../lib/db");
const v = require("../lib/validate");
const { logActivity } = require("../lib/activity");
const { HttpError, parseId, formatDate, now } = require("../lib/utils");

const router = express.Router();

const BILLING_CYCLE_OPTIONS = ["Monthly", "Quarterly", "Yearly", "One Time"];
const STATUS_OPTIONS = ["Active", "Inactive"];

// Database row -> JSON used by the Plans & Pricing page
function toJson(row) {
  return {
    id: row.id,
    planCode: row.plan_code,
    name: row.name,
    product: row.product,
    description: row.description || "",
    billingCycle: row.billing_cycle,
    price: String(row.price),
    setupFee: String(row.setup_fee),
    trialDays: String(row.trial_days),
    status: row.status,
    popular: Boolean(row.popular),
    features: JSON.parse(row.features || "[]"),
    limits: {
      users: row.limit_users || "Not specified",
      transactions: row.limit_transactions || "Not specified",
      storage: row.limit_storage || "Not specified",
    },
    createdAt: formatDate(row.created_at),
  };
}

// Request body -> validated data
function readBody(body = {}) {
  const data = {
    planCode: v.text(body, "planCode", "Plan code", { required: true, max: 60 }),
    name: v.text(body, "name", "Plan name", { required: true, max: 150 }),
    product: v.text(body, "product", "Product name", { required: true, max: 150 }),
    description: v.text(body, "description", "Description", { max: 5000 }),
    billingCycle: v.oneOf(body, "billingCycle", "Billing cycle", BILLING_CYCLE_OPTIONS, "Monthly"),
    price: v.money(body, "price", "Plan price", { required: true }),
    setupFee: v.money(body, "setupFee", "Setup fee"),
    trialDays: v.int(body, "trialDays", "Trial days", { min: 0, max: 3650 }),
    status: v.oneOf(body, "status", "Status", STATUS_OPTIONS, "Active"),
    popular: v.bool(body, "popular"),
    features: v.list(body, "features", "Features"),
    limitUsers: v.text(body.limits, "users", "Maximum users", { max: 60 }),
    limitTransactions: v.text(body.limits, "transactions", "Transactions", { max: 60 }),
    limitStorage: v.text(body.limits, "storage", "Storage", { max: 60 }),
  };

  return data;
}

async function findRow(id) {
  const [row] = await db.query("SELECT * FROM plans WHERE id = ?", [parseId(id)]);
  if (!row) throw new HttpError(404, "Plan not found.");
  return row;
}

async function checkDuplicates(data, currentId = 0) {
  const [samePlanCode] = await db.query("SELECT id FROM plans WHERE plan_code = ? AND id <> ?", [data.planCode, currentId]);
  if (samePlanCode) throw new HttpError(409, "This plan code already exists.");
}

// GET /api/plans
router.get("/", async (req, res) => {
  const rows = await db.query("SELECT * FROM plans ORDER BY id DESC");
  res.json({ success: true, data: rows.map((row) => toJson(row)) });
});

// GET /api/plans/:id
router.get("/:id", async (req, res) => {
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// POST /api/plans
router.post("/", async (req, res) => {
  const data = readBody(req.body);
  await checkDuplicates(data);

  const result = await db.query(
    `INSERT INTO plans (
      plan_code, name, product, description, billing_cycle, price, setup_fee, trial_days,
      status, popular, features, limit_users, limit_transactions, limit_storage,
      created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.planCode,
      data.name,
      data.product,
      data.description,
      data.billingCycle,
      data.price,
      data.setupFee,
      data.trialDays,
      data.status,
      data.popular,
      JSON.stringify(data.features),
      data.limitUsers,
      data.limitTransactions,
      data.limitStorage,
      now(),
    ]
  );
  await logActivity(req, "Create", "Plans & Pricing", `Created plan ${data.name}`);
  res.status(201).json({ success: true, data: toJson(await findRow(result.insertId)) });
});

// PUT /api/plans/:id
router.put("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  const data = readBody(req.body);
  await checkDuplicates(data, row.id);

  await db.query(
    `UPDATE plans SET
      plan_code = ?, name = ?, product = ?, description = ?, billing_cycle = ?, price = ?,
      setup_fee = ?, trial_days = ?, status = ?, popular = ?, features = ?,
      limit_users = ?, limit_transactions = ?, limit_storage = ?
    WHERE id = ?`,
    [
      data.planCode,
      data.name,
      data.product,
      data.description,
      data.billingCycle,
      data.price,
      data.setupFee,
      data.trialDays,
      data.status,
      data.popular,
      JSON.stringify(data.features),
      data.limitUsers,
      data.limitTransactions,
      data.limitStorage,
      row.id,
    ]
  );
  await logActivity(req, "Update", "Plans & Pricing", `Updated plan ${data.name}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// PATCH /api/plans/:id/status   body: { status }
router.patch("/:id/status", async (req, res) => {
  const row = await findRow(req.params.id);
  const status = v.oneOf(req.body, "status", "Status", STATUS_OPTIONS);
  await db.query("UPDATE plans SET status = ? WHERE id = ?", [status, row.id]);
  await logActivity(req, "Update", "Plans & Pricing", `Changed plan ${row.name} status to ${status}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// PATCH /api/plans/:id/popular
router.patch("/:id/popular", async (req, res) => {
  const row = await findRow(req.params.id);
  const popular = v.bool(req.body, "popular");
  await db.query("UPDATE plans SET popular = ? WHERE id = ?", [popular, row.id]);
  await logActivity(req, "Update", "Plans & Pricing", `Changed popular flag of plan ${row.name}`);
  res.json({ success: true, data: toJson(await findRow(req.params.id)) });
});

// DELETE /api/plans/:id
router.delete("/:id", async (req, res) => {
  const row = await findRow(req.params.id);
  await db.query("DELETE FROM plans WHERE id = ?", [row.id]);
  await logActivity(req, "Delete", "Plans & Pricing", `Deleted plan ${row.name}`);
  res.json({ success: true });
});

module.exports = router;
