
const db = require("../../lib/db");
const { HttpError, parseId, now } = require("../../lib/utils");

async function findById(id) {
  const [row] = await db.query(
    "SELECT * FROM sales WHERE id = ?",
    [parseId(id, "SAL")]
  );

  if (!row) {
    throw new HttpError(404, "Sale not found.");
  }

  return row;
}

async function getAll() {
  return db.query("SELECT * FROM sales ORDER BY id ASC");
}

async function create(data) {
  const result = await db.query(
    `INSERT INTO sales (
      client, product, sale_date, amount, discount, payment_status,
      sale_status, payment_method, notes, net_amount, paid_amount, created_at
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

  return findById(result.insertId);
}

async function update(id, data) {
  const row = await findById(id);

  await db.query(
    `UPDATE sales SET
      client = ?, product = ?, sale_date = ?, amount = ?, discount = ?,
      payment_status = ?, sale_status = ?, payment_method = ?, notes = ?,
      net_amount = ?, paid_amount = ?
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

  return findById(row.id);
}

async function markPaid(id) {
  const row = await findById(id);

  if (row.sale_status === "Cancelled") {
    throw new HttpError(
      400,
      "A cancelled sale cannot be marked as paid."
    );
  }

  await db.query(
    `UPDATE sales
     SET sale_status = 'Confirmed',
         payment_status = 'Paid',
         paid_amount = net_amount
     WHERE id = ?`,
    [row.id]
  );

  return findById(row.id);
}

async function remove(id) {
  const row = await findById(id);

  await db.query(
    "DELETE FROM sales WHERE id = ?",
    [row.id]
  );

  return row;
}

module.exports = {
  findById,
  getAll,
  create,
  update,
  markPaid,
  remove,
};
