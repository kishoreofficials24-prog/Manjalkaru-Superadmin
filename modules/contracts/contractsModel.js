
const db = require("../../lib/db");

async function getAll() {
  return db.query("SELECT * FROM contracts ORDER BY id ASC");
}

async function findById(id) {
  const [row] = await db.query(
    "SELECT * FROM contracts WHERE id = ?",
    [id]
  );

  return row;
}

async function create(data) {
  return db.query(
    `INSERT INTO contracts (
      title,
      client,
      contract_type,
      contract_value,
      start_date,
      end_date,
      renewal_date,
      status,
      document_reference,
      notes,
      created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.title,
      data.client,
      data.type,
      data.value,
      data.startDate,
      data.endDate,
      data.renewalDate,
      data.status,
      data.documentReference,
      data.notes,
      data.createdAt,
    ]
  );
}

async function update(id, data) {
  return db.query(
    `UPDATE contracts SET
      title = ?,
      client = ?,
      contract_type = ?,
      contract_value = ?,
      start_date = ?,
      end_date = ?,
      renewal_date = ?,
      status = ?,
      document_reference = ?,
      notes = ?
    WHERE id = ?`,
    [
      data.title,
      data.client,
      data.type,
      data.value,
      data.startDate,
      data.endDate,
      data.renewalDate,
      data.status,
      data.documentReference,
      data.notes,
      id,
    ]
  );
}

async function updateStatus(id, status) {
  return db.query(
    "UPDATE contracts SET status = ? WHERE id = ?",
    [status, id]
  );
}

async function remove(id) {
  return db.query(
    "DELETE FROM contracts WHERE id = ?",
    [id]
  );
}

module.exports = {
  query: (sql, params = []) => db.query(sql, params),
  transaction: (work) => db.transaction(work),
  getAll,
  findById,
  create,
  update,
  updateStatus,
  remove,
};
