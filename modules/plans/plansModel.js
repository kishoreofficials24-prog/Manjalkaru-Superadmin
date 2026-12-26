
const db = require("../../lib/db");
const { parseId } = require("../../lib/utils");

// Convert a database row into a consistent API model.
function normalizePlan(row) {
  if (!row) return null;

  let features = row.features ?? [];

  if (typeof features === "string") {
    try {
      features = JSON.parse(features);
    } catch {
      features = [];
    }
  }

  if (!Array.isArray(features)) {
    features = [];
  }

  return {
    id: row.id,
    name: row.plan_name,
    planName: row.plan_name,
    monthlyPrice: String(row.monthly_price),
    annualPrice: String(row.annual_price),
    features,
    status: row.status || "active",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// Find a plan by ID.
async function findById(id) {
  const planId = parseId(id);

  const rows = await db.query(
    `SELECT
       id,
       plan_name,
       monthly_price,
       annual_price,
       features,
       status,
       created_at,
       updated_at
     FROM subscription_plans
     WHERE id = ?
     LIMIT 1`,
    [planId]
  );

  return normalizePlan(rows[0] || null);
}

// Get all plans.
async function getAll() {
  const rows = await db.query(
    `SELECT
       id,
       plan_name,
       monthly_price,
       annual_price,
       features,
       status,
       created_at,
       updated_at
     FROM subscription_plans
     ORDER BY id DESC`
  );

  return rows.map(normalizePlan);
}

// Find a plan by its unique name.
async function findByPlanCode(planName, currentId = 0) {
  const rows = await db.query(
    `SELECT id
     FROM subscription_plans
     WHERE LOWER(plan_name) = LOWER(?)
       AND id <> ?
     LIMIT 1`,
    [planName, parseId(currentId)]
  );

  return rows[0] || null;
}

// Create a subscription plan.
async function create(data) {
  const result = await db.query(
    `INSERT INTO subscription_plans (
       plan_name,
       monthly_price,
       annual_price,
       features,
       status
     ) VALUES (?, ?, ?, ?, ?)`,
    [
      data.name,
      data.monthlyPrice,
      data.annualPrice,
      JSON.stringify(data.features || []),
      data.status.toLowerCase(),
    ]
  );

  return findById(result.insertId);
}

// Update a subscription plan.
async function update(id, data) {
  const planId = parseId(id);

  await db.query(
    `UPDATE subscription_plans
     SET
       plan_name = ?,
       monthly_price = ?,
       annual_price = ?,
       features = ?,
       status = ?
     WHERE id = ?`,
    [
      data.name,
      data.monthlyPrice,
      data.annualPrice,
      JSON.stringify(data.features || []),
      data.status.toLowerCase(),
      planId,
    ]
  );

  return findById(planId);
}

// Update active/inactive status.
async function updateStatus(id, status) {
  const planId = parseId(id);

  await db.query(
    `UPDATE subscription_plans
     SET status = ?
     WHERE id = ?`,
    [status.toLowerCase(), planId]
  );

  return findById(planId);
}

// Delete a plan.
async function remove(id) {
  return db.query(
    `DELETE FROM subscription_plans WHERE id = ?`,
    [parseId(id)]
  );
}

module.exports = {
  findById,
  getAll,
  findByPlanCode,
  create,
  update,
  updateStatus,
  remove,
};
