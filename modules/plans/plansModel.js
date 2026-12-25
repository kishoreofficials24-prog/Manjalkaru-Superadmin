
const db = require("../../lib/db");
const { parseId } = require("../../lib/utils");

async function findById(id) {
  const [row] = await db.query(
    "SELECT * FROM plans WHERE id = ?",
    [parseId(id)]
  );

  return row || null;
}

async function getAll() {
  return db.query("SELECT * FROM plans ORDER BY id DESC");
}

async function findByPlanCode(planCode, currentId = 0) {
  const [row] = await db.query(
    "SELECT id FROM plans WHERE plan_code = ? AND id <> ?",
    [planCode, currentId]
  );

  return row || null;
}

async function create(data, createdAt) {
  const result = await db.query(
    `INSERT INTO plans (
      plan_code, name, product, description, billing_cycle,
      price, setup_fee, trial_days, status, popular, features,
      limit_users, limit_transactions, limit_storage, created_at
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
      createdAt,
    ]
  );

  return findById(result.insertId);
}

async function update(id, data) {
  const planId = parseId(id);

  await db.query(
    `UPDATE plans SET
      plan_code = ?, name = ?, product = ?, description = ?,
      billing_cycle = ?, price = ?, setup_fee = ?, trial_days = ?,
      status = ?, popular = ?, features = ?, limit_users = ?,
      limit_transactions = ?, limit_storage = ?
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
      planId,
    ]
  );

  return findById(planId);
}

async function updateStatus(id, status) {
  const planId = parseId(id);

  await db.query(
    "UPDATE plans SET status = ? WHERE id = ?",
    [status, planId]
  );

  return findById(planId);
}

async function updatePopular(id, popular) {
  const planId = parseId(id);

  await db.query(
    "UPDATE plans SET popular = ? WHERE id = ?",
    [popular, planId]
  );

  return findById(planId);
}

async function remove(id) {
  return db.query(
    "DELETE FROM plans WHERE id = ?",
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
  updatePopular,
  remove,
};
