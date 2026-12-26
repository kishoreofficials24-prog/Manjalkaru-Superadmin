
const db = require("../../lib/db");
const { HttpError, parseId } = require("../../lib/utils");

// Find one product using its database ID.
async function findById(id) {
  const productId =
    typeof id === "number" ? id : parseId(id, "PRD");

  const rows = await db.query(
    "SELECT * FROM products WHERE id = ? LIMIT 1",
    [productId]
  );

  return rows[0] || null;
}

// Find a product by code, excluding the current product during updates.
async function findByCode(code, currentId = 0) {
  const rows = await db.query(
    `SELECT id
     FROM products
     WHERE code = ? AND id <> ?
     LIMIT 1`,
    [code, currentId]
  );

  return rows[0] || null;
}

// Get all products as database rows.
// The controller handles JSON formatting.
async function getAll() {
  return db.query(
    "SELECT * FROM products ORDER BY id ASC"
  );
}

// Get one product by its public ID.
async function getById(id) {
  const productId = parseId(id, "PRD");
  const row = await findById(productId);

  if (!row) {
    throw new HttpError(404, "Product not found.");
  }

  return row;
}

// Create a product.
async function create(data, createdAt) {
  const duplicate = await findByCode(data.code);

  if (duplicate) {
    throw new HttpError(
      409,
      "This product code already exists."
    );
  }

  const result = await db.query(
    `INSERT INTO products (
      name,
      code,
      category,
      version,
      billing_type,
      price,
      status,
      description,
      features,
      created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.name,
      data.code,
      data.category,
      data.version,
      data.billingType,
      data.price,
      data.status,
      data.description || null,
      data.features || null,
      createdAt,
    ]
  );

  const row = await findById(result.insertId);

  if (!row) {
    throw new HttpError(
      500,
      "Product was created but could not be retrieved."
    );
  }

  return row;
}

// Update an existing product.
async function update(id, data) {
  const productId =
    typeof id === "number" ? id : parseId(id, "PRD");

  const existing = await findById(productId);

  if (!existing) {
    throw new HttpError(404, "Product not found.");
  }

  const duplicate = await findByCode(
    data.code,
    productId
  );

  if (duplicate) {
    throw new HttpError(
      409,
      "This product code already exists."
    );
  }

  await db.query(
    `UPDATE products SET
      name = ?,
      code = ?,
      category = ?,
      version = ?,
      billing_type = ?,
      price = ?,
      status = ?,
      description = ?,
      features = ?
     WHERE id = ?`,
    [
      data.name,
      data.code,
      data.category,
      data.version,
      data.billingType,
      data.price,
      data.status,
      data.description || null,
      data.features || null,
      productId,
    ]
  );

  return getById(`PRD-${String(productId).padStart(4, "0")}`);
}

// Update product status.
async function updateStatus(id, status) {
  const productId =
    typeof id === "number" ? id : parseId(id, "PRD");

  const existing = await findById(productId);

  if (!existing) {
    throw new HttpError(404, "Product not found.");
  }

  await db.query(
    "UPDATE products SET status = ? WHERE id = ?",
    [status, productId]
  );

  return getById(`PRD-${String(productId).padStart(4, "0")}`);
}

// Delete a product.
async function remove(id) {
  const productId =
    typeof id === "number" ? id : parseId(id, "PRD");

  const existing = await findById(productId);

  if (!existing) {
    throw new HttpError(404, "Product not found.");
  }

  await db.query(
    "DELETE FROM products WHERE id = ?",
    [productId]
  );

  return existing;
}

module.exports = {
  findById,
  findByCode,
  getAll,
  getById,
  create,
  update,
  updateStatus,
  remove,
};
