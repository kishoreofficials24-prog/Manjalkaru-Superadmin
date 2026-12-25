
const db = require("../../lib/db");
const { HttpError, parseId, formatId, formatDate, now } = require("../../lib/utils");

function toJson(row) {
  return {
    id: formatId(row.id, "PRD"),
    name: row.name,
    code: row.code,
    category: row.category,
    version: row.version,
    billingType: row.billing_type,
    price: row.price,
    status: row.status,
    description: row.description || "",
    features: row.features || "",
    createdAt: formatDate(row.created_at),
  };
}

async function findRow(id) {
  const [row] = await db.query(
    "SELECT * FROM products WHERE id = ?",
    [parseId(id, "PRD")]
  );

  if (!row) {
    throw new HttpError(404, "Product not found.");
  }

  return row;
}

async function checkDuplicates(data, currentId = 0) {
  const [sameCode] = await db.query(
    "SELECT id FROM products WHERE code = ? AND id <> ?",
    [data.code, currentId]
  );

  if (sameCode) {
    throw new HttpError(409, "This product code already exists.");
  }
}

async function getAll() {
  const rows = await db.query("SELECT * FROM products ORDER BY id ASC");
  return rows.map(toJson);
}

async function getById(id) {
  return toJson(await findRow(id));
}

async function create(data) {
  await checkDuplicates(data);

  const result = await db.query(
    `INSERT INTO products (
      name, code, category, version, billing_type, price, status,
      description, features, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.name,
      data.code,
      data.category,
      data.version,
      data.billingType,
      data.price,
      data.status,
      data.description,
      data.features,
      now(),
    ]
  );

  return toJson(await findRow(formatId(result.insertId, "PRD")));
}

async function update(id, data) {
  const row = await findRow(id);
  await checkDuplicates(data, row.id);

  await db.query(
    `UPDATE products SET
      name = ?, code = ?, category = ?, version = ?, billing_type = ?,
      price = ?, status = ?, description = ?, features = ?
    WHERE id = ?`,
    [
      data.name,
      data.code,
      data.category,
      data.version,
      data.billingType,
      data.price,
      data.status,
      data.description,
      data.features,
      row.id,
    ]
  );

  return toJson(await findRow(id));
}

async function updateStatus(id, status) {
  const row = await findRow(id);

  await db.query(
    "UPDATE products SET status = ? WHERE id = ?",
    [status, row.id]
  );

  return toJson(await findRow(id));
}

async function remove(id) {
  const row = await findRow(id);

  await db.query("DELETE FROM products WHERE id = ?", [row.id]);

  return row;
}

module.exports = {
  getAll,
  getById,
  create,
  update,
  updateStatus,
  remove,
};
