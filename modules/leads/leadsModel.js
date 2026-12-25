// Data-access helpers for the leads module.
// Uses the project's shared MySQL pool and conventions.
const db = require("../../lib/db");

module.exports = {
  query(sql, params = []) {
    return db.query(sql, params);
  },
  transaction(work) {
    return db.transaction(work);
  },
};
const db = require("../../lib/db");
const { HttpError, parseId } = require("../../lib/utils");

async function findById(id) {
  const numericId = parseId(id, "LD");

  const [row] = await db.query(
    "SELECT * FROM leads WHERE id = ?",
    [numericId]
  );

  if (!row) {
    throw new HttpError(404, "Lead not found.");
  }

  return row;
}

async function findByEmail(email, currentId = 0) {
  const [row] = await db.query(
    "SELECT id FROM leads WHERE email = ? AND id <> ?",
    [email, currentId]
  );

  return row || null;
}

async function getAll() {
  return db.query("SELECT * FROM leads ORDER BY id ASC");
}

async function create(data, createdAt) {
  const result = await db.query(
    `INSERT INTO leads (
      company, contact_person, email, phone, location,
      source, product, estimated_value, status,
      follow_up_date, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.company,
      data.contactPerson,
      data.email,
      data.phone,
      data.location,
      data.source,
      data.product,
      data.estimatedValue,
      data.status,
      data.followUpDate,
      data.notes,
      createdAt,
    ]
  );

  return findById(result.insertId);
}

async function update(id, data) {
  const row = await findById(id);

  await db.query(
    `UPDATE leads SET
      company = ?, contact_person = ?, email = ?, phone = ?,
      location = ?, source = ?, product = ?, estimated_value = ?,
      status = ?, follow_up_date = ?, notes = ?
    WHERE id = ?`,
    [
      data.company,
      data.contactPerson,
      data.email,
      data.phone,
      data.location,
      data.source,
      data.product,
      data.estimatedValue,
      data.status,
      data.followUpDate,
      data.notes,
      row.id,
    ]
  );

  return findById(row.id);
}

async function updateStatus(id, status) {
  const row = await findById(id);

  await db.query(
    "UPDATE leads SET status = ? WHERE id = ?",
    [status, row.id]
  );

  return findById(row.id);
}

async function remove(id) {
  const row = await findById(id);

  await db.query("DELETE FROM leads WHERE id = ?", [row.id]);

  return row;
}

module.exports = {
  query(sql, params = []) {
    return db.query(sql, params);
  },
  transaction(work) {
    return db.transaction(work);
  },
  findById,
  findByEmail,
  getAll,
  create,
  update,
  updateStatus,
  remove,
};
