
const db = require("../../lib/db");
const { HttpError, parseId, now } = require("../../lib/utils");

async function findById(id) {
  const [row] = await db.query(
    "SELECT * FROM roles WHERE id = ?",
    [parseId(id)]
  );

  if (!row) {
    throw new HttpError(404, "Role not found.");
  }

  return row;
}

async function findByCode(code, excludeId = 0) {
  const [row] = await db.query(
    "SELECT id FROM roles WHERE code = ? AND id <> ?",
    [code, excludeId]
  );

  return row || null;
}

async function getAll() {
  return db.query("SELECT * FROM roles ORDER BY id");
}

async function create(data) {
  const result = await db.query(
    `INSERT INTO roles
      (name, code, description, category, status, is_protected, permissions, created_at)
     VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
    [
      data.name,
      data.code,
      data.description,
      data.category,
      data.status,
      JSON.stringify(data.permissions),
      now(),
    ]
  );

  return findById(result.insertId);
}

async function update(id, data) {
  await db.query(
    `UPDATE roles
     SET name = ?, code = ?, description = ?, category = ?,
         status = ?, permissions = ?
     WHERE id = ?`,
    [
      data.name,
      data.code,
      data.description,
      data.category,
      data.status,
      JSON.stringify(data.permissions),
      parseId(id),
    ]
  );

  return findById(id);
}

async function updateStatus(id, status) {
  await db.query(
    "UPDATE roles SET status = ? WHERE id = ?",
    [status, parseId(id)]
  );

  return findById(id);
}

async function remove(id) {
  await db.query(
    "DELETE FROM roles WHERE id = ?",
    [parseId(id)]
  );
}

module.exports = {
  findById,
  findByCode,
  getAll,
  create,
  update,
  updateStatus,
  remove,
};
