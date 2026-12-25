
const db = require("../../lib/db");
const { HttpError, parseId, formatDate, now } = require("../../lib/utils");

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

async function findRow(id) {
  const [row] = await db.query(
    "SELECT * FROM subscriptions WHERE id = ?",
    [parseId(id)]
  );

  if (!row) {
    throw new HttpError(404, "Subscription not found.");
  }

  return row;
}

async function checkDuplicates(data, currentId = 0) {
  const [row] = await db.query(
    "SELECT id FROM subscriptions WHERE subscription_id = ? AND id <> ?",
    [data.subscriptionId, currentId]
  );

  if (row) {
    throw new HttpError(409, "This subscription ID already exists.");
  }
}

async function getAll() {
  const rows = await db.query(
    "SELECT * FROM subscriptions ORDER BY id DESC"
  );
  return rows.map(toJson);
}

async function getById(id) {
  return toJson(await findRow(id));
}

async function create(data) {
  await checkDuplicates(data);

  const result = await db.query(
    `INSERT INTO subscriptions (
      subscription_id, client, product, plan_name, billing_cycle,
      amount, start_date, end_date, renewal_date, payment_status,
      status, notes, created_at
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

  return toJson(await findRow(result.insertId));
}

async function update(id, data) {
  const row = await findRow(id);
  await checkDuplicates(data, row.id);

  await db.query(
    `UPDATE subscriptions SET
      subscription_id = ?, client = ?, product = ?, plan_name = ?,
      billing_cycle = ?, amount = ?, start_date = ?, end_date = ?,
      renewal_date = ?, payment_status = ?, status = ?, notes = ?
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

  return toJson(await findRow(row.id));
}

async function updateStatus(id, status) {
  const row = await findRow(id);
  await db.query(
    "UPDATE subscriptions SET status = ? WHERE id = ?",
    [status, row.id]
  );
  return toJson(await findRow(row.id));
}

async function updatePaymentStatus(id, paymentStatus) {
  const row = await findRow(id);
  await db.query(
    "UPDATE subscriptions SET payment_status = ? WHERE id = ?",
    [paymentStatus, row.id]
  );
  return toJson(await findRow(row.id));
}

async function remove(id) {
  const row = await findRow(id);
  await db.query("DELETE FROM subscriptions WHERE id = ?", [row.id]);
  return row;
}

module.exports = {
  toJson,
  findRow,
  getAll,
  getById,
  create,
  update,
  updateStatus,
  updatePaymentStatus,
  remove,
};
