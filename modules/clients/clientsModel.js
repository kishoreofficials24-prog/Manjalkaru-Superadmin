
const db = require("../../lib/db");
const { parseId } = require("../../lib/utils");

async function findById(id) {
  const [row] = await db.query(
    "SELECT * FROM clients WHERE id = ?",
    [parseId(id, "CL")]
  );

  return row || null;
}

async function findByEmail(email, currentId = 0) {
  const [row] = await db.query(
    "SELECT id FROM clients WHERE email = ? AND id <> ?",
    [email, currentId]
  );

  return row || null;
}

async function getAll() {
  return db.query(
    "SELECT * FROM clients ORDER BY id ASC"
  );
}

async function create(data) {
  const result = await db.query(
    `INSERT INTO clients (
      company_name,
      organization,
      contact_person,
      email,
      phone,
      website,
      product,
      address,
      status,
      created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.companyName,
      data.organization,
      data.contactPerson,
      data.email,
      data.phone,
      data.website,
      data.product,
      data.address,
      data.status,
      data.createdAt,
    ]
  );

  return result;
}

async function update(id, data) {
  return db.query(
    `UPDATE clients SET
      company_name = ?,
      organization = ?,
      contact_person = ?,
      email = ?,
      phone = ?,
      website = ?,
      product = ?,
      address = ?,
      status = ?
    WHERE id = ?`,
    [
      data.companyName,
      data.organization,
      data.contactPerson,
      data.email,
      data.phone,
      data.website,
      data.product,
      data.address,
      data.status,
      parseId(id, "CL"),
    ]
  );
}

async function updateStatus(id, status) {
  return db.query(
    "UPDATE clients SET status = ? WHERE id = ?",
    [status, parseId(id, "CL")]
  );
}

async function remove(id) {
  return db.query(
    "DELETE FROM clients WHERE id = ?",
    [parseId(id, "CL")]
  );
}

module.exports = {
  findById,
  findByEmail,
  getAll,
  create,
  update,
  updateStatus,
  remove,
};
