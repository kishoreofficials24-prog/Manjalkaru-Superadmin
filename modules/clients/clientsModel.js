
const db = require("../../lib/db");
const { HttpError, parseId, formatId, formatDate, now } = require("../../lib/utils");

function toJson(row) {
  return {
    id: formatId(row.id, "CL"),
    companyName: row.company_name,
    organization: row.organization,
    contactPerson: row.contact_person,
    email: row.email,
    phone: row.phone,
    website: row.website,
    product: row.product,
    address: row.address || "",
    status: row.status,
    createdAt: formatDate(row.created_at),
  };
}

async function findRow(id) {
  const [row] = await db.query(
    "SELECT * FROM clients WHERE id = ?",
    [parseId(id, "CL")]
  );

  if (!row) {
    throw new HttpError(404, "Client not found.");
  }

  return row;
}

async function checkDuplicates(data, currentId = 0) {
  const [sameEmail] = await db.query(
    "SELECT id FROM clients WHERE email = ? AND id <> ?",
    [data.email, currentId]
  );

  if (sameEmail) {
    throw new HttpError(409, "A client with this email already exists.");
  }
}

async function getAll() {
  const rows = await db.query(
    "SELECT * FROM clients ORDER BY id ASC"
  );

  return rows.map(toJson);
}

async function getById(id) {
  return toJson(await findRow(id));
}

async function create(data) {
  await checkDuplicates(data);

  const result = await db.query(
    `INSERT INTO clients (
      company_name, organization, contact_person, email, phone,
      website, product, address, status, created_at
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
      now(),
    ]
  );

  return toJson(await findRow(formatId(result.insertId, "CL")));
}

async function update(id, data) {
  const row = await findRow(id);
  await checkDuplicates(data, row.id);

  await db.query(
    `UPDATE clients SET
      company_name = ?, organization = ?, contact_person = ?, email = ?,
      phone = ?, website = ?, product = ?, address = ?, status = ?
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
      row.id,
    ]
  );

  return toJson(await findRow(id));
}

async function updateStatus(id, status) {
  const row = await findRow(id);

  await db.query(
    "UPDATE clients SET status = ? WHERE id = ?",
    [status, row.id]
  );

  return toJson(await findRow(id));
}

async function remove(id) {
  const row = await findRow(id);

  await db.query(
    "DELETE FROM clients WHERE id = ?",
    [row.id]
  );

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
