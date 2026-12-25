
const db = require("../../lib/db");
const { HttpError, parseId, formatDate } = require("../../lib/utils");

function toJson(row) {
  return {
    id: row.id,
    name: row.name,
    contactPerson: row.contact_person,
    email: row.email,
    phone: row.phone,
    website: row.website,
    address: row.address || "",
    status: row.status,
    createdAt: formatDate(row.created_at),
  };
}

async function findRow(id) {
  const [row] = await db.query(
    "SELECT * FROM organizations WHERE id = ?",
    [parseId(id)]
  );

  if (!row) {
    throw new HttpError(404, "Organization not found.");
  }

  return row;
}

async function getAll() {
  const rows = await db.query(
    "SELECT * FROM organizations ORDER BY id DESC"
  );

  return rows.map(toJson);
}

async function getById(id) {
  return toJson(await findRow(id));
}

async function create(data, createdAt) {
  const result = await db.query(
    `INSERT INTO organizations (
      name, contact_person, email, phone, website, address, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.name,
      data.contactPerson,
      data.email,
      data.phone,
      data.website,
      data.address,
      data.status,
      createdAt,
    ]
  );

  return toJson(await findRow(result.insertId));
}

async function update(id, data) {
  const row = await findRow(id);

  await db.query(
    `UPDATE organizations SET
      name = ?, contact_person = ?, email = ?, phone = ?, website = ?,
      address = ?, status = ?
    WHERE id = ?`,
    [
      data.name,
      data.contactPerson,
      data.email,
      data.phone,
      data.website,
      data.address,
      data.status,
      row.id,
    ]
  );

  return toJson(await findRow(row.id));
}

async function updateStatus(id, status) {
  const row = await findRow(id);

  await db.query(
    "UPDATE organizations SET status = ? WHERE id = ?",
    [status, row.id]
  );

  return toJson(await findRow(row.id));
}

async function remove(id) {
  const row = await findRow(id);

  await db.query(
    "DELETE FROM organizations WHERE id = ?",
    [row.id]
  );
}

module.exports = {
  getAll,
  getById,
  create,
  update,
  updateStatus,
  remove,
};
